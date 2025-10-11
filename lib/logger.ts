import pino from 'pino';

// Lightweight logger with redaction for values that look like tokens.
export const logger = pino({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  redact: {
    paths: ['req.headers.authorization', 'openai.apiKey'],
    censor: '[redacted]'
  }
});

export function logRequest(
  message: string,
  meta: Record<string, unknown> = {}
) {
  const safeMeta = Object.fromEntries(
    Object.entries(meta).map(([key, value]) => {
      if (typeof value === 'string' && value.match(/[A-Za-z0-9_\-]{20,}/)) {
        return [key, '[redacted]'];
      }
      return [key, value];
    })
  );
  logger.info({ event: 'request', ...safeMeta }, message);
}
