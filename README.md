# Exercise Journal V2.1.0

Personal strength and cardio journal for iPhone and desktop. The nine runtime files are index.html, manifest.json, sw.js, analytics.js, analytics-ui.js, analytics.css and the three PNG icons. Serve them together over HTTPS at the existing origin and path. No build step is required. See [Analytics](ANALYTICS.md) for calculation rules.

## Upgrading from V2.0.3

1. Before rollout export a separate JSON backup from each device. Keep the files private. Check pending changes and ensure both devices use the same account. Preserve any outstanding offline edits.
2. Publish only the runtime files. After saving current edits, accept the update on each device and verify V2.1.0 in the header. Keep the original installation and browser storage. No re-import is needed.
3. Check History, custom plans, archives, timers and open drafts on both devices. In Cloud Sync check for zero pending changes and a recent successful sync. A server snapshot is required. The timestamp does not certify that another device has uploaded its edits.
4. For acceptance testing use an isolated Firebase project and synthetic data. Verify both directions between installed iPhone and MacBook, an offline edit and reconnect, concurrent edits, a deletion and restoration, and account boundaries. Check each account can only access its own records. A separate branch alone still targets the configured Firebase project.

## Compatibility and recovery

V2.1 keeps the recording UI, workout plans, schema 3 exports, liftlog.v1 journal, liftlog.v1.cloud17 queue, document IDs, Firebase project and json-v1 payloads. The queue can now include lastSync. No destructive migration or pruning is performed. Legacy native-value documents are still accepted. Automatic conflict selection retains the more complete strength record and prefers the server on ties, deletion conflicts and other record types. Both versions are archived in the transaction.

The app retries failed initialization and reconnects after returning online or resuming. A local write error pauses sync. Export the in-memory journal before closing the page. Check free storage and use Check & Sync Now to retry. Keep one active tab per browser profile. If another tab changed the journal, back up unsaved edits before reopening. Never clear storage to fix a sync failure. Export sync diagnostics includes journal and queue sizes in UTF-8 bytes, not total browser quota use.

To recover a specific version, open Cloud Sync → Revision archive → Refresh archive. Use Export copies on the desired entry, then Backup → Import JSON on the same journal. Review the record key before confirming. The current version is archived first and the restored record joins the normal sync queue. Supported entries include strength workouts, drafts, cardio and plans. Saved workouts and drafts remain separate. Null conflict sides, raw backup chunks and unsupported revisions are export-only. A full backup still uses the ordinary merge flow.

## Regression tests

Run with Node 22+, Python 3 and Playwright Chromium. CHROME_PATH can select a local Chrome executable. Tests use synthetic data by default. Keep backups, diagnostics and test outputs outside the public site.

```sh
node tests/analytics.test.js
node tests/sync.test.cjs
git show 71dc3c4:index.html > /tmp/previous-journal.html
git show 71dc3c4:sw.js > /tmp/previous-worker.js
node tests/upgrade.test.cjs /tmp/previous-journal.html /tmp/previous-worker.js
```

The sync suite intercepts the SDK and uses isolated browser contexts with a shared in-memory server. It exercises client reconciliation, failure handling and archive recovery. It cannot establish real Firestore transaction contention, deployed rules, iOS background behavior or live account isolation. The upgrade suite starts a loopback server, verifies exact storage preservation, tests offline Analytics, workout logging, the optional finisher, keyboard and pointer reordering, imports and timezone boundaries. Default Tuesday, Friday and Sunday plans contain 19, 19 and 24 working sets respectively.
