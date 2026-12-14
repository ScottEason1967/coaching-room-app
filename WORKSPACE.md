# Coaching Room | Workspace release candidate

This branch includes the play builder and the wider app changes. It is based on commit 80ae04b. Existing routes and the local database key are unchanged. No database migration is included.

## Trying the preview

Open CoachingRoom.html in Chrome or Edge. It runs locally with sample records. The sample team, players, training session, drills, board and fixture are for demonstration. Cloud services and shared links are disabled. Use the hosted project for real team records. Do not enter confidential information into a sample file.

* Open The overlap, then select Play to see the movement. Next frame applies it. Present shows the play without the editing tools. Toggle notes only when you intend the audience to read them.
* Open Creating the overlap. Change the minutes in a practice and check the new finish time in Running order.
* Open Riverside United and choose Matchday briefing. The briefing is for coaches and includes the game plan.
* Choose a day on Home to plan a session or add a fixture. The existing review requirement still applies.
* Use Ctrl K or Command K to find players, sessions or boards. The star pins a shortcut on Home for this team and browser. Six shortcuts fit on Home.
* Use Cloud sync and backup to download a backup. Restoring merges newer records and may include deletions. Check the summary first. An emergency raw data download from a failed startup is for recovery, not a version 1 backup.

## Checking the source

Run the following from the repository root with Node 22 or later, Playwright available to Node and Chrome installed. The first two tests intercept requests and use local storage in fresh browser contexts. The shared page test uses a mock response.

```sh
node tests/play-builder.cjs
node tests/workspace.cjs
node tests/preview.cjs CoachingRoom.html
node tests/layouts.cjs CoachingRoom.html
```

The preview is a local test artefact. Keep it outside the published site. The release entry point remains index.html. The existing production configuration is retained in js/config.js.

## Before releasing

Use a staging deployment and dedicated test accounts. Check login, adding and removing staff, viewer restrictions, team switching, simultaneous edits, offline edits, reconnection and a restore from a disposable team. Open player and staff links on separate devices. Check the fields exposed by each, revocation, PIN preferences and Lock. Test the installed app on a physical iPhone and iPad, including rotation, printing, and an upgrade from the previous cache. Browser viewport tests do not establish those behaviours.

The cumulative patch applies to the original commit. If the play builder commit is already installed, use the branch history instead of applying the cumulative patch twice. The repository also includes the pre-existing Python test suite. The new Node checks do not replace it.
