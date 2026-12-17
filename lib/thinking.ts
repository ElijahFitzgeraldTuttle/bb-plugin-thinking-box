/** Pure helpers for the thinking box (no DOM, no SDK). */

export const REASONING_EVENT = "item/reasoning/textDelta";
const MAX_CHARS = 20000;

export type ThinkingBuffer = { text: string; lastItemId: string | null; lastSeq: number };

export const emptyBuffer = (lastSeq = 0): ThinkingBuffer => ({ text: "", lastItemId: null, lastSeq });

type EventRow = { seq?: unknown; type?: unknown; data?: unknown };

/** Fold new reasoning events into the rolling text. Events are applied in seq order; seen seqs are skipped. */
export function applyReasoningEvents(buf: ThinkingBuffer, events: readonly unknown[]): ThinkingBuffer {
  const rows = (events as EventRow[])
    .filter((e) => e && e.type === REASONING_EVENT && typeof e.seq !== "undefined")
    .map((e) => ({ seq: Number(e.seq), data: (e.data ?? {}) as { itemId?: unknown; delta?: unknown } }))
    .filter((e) => Number.isFinite(e.seq) && e.seq > buf.lastSeq && typeof e.data.delta === "string")
    .sort((a, b) => a.seq - b.seq);
  if (rows.length === 0) return buf;
  let { text, lastItemId, lastSeq } = buf;
  for (const r of rows) {
    const itemId = typeof r.data.itemId === "string" ? r.data.itemId : null;
    // A new reasoning block starts on a new line; deltas of the same block continue the current line.
    if (text && itemId !== lastItemId) text += "\n";
    text += r.data.delta as string;
    lastItemId = itemId;
    lastSeq = r.seq;
  }
  if (text.length > MAX_CHARS) text = text.slice(text.length - MAX_CHARS);
  return { text, lastItemId, lastSeq };
}

/** What the box shows: no blank lines (they waste one of the five) and no trailing whitespace. */
export function displayText(text: string): string {
  return text.replace(/\r\n/g, "\n").split("\n").map((l) => l.trimEnd()).filter((l) => l !== "").join("\n").trim();
}

/** Highest event seq in a timeline summary response (where to start reading from); 0 when unknown. */
export function maxSeqOf(timeline: unknown): number {
  const v = timeline && typeof timeline === "object" ? (timeline as { maxSeq?: unknown }).maxSeq : undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}
