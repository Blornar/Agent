# Jira Delivery Coach

A production-ready Next.js application that pairs the OpenAI Responses API with Jira's Model Context Protocol (MCP) server to deliver conversational delivery coaching. The agent inspects Jira Cloud projects, recommends improvements, and applies changes only after your confirmation. Designed for Vercel deployment with a clean React chat interface and guardrails for API key safety.

## Features

- **Conversational agent** with streaming responses, tool invocation status, and delivery-focused system prompt.
- **MCP integration** via pluggable adapters (Atlassian Remote SSE or WebSocket) with retries, timeouts, and JSON-RPC helpers.
- **Tool registry** that wires OpenAI function calling to server-side utilities (Jira planning/apply flows, weather demo).
- **Confirmation gates** – Jira mutations require explicit approval and appear in the UI as pending proposals before execution.
- **Security by default** – rate limiting, structured logging with PII redaction, and server-only API key usage.
- **Optional realtime voice** – mint ephemeral OpenAI tokens (behind an env flag) for audio sessions.
- **Quality tooling** – ESLint, Prettier, Vitest unit tests, and GitHub Actions CI.

## Getting started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Copy environment variables**

   ```bash
   cp .env.example .env.local
   ```

   Populate the file with your OpenAI API key and MCP details:

   - `OPENAI_API_KEY` – keep this secret; it must never be exposed to the browser. The server uses it to call OpenAI.
   - `MCP_MODE` – `atlassian` (default) or `ws`.
   - `MCP_ENDPOINT` – Atlassian remote SSE endpoint or your WS relay.
   - `MCP_REMOTE_AUTH` – bearer token for Atlassian remote (Cursor Cloud supplies this automatically during development).
   - Optional: `ENABLE_REALTIME_VOICE=true` to enable the ephemeral token endpoint.

3. **Run the development server**

   ```bash
   npm run dev
   ```

   Open http://localhost:3000 in your browser. Ask coaching questions such as “How can I improve my velocity?” and review proposals before applying changes.

## Testing

```bash
npm test
```

## Linting

```bash
npm run lint
```

## Deploying to Vercel

1. Push this repository to GitHub and import it into Vercel.
2. Set the environment variables in the Vercel dashboard (`OPENAI_API_KEY`, `MCP_MODE`, `MCP_ENDPOINT`, `MCP_REMOTE_AUTH`, optional `ENABLE_REALTIME_VOICE`).
3. Trigger a deployment – no extra build configuration is required.

### Cursor Cloud + Atlassian MCP

- When running inside Cursor Cloud, Atlassian handles OAuth and injects `MCP_REMOTE_AUTH` into the server runtime. Set `MCP_MODE=atlassian` and leave `MCP_ENDPOINT` as the default `https://mcp.atlassian.com/v1/sse`.
- The agent loads the remote tool list at runtime and maps planning/apply hints automatically.

### Local or production Jira MCP

- Run the Atlassian `mcp-remote` relay locally and expose it via `MCP_ENDPOINT` (e.g., `http://localhost:4000/sse`).
- Alternatively, provide a WebSocket-compatible MCP endpoint and set `MCP_MODE=ws`.

## Security notes

- **Never expose API keys to the browser.** The OpenAI client lives under `lib/openai/client.ts` and runs server-side only. The browser communicates with `/api/agent`, which streams text deltas and metadata but never secrets.
- Rate limiting and log redaction protect against abuse and accidental leakage.
- Jira mutations require explicit confirmation and remain idempotent – the agent performs dry runs and surfaces proposed diffs before calling write tools.

## Project structure

```
app/                # Next.js App Router pages and API routes
components/         # Client-side React components for chat, proposals, and settings
lib/mcp/            # MCP client adapters (Atlassian SSE + WebSocket)
lib/tools/          # Tool registry + Jira/Weather implementations
lib/openai/         # Server-only OpenAI client helper
lib/utils/          # Shared utilities (logger, rate limiter, types)
tests/              # Vitest suites for tools and MCP wiring
```

## One-command local run

```bash
npm install && npm run dev
```

## GitHub Actions

This repo includes `.github/workflows/ci.yml` to lint and test on every push/PR, ensuring deployable quality.
