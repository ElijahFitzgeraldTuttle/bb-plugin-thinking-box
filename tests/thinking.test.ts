import test from "node:test";
import assert from "node:assert/strict";
import { applyReasoningEvents, displayText, emptyBuffer, maxSeqOf } from "../lib/thinking.ts";

test("displayText drops blank lines and trailing whitespace", () => {
  assert.equal(displayText("one\n\n  \ntwo  \r\n\n"), "one\ntwo");
  assert.equal(displayText("\n\n"), "");
});

const ev = (seq: number, itemId: string, delta: string) => ({ seq, type: "item/reasoning/textDelta", data: { itemId, delta } });

test("deltas of one block continue the line, a new block starts a new line", () => {
  let b = applyReasoningEvents(emptyBuffer(), [ev(2, "a", "Hello "), ev(3, "a", "world")]);
  assert.equal(b.text, "Hello world");
  b = applyReasoningEvents(b, [ev(9, "b", "Next idea")]);
  assert.equal(b.text, "Hello world\nNext idea");
  assert.equal(b.lastSeq, 9);
});

test("already-seen and out-of-order events are handled by seq", () => {
  let b = applyReasoningEvents(emptyBuffer(), [ev(5, "a", "two"), ev(4, "a", "one ")]);
  assert.equal(b.text, "one two");
  b = applyReasoningEvents(b, [ev(4, "a", "dup"), ev(5, "a", "dup")]);
  assert.equal(b.text, "one two");
});

test("events at or below the starting seq are ignored; other types are ignored", () => {
  const b = applyReasoningEvents(emptyBuffer(10), [ev(10, "a", "old"), { seq: 11, type: "item/started", data: {} }, ev(12, "a", "new")]);
  assert.equal(b.text, "new");
});

test("buffer is capped to the newest characters", () => {
  const b = applyReasoningEvents(emptyBuffer(), [ev(1, "a", "x".repeat(25000) + "END")]);
  assert.equal(b.text.length, 20000);
  assert.ok(b.text.endsWith("END"));
});

test("maxSeqOf reads the timeline's maxSeq", () => {
  assert.equal(maxSeqOf({ maxSeq: 160 }), 160);
  assert.equal(maxSeqOf({ maxSeq: "160" }), 160);
  assert.equal(maxSeqOf(null), 0);
});
