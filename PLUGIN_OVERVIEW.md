Watch your agent's reasoning unfold right above the message box without scrolling back up through the thread.

## What you get

- A compact 5-line banner mounted above the thread composer whenever an active run produces reasoning events.
- Automatic follow to the newest line with a subtle top fade when earlier thinking scrolls out of view.
- Free scrolling up through the current run's reasoning, plus a **Jump to latest** button that snaps back to live updates.
- Native BB theme styling and `prefers-reduced-motion` support, with no configuration or extra panes required.

## How it works

When a thread starts running, Thinking Box reads the thread's `item/reasoning/textDelta` events every 500 ms (pausing when the tab is hidden) starting from the current run's sequence number. Consecutive deltas in the same reasoning block stay on one line, new blocks start on a new line, and blank lines are stripped so every visible line carries text. Once the turn finishes, the box clears and hides itself.

Providers that deliver reasoning as completed blocks update one block at a time rather than token by token.

## Requirements

- BB `>=0.45` with Plugin SDK `>=0.6.15`.
- No external services, accounts, or extra runtime dependencies.
