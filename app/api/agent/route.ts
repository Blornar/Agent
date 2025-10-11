import { randomUUID } from 'crypto';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import type {
  ChatCompletionMessageParam,
  ChatCompletionTool
} from 'openai/resources/chat/completions';
import { getOpenAIClient } from '@/lib/openai/client';
import { getTools, invokeTool } from '@/lib/tools';
import { getJiraCredentials } from '@/lib/jira/credentials';
import { rateLimit } from '@/lib/rate-limit';
import { logRequest } from '@/lib/logger';
import type { AgentStreamEvent, ProposalChange } from '@/lib/types';

const DEFAULT_SYSTEM_PROMPT =
  'You are a delivery coach. Use MCP (Jira) to analyze sprints, backlog, WIP, issue health, story size, and acceptance quality. When the user has connected Jira, assume you can call MCP tools with their credentials and let the tool responses confirm access. Propose concrete, high-leverage improvements. For write actions (creating subtasks, editing descriptions, linking epics), always produce a plan first and request confirmation. Prefer small, incremental changes; keep audit trails. Only report missing access if an MCP tool indicates an authentication or permission failure.';

const FALLBACK_MODEL = 'gpt-4o-mini';

const requestSchema = z.object({
  prompt: z.string().min(1, 'Prompt is required'),
  sessionId: z.string().optional(),
  options: z
    .object({
      model: z.string().default(FALLBACK_MODEL),
      temperature: z.number().min(0).max(2).default(0.2),
      systemPrompt: z.string().default(DEFAULT_SYSTEM_PROMPT)
    })
    .partial()
    .optional(),
  approvePlan: z.boolean().optional()
});

function normalizeModel(model: string) {
  const trimmed = model.trim();
  if (trimmed.startsWith('gpt-4.1')) {
    return {
      model: FALLBACK_MODEL,
      notice: `Model ${trimmed} is not supported with the current chat completions API. Falling back to ${FALLBACK_MODEL}.`
    } as const;
  }

  return { model: trimmed, notice: undefined } as const;
}

function chunkText(text: string, size = 40) {
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += size) {
    chunks.push(text.slice(i, i + size));
  }
  return chunks.length ? chunks : [''];
}

