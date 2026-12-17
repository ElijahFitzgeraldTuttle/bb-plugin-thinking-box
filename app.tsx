import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { definePluginApp, useComposer, useSdk } from "@get-bb/plugin-sdk/app";
import { REASONING_EVENT, applyReasoningEvents, displayText, emptyBuffer, maxSeqOf } from "./lib/thinking.ts";
import "./app.css";

const POLL_MS = 500;

/**
 * Rolling thinking text for a running thread. bb hands Claude's thinking over one block at a time, so this reads the
 * thread's reasoning events (newer than where the run started) instead of the timeline's momentary "activeThinking".
 * Empty and idle when the agent is not running.
 */
function useThinkingText(threadId: string | null, running: boolean): string {
  const sdk = useSdk();
  const [text, setText] = useState("");
  useEffect(() => {
    setText("");
    if (!threadId || !running) return;
    let stopped = false;
    let inFlight = false;
    let buf = emptyBuffer(-1);
    const abort = new AbortController();
    const tick = async () => {
      if (stopped || inFlight || document.visibilityState === "hidden") return;
      inFlight = true;
      try {
        if (buf.lastSeq < 0) {
          const tl = await sdk.threads.timeline({ threadId, summaryOnly: "true", segmentLimit: "1", signal: abort.signal });
          buf = emptyBuffer(maxSeqOf(tl));
        }
        const rows = await sdk.threads.events.list({
          threadId, afterSeq: String(buf.lastSeq), types: [REASONING_EVENT], order: "asc", limit: "100", signal: abort.signal,
        } as Parameters<typeof sdk.threads.events.list>[0]);
        const next = applyReasoningEvents(buf, rows);
        if (!stopped && next !== buf) { buf = next; setText(next.text); }
      } catch {
        /* keep what is shown; the next tick retries */
      } finally {
        inFlight = false;
      }
    };
    void tick();
    const timer = setInterval(tick, POLL_MS);
    return () => { stopped = true; abort.abort(); clearInterval(timer); };
  }, [sdk, threadId, running]);
  return text;
}

function ThinkingBanner() {
  const composer = useComposer();
  const threadId = composer.scope.kind === "thread" ? composer.scope.threadId : null;
  const text = displayText(useThinkingText(threadId, composer.isRunning));
  const body = useRef<HTMLDivElement>(null);
  // Follow the newest line until the user scrolls up; scrolling back to the bottom follows again.
  const pinned = useRef(true);
  const [following, setFollowing] = useState(true);
  const [hiddenAbove, setHiddenAbove] = useState(false);
  const sync = useCallback(() => {
    const b = body.current;
    if (!b) return;
    if (pinned.current) b.scrollTop = b.scrollHeight;
    setHiddenAbove(b.scrollTop > 1);
  }, []);
  const onScroll = useCallback(() => {
    const b = body.current;
    if (!b) return;
    pinned.current = b.scrollHeight - b.scrollTop - b.clientHeight < 4;
    setFollowing(pinned.current);
    setHiddenAbove(b.scrollTop > 1);
  }, []);
  const jumpToLatest = useCallback(() => {
    pinned.current = true;
    setFollowing(true);
    sync();
  }, [sync]);
  useLayoutEffect(sync, [text, sync]);
  useEffect(() => {
    const b = body.current;
    if (!b) return;
    const ro = new ResizeObserver(sync);
    ro.observe(b);
    return () => ro.disconnect();
  }, [sync, !text]);
  useEffect(() => { if (!text) { pinned.current = true; setFollowing(true); } }, [text]);
  if (!text) return null;
  return (
    <section className="tb-box" aria-label="Agent thinking">
      <div className="tb-head">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z" />
          <path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
        </svg>
        <span className="tb-label">Thinking</span>
        {!following && <button type="button" className="tb-latest" onClick={jumpToLatest}>Jump to latest ↓</button>}
      </div>
      <div ref={body} className={"tb-body" + (hiddenAbove ? " tb-clipped" : "")} onScroll={onScroll} tabIndex={0} aria-label="Thinking so far, scrollable">
        <div className="tb-text">{text}</div>
      </div>
    </section>
  );
}

export default definePluginApp((app) => {
  app.composer.customize({
    id: "thinking-box",
    scopes: ["thread"],
    banners: [{ id: "thinking", chrome: "bare", component: ThinkingBanner }],
  });
});
