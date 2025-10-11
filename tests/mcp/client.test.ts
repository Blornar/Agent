import { describe, expect, it, vi } from 'vitest';
import { createMcpClient, AtlassianSseMcpAdapter } from '@/lib/mcp/client';

vi.stubGlobal('fetch', vi.fn(async () => ({
  ok: true,
  body: undefined,
  status: 200
})) as any);

describe('MCP client', () => {
  it('throws when endpoint is missing', () => {
    vi.stubEnv('MCP_ENDPOINT', '');
    expect(() => createMcpClient()).toThrowError();
  });

  it('creates Atlassian adapter by default', () => {
    vi.stubEnv('MCP_MODE', 'atlassian');
    vi.stubEnv('MCP_ENDPOINT', 'https://example.com/sse');
    const client = createMcpClient();
    expect(client).toBeInstanceOf(AtlassianSseMcpAdapter);
  });
});
