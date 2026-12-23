"use client";

import { useCallback, useRef } from "react";
import { ConnectionPanel } from "./components/ConnectionPanel";
import {
  MessageComposer,
  type EditorHandle,
} from "./components/MessageComposer";
import { MessageHistory } from "./components/MessageHistory";
import { useWebSocketTester } from "./hooks/useWebSocketTester";

export default function WebSocketTesterPage() {
  const { state, stats, entries, connect, disconnect, send, clear } =
    useWebSocketTester();
  const editor = useRef<EditorHandle>(null);
  const fill = useCallback((text: string) => editor.current?.fill(text), []);
  return (
    <div className="min-w-0 space-y-6">
      <ConnectionPanel
        state={state}
        stats={stats}
        connect={connect}
        disconnect={disconnect}
      />
      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <MessageComposer
          ref={editor}
          enabled={state.status === "open"}
          send={send}
        />
        <MessageHistory
          entries={entries}
          onUse={fill}
          clear={clear}
          dropped={stats.dropped}
        />
      </div>
    </div>
  );
}
