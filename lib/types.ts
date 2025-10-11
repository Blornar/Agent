export type Role = 'user' | 'assistant' | 'system' | 'tool';

export interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
  status?: 'pending' | 'streaming' | 'complete' | 'error';
  toolCallId?: string;
}

export interface ToolInvocationStatus {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'succeeded' | 'failed';
  detail?: string;
}

export interface ProposalChange {
  id: string;
  title?: string;
  issueKey?: string;
  summary: string;
  details: string;
  approved?: boolean;
  status?: 'idle' | 'applying' | 'applied' | 'failed';
  confidence?: 'low' | 'medium' | 'high';
  diff?: string;
}

export type AgentStreamEvent =
  | {
      type: 'message';
      id: string;
      role: Role;
      delta: string;
      done?: boolean;
    }
  | {
      type: 'tool-status';
      id: string;
      name: string;
      status: ToolInvocationStatus['status'];
      detail?: string;
    }
  | {
      type: 'proposal';
      proposal: ProposalChange;
    }
  | {
      type: 'error';
      message: string;
    }
  | {
      type: 'final';
    };
