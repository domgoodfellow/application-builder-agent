"use client";

import { useState, useEffect, useRef } from "react";
import { ChatMessage, AgentConfig } from "@/types";
import { getWebSocketUrl } from "@/lib/api";
import { SendIcon, LoaderIcon } from "lucide-react";

interface ChatPanelProps {
  projectId: string;
  selectedFile: string | null;
  config: AgentConfig;
}

export default function ChatPanel({ projectId, selectedFile, config }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  function scrollToBottom() {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }

  function connectWebSocket() {
    const wsUrl = getWebSocketUrl(projectId);
    wsRef.current = new WebSocket(wsUrl);

    wsRef.current.onopen = () => {
      console.log("WebSocket connected");
    };

    wsRef.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        if (data.type === "text" && data.content) {
          setMessages((prev) => {
            const lastMessage = prev[prev.length - 1];
            if (lastMessage?.role === "assistant" && !lastMessage.content.endsWith("✓")) {
              return [
                ...prev.slice(0, -1),
                {
                  ...lastMessage,
                  content: lastMessage.content + data.content,
                },
              ];
            }
            return prev;
          });
        } else if (data.type === "tools") {
          setMessages((prev) => [
            ...prev,
            {
              role: "assistant",
              content: `🔧 Tool calls: ${JSON.stringify(data.calls, null, 2)}`,
              timestamp: Date.now(),
            },
          ]);
        } else if (data.error) {
          setMessages((prev) => [
            ...prev,
            {
              role: "assistant",
              content: `Error: ${data.error}`,
              timestamp: Date.now(),
            },
          ]);
        }
      } catch (e) {
        console.error("Failed to parse message:", e);
      }
    };

    wsRef.current.onerror = (error) => {
      console.error("WebSocket error:", error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Connection error. Make sure the backend is running.",
          timestamp: Date.now(),
        },
      ]);
      setLoading(false);
    };

    wsRef.current.onclose = () => {
      console.log("WebSocket disconnected");
    };
  }

  useEffect(() => {
    connectWebSocket();
    return () => {
      wsRef.current?.close();
    };
  }, [projectId]);

  function handleSendMessage() {
    if (!inputValue.trim() || loading || !wsRef.current) return;

    const userMessage = inputValue.trim();
    setInputValue("");
    setLoading(true);

    const messageWithContext = selectedFile
      ? `[File: ${selectedFile}]\n\n${userMessage}`
      : userMessage;

    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: messageWithContext,
        timestamp: Date.now(),
      },
    ]);

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          message: messageWithContext,
          model: config.model,
          temperature: config.temperature,
          provider: config.provider,
          api_key: config.apiKey,
        })
      );

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "...",
          timestamp: Date.now(),
        },
      ]);
    }

    setTimeout(() => {
      setLoading(false);
    }, 2000);
  }

  return (
    <div className="flex flex-col h-full bg-slate-900">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-slate-500">
            <div className="text-center">
              <p className="text-lg font-semibold mb-2">Start building!</p>
              <p className="text-sm">Describe what you want to create or ask for help.</p>
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  msg.role === "user"
                    ? "bg-blue-600 text-white"
                    : "bg-slate-800 text-slate-200 border border-slate-700"
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-slate-700 bg-slate-800 p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder="Type your request... (Shift+Enter for new line)"
            disabled={loading}
            className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 disabled:opacity-50"
          />
          <button
            onClick={handleSendMessage}
            disabled={loading || !inputValue.trim()}
            className="p-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 text-white rounded transition"
          >
            {loading ? (
              <LoaderIcon className="w-5 h-5 animate-spin" />
            ) : (
              <SendIcon className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
