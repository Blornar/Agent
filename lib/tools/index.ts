import { z } from 'zod';
import { weatherToolSchema, getWeather, type WeatherToolInput } from './weather';
import { jiraToolset } from './jira';
import type { JiraCredentials } from '@/lib/jira/credentials';

export interface ToolInvocationContext {
  jiraCredentials?: JiraCredentials;
}

export interface ToolDefinition<TInput extends z.ZodTypeAny = z.ZodTypeAny> {
  name: string;
  description: string;
  schema: TInput;
  jsonSchema: Record<string, unknown>;
  handler: (input: z.infer<TInput>, context: ToolInvocationContext) => Promise<unknown>;
}

const baseTools = [
  {
    name: 'weather_check_forecast',
    description: 'Returns a friendly weather observation for a location',
    schema: weatherToolSchema,
    jsonSchema: {
      type: 'object',
      properties: {
        location: { type: 'string', description: 'Location to fetch the weather for' },
        unit: { type: 'string', enum: ['c', 'f'], default: 'c' }
      },
      required: ['location']
    },
    handler: async (input) => getWeather(input as WeatherToolInput)
  }
] satisfies ToolDefinition[];

export function getTools(): ToolDefinition[] {
  return [...baseTools, ...jiraToolset];
}

export async function invokeTool(
  name: string,
  input: unknown,
  context: ToolInvocationContext = {}
) {
  const tools = getTools();
  const tool = tools.find((item) => item.name === name);
  if (!tool) {
    throw new Error(`Unknown tool: ${name}`);
  }
  const parsed = tool.schema.parse(input);
  return tool.handler(parsed, context);
}
