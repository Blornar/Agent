import { NextRequest } from 'next/server';
import { getOpenAIClient } from '@/lib/openai/client';

export async function POST(_request: NextRequest) {
  if (process.env.ENABLE_REALTIME_VOICE !== 'true') {
    return new Response('Realtime voice disabled', { status: 404 });
  }

  try {
    const openai = getOpenAIClient();
    const secret = await openai.realtime.clientSecrets.create({
      session: {
        type: 'realtime',
        model: 'gpt-4o-realtime-preview',
        audio: {
          output: {
            voice: 'alloy'
          }
        }
      }
    });

    const token = secret.value;
    if (!token) {
      throw new Error('Realtime session did not return a token');
    }

    return Response.json({ token, expiresAt: secret.expires_at });
  } catch (error) {
    return new Response(`Failed to create realtime token: ${(error as Error).message}`, {
      status: 500
    });
  }
}