function serialize(event: AgentStreamEvent) {
  return `${JSON.stringify(event)}\n`;
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    return new Response(`Invalid JSON: ${(error as Error).message}`, { status: 400 });
  }
  let parsed;
  try {
    parsed = requestSchema.parse(body);
  } catch (error) {
    return new Response(`Invalid request: ${(error as Error).message}`, { status: 422 });
  }

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? request.ip ?? 'unknown';
  const key = `${ip}:${parsed.sessionId ?? 'anon'}`;
  const limit = rateLimit(key);
  if (!limit.allowed) {
    return new Response('Too Many Requests', { status: 429 });
  }

  logRequest('agent:prompt', { ip, sessionId: parsed.sessionId });

  const jiraCredentials = parsed.sessionId
    ? getJiraCredentials(parsed.sessionId)
    : undefined;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder();
      function send(event: AgentStreamEvent) {
        controller.enqueue(encoder.encode(serialize(event)));
      }

      try {
        const tools = getTools();
        const openai = getOpenAIClient();
        const requestedModel = parsed.options?.model ?? FALLBACK_MODEL;
        const { model, notice: modelNotice } = normalizeModel(requestedModel);
        const temperature = parsed.options?.temperature ?? 0.2;
        const systemPrompt = parsed.options?.systemPrompt ?? DEFAULT_SYSTEM_PROMPT;

        const conversation: ChatCompletionMessageParam[] = [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: parsed.prompt }
        ];

        if (modelNotice) {
          const noticeId = `assistant-${randomUUID()}`;
          for (const chunk of chunkText(modelNotice)) {
            send({ type: 'message', id: noticeId, role: 'assistant', delta: chunk, done: false });
          }
          send({ type: 'message', id: noticeId, role: 'assistant', delta: '', done: true });
          conversation.push({ role: 'assistant', content: modelNotice });
        }

        const toolDefinitions: ChatCompletionTool[] = tools.map((tool) => ({
          type: 'function',
          function: {
            name: tool.name,
            description: tool.description,
            parameters: tool.jsonSchema
          }
        }));

        let iterations = 0;
        let assistantMessageId = `assistant-${randomUUID()}`;

        while (iterations < 5) {
          iterations += 1;
          const completion = await openai.chat.completions.create({
            model,
            temperature,
            messages: conversation,
            tools: toolDefinitions,
            tool_choice: 'auto'
          });

          const choice = completion.choices[0];
          const message = choice.message;

          const textParts = Array.isArray(message.content)
            ? message.content
                .filter((part) => part.type === 'text')
                .map((part) => part.text)
                .join('')
            : message.content ?? '';

          const normalizedToolCalls = message.tool_calls?.map((toolCall) => ({
            ...toolCall,
            id: toolCall.id ?? randomUUID()
          }));

          const assistantMessage: ChatCompletionMessageParam =
            normalizedToolCalls && normalizedToolCalls.length > 0
              ? {
                  role: 'assistant',
                  content: textParts,
                  tool_calls: normalizedToolCalls
                }
              : {
                  role: 'assistant',
                  content: textParts
                };

          conversation.push(assistantMessage);

          if (textParts) {
            for (const chunk of chunkText(textParts)) {
              send({
                type: 'message',
                id: assistantMessageId,
                role: 'assistant',
                delta: chunk,
                done: false
              });
            }
          }

          const toolCalls = normalizedToolCalls ?? [];
          if (!toolCalls.length) {
            send({
              type: 'message',
              id: assistantMessageId,
              role: 'assistant',
              delta: '',
              done: true
            });
            break;
          }

          for (const call of toolCalls) {
            if (call.type !== 'function' || !call.function) {
              continue;
            }

            const toolName = call.function.name;

            if (toolName.startsWith('jira_apply') && parsed.approvePlan !== true) {
              send({
                type: 'tool-status',
                id: call.id,
                name: toolName,
                status: 'failed',
                detail: 'Refused to apply Jira changes without explicit confirmation.'
              });
              continue;
            }
            const callId = call.id;
            send({ type: 'tool-status', id: callId, name: toolName, status: 'running' });
            let args: unknown;
            try {
              args = JSON.parse(call.function.arguments ?? '{}');
            } catch (error) {
              args = {};
            }

            try {
              const result = await invokeTool(toolName, args, {
                jiraCredentials
              });
              send({ type: 'tool-status', id: callId, name: toolName, status: 'succeeded' });

              if (toolName.startsWith('jira_plan')) {
                const payload = result as { proposals?: ProposalChange[] };
                if (Array.isArray(payload?.proposals)) {
                  for (const proposal of payload.proposals) {
                    const normalized: ProposalChange = {
                      id: proposal.id,
                      summary: proposal.summary,
                      details: proposal.details,
                      status: 'idle'
                    };
                    send({ type: 'proposal', proposal: normalized });
                  }
                }
              }

              const toolResult =
                typeof result === 'string' ? result : JSON.stringify(result, null, 2);

              conversation.push({
                role: 'tool',
                tool_call_id: callId,
                content: toolResult
              });
            } catch (error) {
              send({
                type: 'tool-status',
                id: callId,
                name: toolName,
                status: 'failed',
                detail: (error as Error).message
              });
              const errorMessage = (error as Error).message || 'Tool invocation failed.';
              conversation.push({
                role: 'tool',
                tool_call_id: callId,
                content: JSON.stringify({ error: errorMessage })
              });
              break;
            }
          }

          if (toolCalls.length) {
            assistantMessageId = `assistant-${randomUUID()}`;
            continue;
          }

          assistantMessageId = `assistant-${randomUUID()}`;
        }

        send({ type: 'final' });
        controller.close();
      } catch (error) {
        send({ type: 'error', message: (error as Error).message });
        controller.close();
      }
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache'
    }
  });
}
