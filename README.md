# Thinking Box for BB (`bb-plugin-thinking-box`)

A compact, scrollable box above the [BB](https://getbb.app) thread composer that streams your agent's thinking as it arrives, always showing the newest 5 lines.

![Thinking Box preview](./assets/preview.png)

## Install

Requires **BB >= 0.45**.

```bash
bb plugin install https://github.com/ElijahFitzgeraldTuttle/bb-plugin-thinking-box
```

Or pin to compatible `0.1.x` releases:

```bash
bb plugin install git:https://github.com/ElijahFitzgeraldTuttle/bb-plugin-thinking-box.git@^0.1.0
```

To update later:

```bash
bb plugin update thinking-box
```

## What it does

- **Composer banner**: Appears above the message box only while the active thread is running and emitting reasoning events, and disappears cleanly once the turn finishes.
- **Auto-following 5-line window**: Keeps the newest 5 lines in view with a subtle top fade when earlier lines are clipped.
- **Scroll back anytime**: Scroll up to read earlier reasoning without losing your place; click **Jump to latest ↓** (or scroll back to the bottom) to resume auto-following.
- **Zero configuration & zero runtime dependencies**: Pure UI plugin styled with BB's native theme tokens, respecting `prefers-reduced-motion`.

## How it works

While a thread is running, the banner polls the thread's `item/reasoning/textDelta` events every 500 ms (pausing automatically when the browser tab is hidden) starting from the sequence number where the run began. Deltas within the same reasoning block continue on the same line; new blocks start on a new line, and blank lines are trimmed so all 5 lines stay useful.

> **Note:** Providers that emit reasoning one finished block at a time (such as Claude) update block-by-block rather than token-by-token.

## Develop

```bash
npm install
npm run typecheck
npm test
npm run build
```

## License

MIT
