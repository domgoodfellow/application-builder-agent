export type ChatBlock =
  | {
      id: string;
      type: "markdown";
      content: string;
    }
  | {
      id: string;
      type: "reasoning";
      content: string;
      collapsed?: boolean;
    }
  | {
      id: string;
      type: "tool_call";
      name: string;
      arguments: Record<string, unknown>;
    }
  | {
      id: string;
      type: "tool_result";
      name: string;
      result: string;
    }
  | {
      id: string;
      type: "code";
      language: string;
      code: string;
    }
  | {
      id: string;
      type: "artifact";
      title: string;
      artifactType: "chart" | "image" | "table" | "json";
      data: unknown;
    };

export type ConversationMessage = {
  id: string;
  role: "user" | "assistant";
  blocks: ChatBlock[];
};

export type AgentEvent =
  | {
      type: "assistant_delta";
      text: string;
    }
  | {
      type: "reasoning_delta";
      text: string;
    }
  | {
      type: "tool_call";
      name: string;
      arguments: Record<string, unknown>;
    }
  | {
      type: "tool_result";
      name: string;
      result: string;
    }
  | {
      type: "code_block";
      language: string;
      code: string;
    }
  | {
      type: "artifact";
      title: string;
      artifactType: "chart" | "image" | "table" | "json";
      data: unknown;
    }
  | {
      type: "done";
      message?: string;
    }
  | {
      type: "error";
      message: string;
    };
