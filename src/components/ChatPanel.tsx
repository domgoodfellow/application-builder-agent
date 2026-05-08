"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { LoaderIcon, SendIcon } from "lucide-react";
import { ChatBlockRenderer } from "@/components/ai/ChatBlockRenderer";
import type { AgentEvent, ConversationMessage } from "@/components/ai/types";
import type { AgentConfig } from "@/types";

interface ChatPanelProps {
  projectId: string;
  selectedFile: string | null;
  config: AgentConfig;
}

function uid(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

function appendToLastBlock(
  blocks: ConversationMessage["blocks"],
  type: "markdown" | "reasoning",
  content: string
) {
  const last = blocks[blocks.length - 1];

  if (last?.type === type) {
    return [
      ...blocks.slice(0, -1),
      {
        ...last,
        content: last.content + content,
      },
    ];
  }

  return [
    ...blocks,
    {
      id: uid(type),
      type,
      content,
      collapsed: type === "reasoning",
    },
  ];
}

export default function ChatPanel({
  projectId,
  selectedFile,
  config,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ConversationMessage[]>([
    {
      id: uid("message"),
      role: "assistant",
      blocks: [
        {
          id: uid("markdown"),
          type: "markdown",
          content:
            "Ask the builder to inspect files, explain a component, or generate code for the current project.",
        },
      ],
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const userMessage = inputValue.trim();
    if (!userMessage || loading) {
      return;
    }

    setInputValue("");
    setLoading(true);

    const nextMessages = [
      ...messages,
      {
        id: uid("message"),
        role: "user" as const,
        blocks: [
          {
            id: uid("markdown"),
            type: "markdown" as const,
            content: userMessage,
          },
        ],
      },
      {
        id: uid("message"),
        role: "assistant" as const,
        blocks: [],
      },
    ];

    setMessages(nextMessages);

    try {
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          project_id: projectId,
          message: userMessage,
          selected_file: selectedFile,
          model: config.model,
          temperature: config.temperature,
          provider: config.provider,
          api_key: config.apiKey,
          mode: config.mode,
        }),
      });

      if (!response.ok || !response.body) {
        const errorText = await response.text();
        throw new Error(errorText || "Agent request failed.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) {
            continue;
          }

          const streamEvent = JSON.parse(trimmed) as AgentEvent;

          setMessages((currentMessages) => {
            const currentAssistant = currentMessages[currentMessages.length - 1];
            if (!currentAssistant || currentAssistant.role !== "assistant") {
              return currentMessages;
            }

            let blocks = currentAssistant.blocks;

            if (streamEvent.type === "assistant_delta") {
              blocks = appendToLastBlock(blocks, "markdown", streamEvent.text);
            }

            if (streamEvent.type === "reasoning_delta") {
              blocks = appendToLastBlock(blocks, "reasoning", streamEvent.text);
            }

            if (streamEvent.type === "tool_call") {
              blocks = [
                ...blocks,
                {
                  id: uid("tool-call"),
                  type: "tool_call",
                  name: streamEvent.name,
                  arguments: streamEvent.arguments,
                },
              ];
            }

            if (streamEvent.type === "tool_result") {
              blocks = [
                ...blocks,
                {
                  id: uid("tool-result"),
                  type: "tool_result",
                  name: streamEvent.name,
                  result: streamEvent.result,
                },
              ];
            }

            if (streamEvent.type === "code_block") {
              blocks = [
                ...blocks,
                {
                  id: uid("code"),
                  type: "code",
                  language: streamEvent.language,
                  code: streamEvent.code,
                },
              ];
            }

            if (streamEvent.type === "artifact") {
              blocks = [
                ...blocks,
                {
                  id: uid("artifact"),
                  type: "artifact",
                  title: streamEvent.title,
                  artifactType: streamEvent.artifactType,
                  data: streamEvent.data,
                },
              ];
            }

            if (streamEvent.type === "error") {
              blocks = [
                ...blocks,
                {
                  id: uid("markdown"),
                  type: "markdown",
                  content: `Error: ${streamEvent.message}`,
                },
              ];
            }

            return [
              ...currentMessages.slice(0, -1),
              {
                ...currentAssistant,
                blocks,
              },
            ];
          });
        }
      }
    } catch (error) {
      setMessages((currentMessages) => {
        const currentAssistant = currentMessages[currentMessages.length - 1];
        if (!currentAssistant || currentAssistant.role !== "assistant") {
          return currentMessages;
        }

        return [
          ...currentMessages.slice(0, -1),
          {
            ...currentAssistant,
            blocks: [
              ...currentAssistant.blocks,
              {
                id: uid("markdown"),
                type: "markdown",
                content:
                  error instanceof Error
                    ? `Error: ${error.message}`
                    : "Error: Something went wrong.",
              },
            ],
          },
        ];
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-4 overflow-auto pr-1">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-slate-500">
            <div className="text-center">
              <p className="mb-2 text-lg font-semibold">Start building</p>
              <p className="text-sm">Describe what you want to create or improve.</p>
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={[
                "space-y-3 rounded-3xl px-4 py-3 text-sm leading-6",
                message.role === "user"
                  ? "ml-8 bg-cyan-400 text-slate-950"
                  : "mr-8 border border-white/10 bg-slate-950/60 text-slate-200",
              ].join(" ")}
            >
              {message.blocks.length === 0 ? (
                <div className="text-slate-400">Working...</div>
              ) : (
                message.blocks.map((block) => (
                  <ChatBlockRenderer key={block.id} block={block} />
                ))
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        {selectedFile ? (
          <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 px-3 py-2 text-xs text-cyan-100">
            Active file context: <span className="font-mono">{selectedFile}</span>
          </div>
        ) : null}

        <div className="flex gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask the agent to inspect, explain, or generate changes..."
            disabled={loading}
            className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-300/40 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={loading || !inputValue.trim()}
            className="rounded-2xl bg-cyan-400 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <LoaderIcon className="h-5 w-5 animate-spin" />
            ) : (
              <SendIcon className="h-5 w-5" />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
