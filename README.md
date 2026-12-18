# Nearest Time

Insert the current time into a note, rounded to the nearest 5, 10, 15, 30 or 60 minutes, or rounded down or up,
with your own format, prefix and suffix. Made for logs, meeting notes and timesheets: start a meeting at
**09:15** rather than 09:13, and finish at **10:30** rather than 10:28.

Works on desktop, phones and tablets. 100% local: it changes only the note you are typing in, and only when you ask.

I know its a bit similar to some other time insertion plugins but this one works for me

> [!NOTE]
> **0.1.0:** first release. See [the release notes](docs/release-notes/0.1.0.md).
>
> Earlier releases: see [all the releases on GitHub](https://github.com/27escape/nearest-time-obsidian/releases).

## What it does

- **Type `/now`** at the start of a line or after a space: a small menu shows the time three ways (nearest, rounded
  down, rounded up). Pick one with Enter or a tap; `/now` is replaced by the time. Escape leaves what you typed.
  With Obsidian's Slash commands plugin on, its menu shows while you type `/n` and `/no`; at `/now` the time menu
  takes over. Any other `/…` still goes to Slash commands.
- **Or use a command** from the command palette, a hotkey or the mobile toolbar:
  - *Nearest Time: Insert time*: rounded your default way
  - *Nearest Time: Insert time rounded down*: handy for start times
  - *Nearest Time: Insert time rounded up*: handy for end times

The time goes in at the cursor (at every cursor, if you have several) and replaces any selected text. One undo takes
it out again.

## Rounding

| Rounding | 10:07 with 15 minutes | 10:08 with 15 minutes |
|---|---|---|
| Nearest | 10:00 | 10:15 |
| Rounded down | 10:00 | 10:00 |
| Rounded up | 10:15 | 10:15 |

- *Nearest*: exactly halfway rounds up (10:07:30 → 10:15). Seconds count.
- *Rounded up*: a time already on the interval stays as it is.
- Rounding follows your device's clock. Late at night it can pass midnight: 23:53 to the nearest 15 minutes is
  00:00, and a format that shows the date shows the next day.

## Format

- **Time format** uses the same codes as Obsidian's date settings (Moment.js): `HH:mm` gives 09:15, `h:mm a` gives
  9:15 am, `YYYY-MM-DD HH:mm` adds the date. Empty means `HH:mm`.
- **Prefix** and **suffix** go before and after the time, exactly as you type them, spaces included:
  - `**` and `**` give **09:15** in bold
  - `- ` and ` ` give a list item, `- 09:15 `, ready to type after
  - `[` and `]` give [09:15]

## Hotkeys

The plugin sets no hotkeys of its own. To add one: Settings → Hotkeys, search for *Nearest Time*, and click the `+`
next to a command.

On phones and tablets, add the commands to the toolbar: Settings → Mobile → Manage toolbar options.

## Settings

| Setting | What it does | Default |
|---|---|---|
| Round to | 1, 5, 10, 15, 30 minutes or 1 hour | 5 minutes |
| Default rounding | Used by *Insert time*, and listed first in the menu | Nearest |
| Time format | Moment.js format | `HH:mm` |
| Prefix | Text before the time | empty |
| Suffix | Text after the time | empty |
| Menu trigger | What you type to open the menu; empty turns the menu off | `/now` |

The settings page shows a preview of what each rounding would insert now. Under *Version*, *What's new* shows the
release notes; after an update, a notice says so (click it to read them).

## Installing

From Obsidian: Settings → Community plugins → Browse, search for *Nearest Time*. Needs Obsidian 1.13.1 or later.

Before it is in the directory, or to try a development build, add `27escape/nearest-time-obsidian` to the
[BRAT](https://github.com/TfTHacker/obsidian42-brat) plugin.

## Developing

Plain JavaScript, no runtime dependencies and no bundler: see [AGENTS.md](AGENTS.md) for the layout, build, tests
and the release steps, and [docs/spec.md](docs/spec.md) for the specification.

## Licence

MIT, © 2026 Kevin Mulholland.
