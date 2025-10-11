import { NextRequest } from 'next/server';
import { z } from 'zod';
import {
  clearJiraCredentials,
  getJiraConnectionStatus,
  setJiraCredentials
} from '@/lib/jira/credentials';

const loginSchema = z
  .object({
    sessionId: z.string().min(1, 'sessionId is required'),
    site: z
      .string()
      .trim()
      .min(1)
      .optional(),
    email: z.string().email().optional(),
    apiToken: z.string().min(1).optional(),
    authToken: z.string().min(1).optional()
  })
  .refine((value) => Boolean(value.authToken) || Boolean(value.email && value.apiToken), {
    message: 'Provide either an authToken or an email and API token.',
    path: ['authToken']
  });

function normalizeAuthHeader(value: { authToken?: string; email?: string; apiToken?: string }) {
  if (value.authToken && value.authToken.trim()) {
    const trimmed = value.authToken.trim();
    if (trimmed.startsWith('Bearer ') || trimmed.startsWith('Basic ') || trimmed.startsWith('ApiKey ')) {
      return trimmed;
    }
    return `Bearer ${trimmed}`;
  }

  if (value.email && value.apiToken) {
    const encoded = Buffer.from(`${value.email}:${value.apiToken}`).toString('base64');
    return `Basic ${encoded}`;
  }

  throw new Error('Unable to derive Jira authorization header.');
}

export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get('sessionId');
  if (!sessionId) {
    return new Response('sessionId query parameter is required', { status: 400 });
  }
  const status = getJiraConnectionStatus(sessionId);
  return Response.json(status);
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    return new Response(`Invalid JSON: ${(error as Error).message}`, { status: 400 });
  }

  let parsed: z.infer<typeof loginSchema>;
  try {
    parsed = loginSchema.parse(body);
  } catch (error) {
    return new Response(`Invalid credentials: ${(error as Error).message}`, { status: 422 });
  }

  try {
    const authHeader = normalizeAuthHeader(parsed);
    setJiraCredentials(parsed.sessionId, {
      authHeader,
      site: parsed.site,
      email: parsed.email
    });
  } catch (error) {
    return new Response((error as Error).message, { status: 400 });
  }

  const status = getJiraConnectionStatus(parsed.sessionId);
  return Response.json(status, { status: 200 });
}

export async function DELETE(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get('sessionId');
  if (!sessionId) {
    return new Response('sessionId query parameter is required', { status: 400 });
  }
  clearJiraCredentials(sessionId);
  return Response.json({ connected: false as const });
}
