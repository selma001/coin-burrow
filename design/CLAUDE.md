# Coin Burrow: build brief

A cute pixel art **desktop app** for one person to track a monthly salary and what they spend. A hamster guards a coin jar that shows how much of the salary is left.

## What is in this kit
| Path | Use |
|---|---|
| `screens/*.html` | The approved design, as static pages. **These decide layout, copy and spacing.** |
| `screenshots/*.png` | The same screens as pictures, including the narrow window |
| `kit.css` | Tokens and component classes. Use these; don't invent new colours or sizes |
| `components.html` | Every component and its states |
| `assets/sprites.js` | ES module that draws the live hamster, jar, shelf and app icon on a canvas |
| `assets/icons/` | 12x12 category icons. Show at whole multiples only (36px = 3x) |
| `assets/scenes/` | Still pictures of the scene, for comparison |
| `assets/fonts/` | Jersey 20 (open licence, file included). Bundle it, don't load it from the web |
| `reference/early-draft.html` | Early working draft. Reuse its logic, **not** its layout or its saving code |

If two files disagree, `screens/` wins, then `kit.css`, then this brief.

## Before you start
Ask which system it must run on (Windows, macOS or Linux). Unless told otherwise, use Electron with plain HTML, CSS and JavaScript, and produce an installer for that system. Default window 1080 x 820, minimum 380 x 480.

## Rules
- Private and offline. Store data in a local file in the app's data folder. No account, no analytics, no network calls.
- Write safely: save to a temporary file, then rename it, and keep one backup copy.
- The numbers in `screens/` are made up. Ship with no data, so a new user sees `first-run.html`.
- Treat notes as text, never as HTML.

## Data
```
settings  { goal: number, currency: string }              // currency defaults to "DA"
          // added later: name, theme ("pink" | "blue"), music, sounds, muted, pixelCursor, momGift, dadGift, momFor, dadFor
salary    { month: "YYYY-MM", amount: number }            // one per month in which it changed
entry     { id, kind: "out" | "in", amount, category, note, date: "YYYY-MM-DD", repeats: boolean, createdAt }
```
Category ids: `food out go home bills phone care wear fun gift other`. Names and colours are in `sprites.js`.

## How it works
- **Salary carries forward.** A month uses the latest salary set in that month or earlier. Changing it never alters earlier months. (Added later: an "I got paid" button works on any day, for this month or the next. As a reminder, in the last 7 days of a month the app asks for the next month's salary, with the last one filled in; if that was missed, it asks once the new month starts. "Not yet" keeps the carried amount and asks again next time.)
- **Came in** = salary + received entries. **Spent** = spent entries. **Left** = came in - spent.
- **Per day** (current month only) = (left - goal) / days remaining including today, rounded down. If that is zero or less, say it dips into the savings goal.
- **Comparison** under "Where it went": the current month against last month up to the same day; a past month against the whole month before it. Hide it if last month has no spending.
- **Repeating entries.** If last month has repeating entries with no match here (same kind, category and note), show "Add N repeating from <month>". One click copies them, moving day 31 to the last day of a shorter month.
- **Year view** counts the carried salary only up to the current month. Clicking a month opens it.
- Clicking a category bar filters the list; clicking again clears it. Search matches note, category and amount.
- **Edit** loads the entry into the form, with "Save changes", "Cancel" and "Delete". Adding, editing and deleting each show a message with **Undo** for 8 seconds.
- The date follows today unless the user picks one, even if the app stays open overnight.
- Accept `1200`, `1 200`, `1.200`, `1,200` and `1200,50`. Show amounts as `1 200 DA`, with non-breaking spaces and at most 2 decimals.
- Settings also offers "Save everything as CSV".

## The scene
Call `drawScene(canvas, state)` from `sprites.js` on load, resize and data change, and about every 170 ms for the idle animation. Pause while the window is hidden. With reduced motion on, draw once with `still: true`.
- `frac` = left / came in, from 0 to 1. It fills the jar and the hamster's cheeks.
- `left` below 0 makes the hamster worried and empties the jar.
- `items` = categories spent on; their icons appear on the shelf.
- The window shows day, dusk or night from the computer's clock.
- Below 600px wide the shelf and window are left out. Give the scene 440px of height there and put the text at the top. `month-narrow.png` uses a cropped still picture, so its jar is cut off; the live canvas must show the hamster and the whole jar.

Use `drawIcon()` or `assets/app-icon.png` for the app icon.

## Look
- Notched pixel corners come from four box-shadows (`.btn`, `.card`). No rounded corners, blur or gradients.
- One font, one weight. Never fake bold. Don't swap in Pixelify Sans: its 5 looks like S.
- Two light palettes, pink (the kit's own) and blue (added later, in `src/ui/app.css`). No dark theme.
- Yellow means the main action, the selected item or the totals band. Nothing else.
- Below 600px wide, move each list row's category and date under its name, so the amount stays visible without scrolling sideways. The narrow screenshot doesn't show this yet.

## Done when
1. Each screen matches its screenshot at 1280px wide. At 390px it follows the two narrow-window notes above, and nothing overlaps or scrolls sideways at 390px.
2. Data survives closing and reopening the app.
3. Tests cover amount parsing, salary carry-forward, per-day, the comparison and month-end repeats.
4. Everything works by keyboard with a visible focus ring.
5. The installer runs on the user's system and the app opens with the hamster icon.
