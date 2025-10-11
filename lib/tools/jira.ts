import { randomUUID } from 'crypto';
import { z } from 'zod';
import { createMcpClient } from '@/lib/mcp/client';
import type { ToolDefinition, ToolInvocationContext } from './index';
import type { JiraCredentials } from '@/lib/jira/credentials';

const planSchema = z.object({
  goal: z
    .string()
    .describe('High level coaching question, e.g. "improve velocity" or "tidy backlog"'),
  dryRun: z.boolean().default(true)
});

const applySchema = z.object({
  proposalId: z.string().describe('Identifier returned from the planning phase'),
  changes: z.array(z.record(z.string(), z.unknown())),
  confirm: z.boolean().refine((value) => value, {
    message: 'Confirmation is required for Jira mutations.'
  })
});

export type JiraPlanInput = z.infer<typeof planSchema>;
export type JiraApplyInput = z.infer<typeof applySchema>;

interface JiraPlanResult {
  proposals: Array<{
    id: string;
    summary: string;
    details: string;
    dryRun: boolean;
  }>;
}

async function callRemote(
  toolHint: string,
  args: Record<string, unknown>,
  credentials?: JiraCredentials
) {
  const resolvedAuth = credentials?.authHeader ?? process.env.MCP_REMOTE_AUTH;
  if (!resolvedAuth) {
    throw new Error(
      'Jira authentication is not configured for this session. Use the Connect Jira dialog or set MCP_REMOTE_AUTH server-side before requesting Jira analysis.'
    );
  }

  const adapter = createMcpClient({
    authHeader: credentials?.authHeader,
    site: credentials?.site
  });
  const tools = await adapter.listTools();
  const match = tools.find((tool) => tool.name.includes(toolHint));
  if (!match) {
    throw new Error(`The Jira MCP server does not expose a tool matching ${toolHint}`);
  }
  return adapter.callTool(match.name, args);
}

async function planJiraChanges(
  input: JiraPlanInput,
  context: ToolInvocationContext
): Promise<JiraPlanResult> {
  const response = await callRemote(
    'plan',
    {
      goal: input.goal,
      dryRun: input.dryRun
    },
    context.jiraCredentials
  );

  if (!response || typeof response !== 'object') {
    throw new Error('Unexpected response from Jira MCP plan tool.');
  }

  return {
    proposals: Array.isArray((response as any).proposals)
      ? (response as any).proposals.map((proposal: any) => ({
          id: String(proposal.id ?? randomUUID()),
          summary: String(proposal.summary ?? 'Proposed change'),
          details: String(proposal.details ?? 'No details provided.'),
          dryRun: input.dryRun
        }))
      : []
  };
}

async function applyJiraChanges(
  input: JiraApplyInput,
  context: ToolInvocationContext
) {
  if (!input.confirm) {
    throw new Error('Confirmation is required before applying Jira changes.');
  }

  const response = await callRemote(
    'apply',
    {
      proposalId: input.proposalId,
      changes: input.changes,
      dryRun: false
    },
    context.jiraCredentials
  );
  return response;
}

export const jiraToolset: ToolDefinition[] = [
  {
    name: 'jira_plan_delivery_improvements',
    description:
      'Analyzes Jira data via MCP to propose backlog refactors, sprint hygiene, and throughput improvements. Dry-run by default.',
    schema: planSchema,
    jsonSchema: {
      type: 'object',
      properties: {
        goal: {
          type: 'string',
          description:
            'High level coaching question, e.g. "improve velocity" or "tidy backlog"'
        },
        dryRun: { type: 'boolean', default: true }
      },
      required: ['goal']
    },
    handler: (input, context) => planJiraChanges(input as JiraPlanInput, context)
  },
  {
    name: 'jira_apply_planned_changes',
    description: 'Applies a previously planned Jira change list after explicit confirmation.',
    schema: applySchema,
    jsonSchema: {
      type: 'object',
      properties: {
        proposalId: {
          type: 'string',
          description: 'Identifier returned from the planning phase'
        },
        changes: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: true
          }
        },
        confirm: {
          type: 'boolean',
          description: 'Must be true to execute Jira mutations'
        }
      },
      required: ['proposalId', 'changes', 'confirm']
    },
    handler: (input, context) => applyJiraChanges(input as JiraApplyInput, context)
  }
];
