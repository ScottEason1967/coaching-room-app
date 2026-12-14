# The Coaching Room | 14 December 2026

## What got in the way

The old editor picked players before the coach had decided who the practice was for. It also treated a change made while looking at one frame as a decision about every frame. That made a simple instruction like "put Joe on the wing for the second phase" hard to carry out safely.

## What changed

| Coaching task | Behaviour in this update |
| --- | --- |
| Draw a general practice | Start with positions. A suggested squad is optional. An empty squad works too. |
| Coach one player | Tap a marker on the sketch or drill and choose **Assign player**. Everyone else can stay unnamed. Remove a name without losing the marker. |
| Change a single phase | The current frame is the default. Choose this and later frames or all frames if needed. The preview identifies changes before confirmation. Frames without the marker stay untouched. |
| Change a routine | Starting positions keep their jobs when names change. Changing a later frame leaves the starting jobs alone. |
| Reuse a drill | The sketch saves its current frame as a drill. Names in a library drill apply wherever that team uses it. For a one off change, expand the practice in the session and choose **Make a copy for this session**. This adds a separate drill to the library. |
| Save on a phone | The selected player toolbar used to close as the finger went down, moving the Save to button. The button now receives the tap. |
| Control who sees names | New boards and routines start with player page visibility off. Staff can still have access. A shared snapshot can contain names and numbers. Previous shares remain in place. |

## Try this before publishing

Open the sample, continue and select an unnamed position. Assign a player for frame two only. Check frames one and three. Undo, select a player already elsewhere on the pitch and check the proposed changes before confirming. Remove the name and check that the position remains.

## Evidence and limits

The browser tests use sample data. The assignment checks cover scope, swaps, removal, undo, reload, shape changes, conversion to a drill, team separation, session copies, routine jobs and an empty futsal squad. The play builder checks cover football and futsal. Workspace checks include search, calendar, briefing, drills, backup, storage limits and a simulated PIN flow.

Layout checks cover 22 screens at widths of 320, 390, 900 and 1366 pixels. These checks catch layout problems. They do not exercise every action on every screen.

Before using real player names, check a test account on a second device. Confirm that a new routine stays off the player page until shared, verify staff access and check that edits sync. Check an existing installed app after updating and reopening offline. Live Supabase permissions, simultaneous editing and physical phones were outside this test run. The older Python browser suite was not run.

## Repeat the checks

With Node, Playwright and Chrome available, run the following from the repository root.

~~~powershell
node tests/preview.cjs ../CoachingReview.html
node tests/layouts.cjs ../CoachingReview.html
node tests/assignments.cjs
node tests/play-builder.cjs
node tests/workspace.cjs
~~~
