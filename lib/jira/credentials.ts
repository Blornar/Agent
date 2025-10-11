export interface JiraCredentials {
  authHeader: string;
  site?: string;
  email?: string;
  connectedAt: number;
}

const credentialsStore = new Map<string, JiraCredentials>();

export function setJiraCredentials(
  sessionId: string,
  credentials: Omit<JiraCredentials, 'connectedAt'>
) {
  credentialsStore.set(sessionId, { ...credentials, connectedAt: Date.now() });
}

export function getJiraCredentials(sessionId: string): JiraCredentials | undefined {
  return credentialsStore.get(sessionId);
}

export function clearJiraCredentials(sessionId: string) {
  credentialsStore.delete(sessionId);
}

export function getJiraConnectionStatus(sessionId: string) {
  const credentials = credentialsStore.get(sessionId);
  if (!credentials) {
    return { connected: false as const };
  }
  return {
    connected: true as const,
    site: credentials.site,
    email: credentials.email,
    connectedAt: credentials.connectedAt
  };
}
