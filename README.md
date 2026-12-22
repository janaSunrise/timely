# Timely

Find a time that works for everyone, wherever they are.

Mark when each person is free on their own clock. Where everyone overlaps turns
gold, and you drag the meeting onto it.

## What it does

- Shows the week on any person's clock, with day and night shaded.
- Suggests the first time that suits everyone and isn't already planned.
- Shares a plan as a link. People mark their times and send a link back.
- Writes invites in each person's local time and exports calendar files.

There is no server or account. A plan is saved in the browser, and a shared link
carries the whole plan after the `#`, which browsers don't send anywhere. Links
are snapshots: change the plan and you need to share a new one.

## Run it

```bash
bun install
bun dev
```

`bun run build` makes the production build and `bun run lint` checks the code.

## Theme

Colors, shadows and easing live in `registry/timely.json`, a shadcn theme. Change
them there and run `bun run theme`, which writes `src/app/globals.css`.

## Code

- `src/lib` holds the plan, time zone math, scheduling and sharing.
- `src/components/planner` holds the interface.
- `src/components/ui` holds shadcn components.
