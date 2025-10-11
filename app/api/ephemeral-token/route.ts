import { NextRequest } from 'next/server';
import { getOpenAIClient } from '@/lib/openai/client';

export async function POST(_request: NextRequest) {
  if (process.env.ENABLE_REALTIME_VOICE !== 'true') {
    return new Response('Realtime voice disabled', { status: 404 });
  }

  try {
    const openai = getOpenAIClient();
    const session = await openai.realtime.sessions.create({
      model: 'gpt-4o-realtime-preview',
      voice: 'alloy'
    });

    const token = session.client_secret?.value;
    if (!token) {
      throw new Error('Realtime session did not return a token');
    }

    return Response.json({ token, expiresAt: session.client_secret?.expires_at });
  } catch (error) {
    return new Response(`Failed to create realtime token: ${(error as Error).message}`, {
      status: 500
    });
  }
}
