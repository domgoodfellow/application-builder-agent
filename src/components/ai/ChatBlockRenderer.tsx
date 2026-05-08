"use client";

import type { ChatBlock } from "./types";

type ChatBlockRendererProps = {
  block: ChatBlock;
};

export function ChatBlockRenderer({ block }: ChatBlockRendererProps) {
  if (block.type === "markdown") {
    return (
      <div className="whitespace-pre-wrap text-sm leading-6 text-inherit">
        {block.content}
      </div>
    );
  }

  if (block.type === "reasoning") {
    return (
      <details
        open={!block.collapsed}
        className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-3"
      >
        <summary className="cursor-pointer text-xs font-medium uppercase tracking-[0.2em] text-amber-200">
          Agent status
        </summary>
        <div className="mt-2 whitespace-pre-wrap text-sm leading-6 text-amber-100/80">
          {block.content}
        </div>
      </details>
    );
  }

  if (block.type === "tool_call") {
    return (
      <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-3">
        <div className="text-xs font-medium uppercase tracking-[0.2em] text-cyan-200">
          Tool call
        </div>
        <div className="mt-2 text-sm text-cyan-100">{block.name}</div>
        <pre className="mt-2 overflow-auto rounded-xl bg-slate-950 p-3 text-xs text-slate-300">
          {JSON.stringify(block.arguments, null, 2)}
        </pre>
      </div>
    );
  }

  if (block.type === "tool_result") {
    return (
      <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-3">
        <div className="text-xs font-medium uppercase tracking-[0.2em] text-emerald-200">
          Tool result
        </div>
        <div className="mt-2 text-sm text-emerald-100">{block.name}</div>
        <pre className="mt-2 overflow-auto rounded-xl bg-slate-950 p-3 text-xs text-slate-300">
          {block.result}
        </pre>
      </div>
    );
  }

  if (block.type === "code") {
    return (
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950">
        <div className="border-b border-white/10 px-3 py-2 text-xs uppercase tracking-[0.2em] text-slate-500">
          {block.language || "code"}
        </div>
        <pre className="overflow-auto p-4 text-sm text-slate-200">
          <code>{block.code}</code>
        </pre>
      </div>
    );
  }

  if (block.type === "artifact") {
    return (
      <div className="rounded-2xl border border-fuchsia-400/20 bg-fuchsia-400/5 p-3">
        <div className="text-xs font-medium uppercase tracking-[0.2em] text-fuchsia-200">
          Artifact - {block.artifactType}
        </div>
        <div className="mt-2 text-sm font-medium text-fuchsia-100">
          {block.title}
        </div>
        <pre className="mt-2 overflow-auto rounded-xl bg-slate-950 p-3 text-xs text-slate-300">
          {JSON.stringify(block.data, null, 2)}
        </pre>
      </div>
    );
  }

  return null;
}
