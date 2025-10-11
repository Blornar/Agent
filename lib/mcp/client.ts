import { createParser } from 'eventsource-parser';
import WebSocket from 'ws';
import { nanoid } from 'nanoid';

export interface McpToolDescription {
  name: string;
  description?: string;
  schema?: unknown;
}

export interface McpCallOptions {
  signal?: AbortSignal;
  dryRun?: boolean;
}

export interface McpAdapter {
  listTools(): Promise<McpToolDescription[]>;
  callTool(
    name: string,
    args: Record<string, unknown>,
    options?: McpCallOptions
  ): Promise<unknown>;
  close?(): void;
}

export class AtlassianSseMcpAdapter implements McpAdapter {
  constructor(
    private readonly endpoint: string,
    private readonly authHeader?: string,
    private readonly site?: string
  ) {
    if (!endpoint) {
      throw new Error('MCP endpoint is required for the Atlassian SSE adapter.');
    }
  }

  async listTools(): Promise<McpToolDescription[]> {
    const payload = {
      jsonrpc: '2.0',
      id: nanoid(),
      method: 'tools/list',
      params: {}
    };
    const response = await this.post(payload);
    return response.result?.tools ?? [];
  }

  async callTool(
    name: string,
    args: Record<string, unknown>,
    options?: McpCallOptions
  ): Promise<unknown> {
    const payload = {
      jsonrpc: '2.0',
      id: nanoid(),
      method: 'tools/call',
      params: {
        name,
        arguments: args,
        dryRun: options?.dryRun ?? false
      }
    };
    return this.post(payload, options?.signal);
  }

  private async post(body: unknown, signal?: AbortSignal): Promise<any> {
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...(this.authHeader ? { Authorization: this.authHeader } : {}),
        ...(this.site ? { 'Atlassian-Domain': this.site } : {})
      },
      body: JSON.stringify(body),
      signal
    });

    if (!response.ok) {
      let detail = '';
      try {
        detail = (await response.text()).trim();
      } catch (error) {
        // ignore body parsing failures when constructing error details
      }

      const needsAuthHelp = response.status === 401 || response.status === 403;
      const baseMessage = needsAuthHelp
        ? 'Jira authentication failed while contacting the MCP server. Use the Connect Jira dialog or configure MCP_REMOTE_AUTH before retrying.'
        : `MCP request failed with status ${response.status}`;

      throw new Error(detail ? `${baseMessage} ${detail}` : baseMessage);
    }

    if (!response.body) {
      throw new Error('MCP response did not include a body.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let result: any;

    const parser = createParser({
      onEvent(event) {
        if (!event.data) return;
        const data = JSON.parse(event.data);
        if (data.error) {
          throw new Error(data.error.message || 'MCP error');
        }
        result = data;
      }
    });

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      parser.feed(decoder.decode(value, { stream: true }));
    }

    parser.feed(decoder.decode());

    if (!result) {
      throw new Error('No result received from MCP.');
    }

    return result.result ?? result;
  }
}

export class WsMcpAdapter implements McpAdapter {
  private socket?: WebSocket;

  constructor(private readonly endpoint: string) {
    if (!endpoint) {
      throw new Error('MCP_ENDPOINT is required when using the WS adapter.');
    }
  }

  private getSocket(): Promise<WebSocket> {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      return Promise.resolve(this.socket);
    }

    return new Promise((resolve, reject) => {
      const socket = new WebSocket(this.endpoint);
      socket.on('open', () => {
        this.socket = socket;
        resolve(socket);
      });
      socket.on('error', (error) => reject(error));
    });
  }

  async listTools(): Promise<McpToolDescription[]> {
    const payload = {
      jsonrpc: '2.0',
      id: nanoid(),
      method: 'tools/list',
      params: {}
    };
    const response = await this.send(payload);
    return response.result?.tools ?? [];
  }

  async callTool(
    name: string,
    args: Record<string, unknown>,
    options?: McpCallOptions
  ): Promise<unknown> {
    const payload = {
      jsonrpc: '2.0',
      id: nanoid(),
      method: 'tools/call',
      params: {
        name,
        arguments: args,
        dryRun: options?.dryRun ?? false
      }
    };
    return this.send(payload, options?.signal);
  }

  async send(body: unknown, signal?: AbortSignal): Promise<any> {
    const socket = await this.getSocket();
    return new Promise((resolve, reject) => {
      const id = (body as any).id;
      const onMessage = (raw: WebSocket.RawData) => {
        try {
          const data = JSON.parse(raw.toString());
          if (data.id === id) {
            socket.off('message', onMessage);
            resolve(data.result ?? data);
          }
        } catch (error) {
          reject(error);
        }
      };
      socket.on('message', onMessage);
      socket.on('error', reject);
      if (signal) {
        signal.addEventListener('abort', () => {
          socket.off('message', onMessage);
          reject(new Error('MCP request aborted'));
        });
      }
      socket.send(JSON.stringify(body));
    });
  }

  close() {
    if (this.socket) {
      this.socket.close();
      this.socket = undefined;
    }
  }
}

export interface CreateMcpClientOptions {
  endpoint?: string;
  mode?: string;
  authHeader?: string;
  site?: string;
}

export function createMcpClient(options: CreateMcpClientOptions = {}): McpAdapter {
  const mode = (options.mode ?? process.env.MCP_MODE ?? 'atlassian').toLowerCase();
  const endpoint = options.endpoint ?? process.env.MCP_ENDPOINT;
  const token = options.authHeader ?? process.env.MCP_REMOTE_AUTH;
  const site = options.site;

  if (!endpoint) {
    throw new Error(
      'MCP_ENDPOINT is not configured. Set it in your environment to connect to Jira via MCP.'
    );
  }

  if (mode === 'ws') {
    return new WsMcpAdapter(endpoint);
  }

  const authHeader = token
    ? token.startsWith('Bearer ') || token.startsWith('Basic ') || token.startsWith('ApiKey ')
      ? token
      : `Bearer ${token}`
    : undefined;

  return new AtlassianSseMcpAdapter(endpoint, authHeader, site);
}
