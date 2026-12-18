# Nearest Time — specification

Status: agreed 18 Dec 2026 (rewritten from the first SPEC.md). Plugin name **Nearest Time**, id `nearest-time`,
repository `27escape/nearest-time-obsidian`, MIT licence.

## Purpose

Insert the current time into a note, rounded to a chosen interval, with formatting of the user's choice. It is meant
for logs, meeting notes and timesheets, where times such as 09:15 and 10:30 are wanted rather than 09:13 and 10:28,
and where a start time is usually rounded down and an end time rounded up.

What sets it apart from similar plugins: the rounding direction can be chosen each time the time is inserted
(nearest, down or up), from a `/now` menu as you type or from three commands.

## Ways to insert the time

1. **Commands** (command palette, hotkeys, mobile toolbar):
   - *Insert time*: rounded in the default direction (a setting)
   - *Insert time rounded down*
   - *Insert time rounded up*

   The plugin sets no default hotkeys (Obsidian's guidelines): the user assigns them under Settings → Hotkeys.
2. **The `/now` menu**: typing the trigger text (default `/now`) at the start of a line or after a space opens a small
   menu as you type with three choices, showing what each would insert:
   - `10:15` nearest
   - `10:00` rounded down
   - `10:15` rounded up

   The default direction is listed first. Enter (or a tap) replaces the trigger text with the chosen time; Escape
   closes the menu and leaves the text as typed. An empty trigger setting turns the menu off. Text such as
   `https://a/now` or `/nowhere` doesn't open the menu. Obsidian shows one such menu at a time, and its core Slash
   commands plugin opens on any `/`: the time menu is put ahead of it, so at the exact trigger the time menu wins,
   and every other `/…` still goes to Slash commands.

## Rounding

- **Interval**: 1, 5, 10, 15, 30 or 60 minutes (default 5).
- **Direction**:
  - *Nearest*: to the closest multiple of the interval; exactly halfway rounds up (with 15 minutes, 10:07:29 → 10:00,
    10:07:30 → 10:15). Seconds count.
  - *Down*: to the multiple at or before now (10:14 → 10:00 with 15 minutes).
  - *Up*: to the multiple at or after now (10:01 → 10:15); a time already on a multiple, to the second, stays as it is.
- Rounding follows the clock on the device (local time), counted from midnight, so 60 minutes always gives whole
  hours, whatever the time zone.
- Rounding can pass midnight: 23:53 rounded to the nearest 15 minutes is 00:00 the next day. A format that shows the
  date shows the next day's date.

## Format

- **Time format**: a Moment.js format string, as used by Obsidian's own date settings (default `HH:mm`; `h:mm a`
  gives 9:15 am; `YYYY-MM-DD HH:mm` adds the date). An empty format means `HH:mm`.
- **Prefix** and **suffix**: text put before and after the time, exactly as typed, spaces included. For example a
  prefix and suffix of `**` make the time bold: `**10:15**`.
- The settings page shows a preview of what would be inserted now.

## Inserting

- At the cursor; selected text is replaced by the time.
- With several cursors, the time goes in at each of them.
- The cursor ends after the inserted text; one undo removes it.
- Only the note being edited changes, and only when the user asks (a command or the menu). The plugin reads and
  writes nothing else in the vault.

## What's new

After an update (including the development builds between releases), a notice says the plugin was updated;
clicking it opens the release notes for the new version, carried inside the plugin. No notice on the first install.

## Settings

One settings page, drawn by Obsidian from definitions (the declarative settings API, Obsidian 1.13.1 or later), so
the settings are searchable:

| Setting | Default |
|---|---|
| Round to | 5 minutes |
| Default rounding | Nearest |
| Time format | `HH:mm` |
| Prefix | empty |
| Suffix | empty |
| Menu trigger | `/now` |
| Preview | — (shows the result now) |

## Platforms

Desktop and mobile (phones and tablets) from the first release.

## Rules

- 100% local: no network, no system notifications, no `eval`, no `innerHTML` with data.
- Plain JavaScript, no runtime dependencies; the build joins the source files (as Neon Work does).
- Every bug fixed gets a unit test or a check.

## Later (not in the first release)

- Several named formats (for example "meeting" bold and "log" plain), each with its own command.
- Start and end times with the duration worked out.
- A custom interval beyond the six above.
