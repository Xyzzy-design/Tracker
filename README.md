# Exercise Journal V2.3.1

Personal strength and cardio journal for iPhone and desktop. Publish index.html, manifest.json, sw.js, instructions.js, analytics.js, analytics-ui.js, history.js, analytics.css, the three PNG icons and the entire guides/ directory. Serve them together over HTTPS at the existing origin and path. No build step is required. See [Analytics](ANALYTICS.md) for calculation rules.

## V2.3.1 · Exercise pool expansion

The pool now includes Dumbbell Hammer Curl, Incline Dumbbell Curl, Seated Dumbbell Overhead Triceps Extension, Reverse Pec Deck Fly, Cable Lateral Raise, Assisted Pull-Up, Lying Leg Curl and Machine Abdominal Crunch. Hack Squat is active by default again. The standard Machine Chest Press remains available. The recommended workouts are unchanged.

In More → Exercise Pool, expand an exercise and tap Archive. Choose Archived in the filter to restore it. Archiving hides an exercise from additions and substitutes. Existing workouts and plans keep their exercises. Saved personal archive preferences take precedence over defaults.

For Assisted Pull-Up enter machine assistance in pounds. Strength compares the lowest assistance recorded for matching rep counts and units. CSV exports put assistance in the assistance_lb column.

## V2.3.0 · Instructions and substitutions

Dumbbell Bent-Over Row is a two-arm Back exercise with a default of 3 × 8–12 reps. Record the weight of one dumbbell. The recommended plans have not changed.

Choose Substitute on a workout card. The list prioritizes similar movements, then the same group. Only active exercises outside the workout are offered. The new exercise takes the open set slots and its own rep range. Logged reps and RIR stay with the original movement. Unused weight entries reset. Completed exercises with no open sets stay intact. The pre-swap draft is archived. The selection persists for this workout and leaves My Plans and previous workouts unchanged.

Open Instruction in a workout or the pool for technique and muscle information. All 34 active strength exercises use paired local WebP illustrations. Static holds and carries use a single view. Arm circles, horizontal arm swings and custom exercises have text guidance only. The archived seated dumbbell calf raise labels its machine example. The application caches illustrations for offline use where space allows.

[Exercise data by RepDB (repdb.co)](https://repdb.co/) · [Free tier image license](https://github.com/RepDB/exercise-dataset/blob/main/LICENSE-DATA.md). Images are bundled for in-app use only.

## History and insights

History opens on the current month. Strength and cardio share a timeline grouped by local workout date, newest first. Same-day cards do not imply a recorded time order. Filters cover routines, cardio activities, save status and incomplete workouts. A custom date range overrides the month. Reset filters returns to this month. Viewing records does not save or upload anything.

A card reports the saved record, separately from any draft. Synced requires matching local storage, an active online account with a server snapshot and matching acknowledged content, with no outstanding edit or error for that record. It does not certify that another device has downloaded the record. Pending means changes await confirmation. Checking means cloud status is unverified. Local only means the device is signed out. Error points to Cloud Sync. For Unsaved, export immediately before closing the app.

Expand a workout to check sets, extras, missing entries, warm-up and notes. Completion uses saved prescriptions and caps credit per exercise. Older records without a usable snapshot show recorded totals only. Changes to My Plans now carry an optional effectiveFrom date. Existing records are never backfilled. Analytics → Consistency shows plan changes seen in saved workouts. Exercise Pool → custom exercise → Muscle assignments lets you select a primary and secondary subgroup. These optional fields use existing custom exercise records.

## V2.2.1 sync queue recovery

The local queue now references matching immutable archive entries in the journal by ID. New archive uploads are reconstructed on startup before syncing. Workout and draft edits, conflict bases, changed archives and deletions retain full queue entries. No journal entries are pruned. Existing full-value queues are accepted. Diagnostics include the most recent queue storage exception name.

If V2.2.0 blocks the update because the queue cannot be saved, export a full JSON backup first. Once the updated worker is waiting, close all tabs and standalone instances for this site and reopen online. Keep the app installed and preserve site data. Check the version, then Cloud Sync → Check & Sync Now. Confirm pending changes and errors reach zero on both devices.

## Upgrading from V2.2.1

1. Before rollout export a separate JSON backup from each device. Keep the files private. Check pending changes and ensure both devices use the same account. Preserve any outstanding offline edits.
2. Publish only the runtime files. After saving current edits, accept the update on each device and verify V2.3.1 in the header. Keep the original installation and browser storage. No re-import is needed.
3. Check History, custom plans, archives, timers and open drafts on both devices. In Cloud Sync check for zero pending changes and a recent successful sync. A server snapshot is required. The timestamp does not certify that another device has uploaded its edits.
4. For acceptance testing use an isolated Firebase project and synthetic data. Verify both directions between installed iPhone and MacBook, an offline edit and reconnect, concurrent edits, a deletion and restoration, and account boundaries. Check each account can only access its own records. A separate branch alone still targets the configured Firebase project.

## Compatibility and recovery

V2.2 keeps the recording UI, workout plans, schema 3 exports, liftlog.v1 journal, liftlog.v1.cloud17 queue, document IDs, Firebase project and json-v1 payloads. The queue can now include lastSync. No destructive migration or pruning is performed. Legacy native-value documents are still accepted. Automatic conflict selection retains the more complete strength record and prefers the server on ties, deletion conflicts and other record types. Both versions are archived in the transaction.

The app retries failed initialization and reconnects after returning online or resuming. A local write error pauses sync. Export the in-memory journal before closing the page. Check free storage and use Check & Sync Now to retry. Keep one active tab per browser profile. If another tab changed the journal, back up unsaved edits before reopening. Never clear storage to fix a sync failure. Export sync diagnostics includes journal and queue sizes in UTF-8 bytes, not total browser quota use.

To recover a specific version, open Cloud Sync → Revision archive → Refresh archive. Use Export copies on the desired entry, then Backup → Import JSON on the same journal. Review the record key before confirming. The current version is archived first and the restored record joins the normal sync queue. Supported entries include strength workouts, drafts, cardio and plans. Saved workouts and drafts remain separate. Null conflict sides, raw backup chunks and unsupported revisions are export-only. A full backup still uses the ordinary merge flow.

## Regression tests

Run with Node 22+, Python 3 and Playwright Chromium. CHROME_PATH can select a local Chrome executable. Tests use synthetic data by default. Keep backups, diagnostics and test outputs outside the public site.

```sh
node tests/analytics.test.js
node tests/sync.test.cjs
git show 71b06d4:index.html > /tmp/previous-journal.html
git show 71b06d4:sw.js > /tmp/previous-worker.js
node tests/upgrade.test.cjs /tmp/previous-journal.html /tmp/previous-worker.js
```

The sync suite intercepts the SDK and uses isolated browser contexts with a shared in-memory server. It exercises client reconciliation, failure handling and archive recovery. It cannot establish real Firestore transaction contention, deployed rules, iOS background behavior or live account isolation. The upgrade suite starts a loopback server, verifies exact storage preservation, tests offline Analytics and History, mixed activity ordering, date and completion filters, workout logging, the optional finisher, keyboard and pointer reordering, imports and timezone boundaries. Default Tuesday, Friday and Sunday plans contain 19, 19 and 24 working sets respectively.
