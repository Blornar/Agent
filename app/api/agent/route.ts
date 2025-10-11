import { randomUUID } from 'crypto';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import type { FunctionTool, Tool } from 'openai/resources/responses/responses';
import { getOpenAIClient } from '@/lib/openai/client';
import { getTools, invokeTool } from '@/lib/tools';
import { rateLimit } from '@/lib/rate-limit';
import { logRequest } from '@/lib/logger';
import type { AgentStreamEvent, ProposalChange } from '@/lib/types';

const DEFAULT_SYSTEM_PROMPT =
  'You are a delivery coach. Use MCP (Jira) to analyze sprints, backlog, WIP, issue health, story size, and acceptance quality. Propose concrete, high-leverage improvements. For write actions (creating subtasks, editing descriptions, linking epics), always produce a plan first and request confirmation. Prefer small, incremental changes; keep audit trails.';

const requestSchema = z.object({
  prompt: z.string().min(1, 'Prompt is required'),
  sessionId: z.string().optional(),
  options: z
    .object({
      model: z.string().default('gpt-4.1-mini'),
      temperature: z.number().min(0).max(2).default(0.2),
      systemPrompt: z.string().default(DEFAULT_SYSTEM_PROMPT)
    })
    .partial()
    .optional(),
  approvePlan: z.boolean().optional()
});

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

function extractToolCalls(output: any[] | undefined) {
  if (!output) return [] as Array<{ id: string; name: string; arguments: string }>;
  const calls: Array<{ id: string; name: string; arguments: string }> = [];
  for (const item of output) {
    if (item.type === 'tool_call') {
      const id = item.id ?? item.tool_call_id ?? item.call_id ?? randomUUID();
      const name = item.name ?? item.tool_name ?? 'unknown';
      const args =
        typeof item.arguments === 'string'
          ? item.arguments
          : JSON.stringify(item.arguments ?? {});
      calls.push({ id, name, arguments: args });
    }
    if (item.type === 'message') {
      for (const part of item.content ?? []) {
        if (part.type === 'tool_call') {
          const id = part.id ?? part.tool_call_id ?? randomUUID();
          const name = part.name ?? part.tool_name ?? 'unknown';
          const args =
            typeof part.arguments === 'string'
              ? part.arguments
              : JSON.stringify(part.arguments ?? {});
          calls.push({ id, name, arguments: args });
        }
      }
    }
  }
  return calls;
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

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder();
      function send(event: AgentStreamEvent) {
        controller.enqueue(encoder.encode(serialize(event)));
      }

      try {
        const tools = getTools();
        const openai = getOpenAIClient();
        const model = parsed.options?.model ?? 'gpt-4.1-mini';
        const temperature = parsed.options?.temperature ?? 0.2;
        const systemPrompt = parsed.options?.systemPrompt ?? DEFAULT_SYSTEM_PROMPT;

        const conversation: any[] = [
          { role: 'system', content: [{ type: 'input_text', text: systemPrompt }] },
          { role: 'user', content: [{ type: 'input_text', text: parsed.prompt }] }
        ];

        const toolDefinitions: Tool[] = tools.map((tool): FunctionTool => ({
          type: 'function',
          name: tool.name,
          description: tool.description,
          parameters: tool.jsonSchema as FunctionTool['parameters'],
          strict: true
        }));

        let iterations = 0;
        let assistantMessageId = `assistant-${randomUUID()}`;

        while (iterations < 5) {
          iterations += 1;
          const response = await openai.responses.create({
            model,
            input: conversation,
            temperature,
            tools: toolDefinitions,
            metadata: { sessionId: parsed.sessionId ?? 'anon' }
          });

          const text = (response as any).output_text ?? '';
          if (text) {
            for (const chunk of chunkText(text)) {
              send({
                type: 'message',
                id: assistantMessageId,
                role: 'assistant',
                delta: chunk,
                done: false
              });
            }
          }

          const toolCalls = extractToolCalls((response as any).output);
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
            if (call.name.startsWith('jira.apply') && parsed.approvePlan !== true) {
              send({
                type: 'tool-status',
                id: call.id,
                name: call.name,
                status: 'failed',
                detail: 'Refused to apply Jira changes without explicit confirmation.'
              });
              continue;
            }
            send({ type: 'tool-status', id: call.id, name: call.name, status: 'running' });
            let args: unknown;
            try {
              args = JSON.parse(call.arguments ?? '{}');
            } catch (error) {
              args = {};
            }

            try {
              const result = await invokeTool(call.name, args);
              send({ type: 'tool-status', id: call.id, name: call.name, status: 'succeeded' });

              if (call.name.startsWith('jira.plan')) {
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

              conversation.push({
                role: 'assistant',
                content: [
                  {
                    type: 'tool_call',
                    id: call.id,
                    name: call.name,
                    arguments: args
                  }
                ]
              });
              conversation.push({
                role: 'tool',
                content: [
                  {
                    type: 'tool_result',
                    tool_use_id: call.id,
                    output: result
                  }
                ]
              });
            } catch (error) {
              send({
                type: 'tool-status',
                id: call.id,
                name: call.name,
                status: 'failed',
                detail: (error as Error).message
              });
              break;
            }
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
