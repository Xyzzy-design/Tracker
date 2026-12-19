# V2.2 analytics methodology

## Architecture and storage

[analytics.js](analytics.js) normalizes the current journal in memory, calculates analytical results, and applies deterministic insight rules. [analytics-ui.js](analytics-ui.js) renders the active section and retains a small in-memory cache for recent filter ranges. [analytics.css](analytics.css) uses the existing journal theme variables. The app refreshes the analytics view after ordinary persistence and the existing remote refresh callback. These operations use the same canonical records that History uses. The analytics code has no persistence or network calls.

The temporary model contains saved strength session keys, date, routine, duration, exercise occurrences, set indexes, recorded reps, load and RIR, unit and tracking classifications, and applicable plan. Cardio records keep their existing IDs, types, recorded durations and available metrics. Diagnostics summarize exclusions and coverage. The service worker caches all three analytics assets for offline startup.

Saved local workouts count even while awaiting sync. Strength sessions need at least one eligible working set. A positive safe integer repetition count qualifies. Missing, zero, negative or invalid load does not erase otherwise valid reps. Weight-based metrics require positive finite load. Warm-up activities and time-mode holds do not count as repetitions. A workout saved with only notes or duration remains in History and does not enter strength analytics. Invalid cardio records, unsaved drafts, revision archives and identical representations of a canonical key are excluded. Different records with the same canonical key are retained as separate analytical observations and flagged. Data Quality reports live sync conflict indicators when available. Offline, an unavailable indicator does not imply a clean outbox.

## Date and measurement conventions

All reporting dates use the stored workout calendar date. Presets end on the device’s local today. Four, eight and twelve weeks include today and the preceding 27, 55 or 83 days. Six and twelve months roll back by calendar months and clamp to the last valid day of the target month. Custom dates include both bounds. All time spans the first through last eligible record across strength and cardio. The weekly set average divides sets by selected calendar days and multiplies by seven. Weeks run Monday to Sunday. Boundary weeks and open weeks are labeled partial. Period comparisons use equal numbers of calendar days. A missing or zero baseline suppresses percentage comparisons.

Analytics resolves only the display aliases verified in the app, including standing rear delt fly and Hammer Strength curl labels. Machine and dumbbell movements remain separate. An explicit supported load unit takes precedence. A stored weighted spec with no unit uses the app’s verified pounds recording convention. Legacy records without that evidence display neutral recorded-load values. Their weight-based trends and PRs are withheld. Pounds and kilograms are never combined. Dumbbell loads and unilateral reps are taken as recorded, without doubling or inferring the side convention. Cardio uses the app’s miles and mph convention when the record has no explicit conflicting unit. Explicit supported units are kept separate and unknown units are left out of pace and distance aggregations.

## Strength and personal records

| Metric | Session value |
|---|---|
| Working load | Highest eligible positive recorded load |
| Reps | Best-set repetitions, with total recorded repetitions shown separately |
| Recorded load volume | Sum of recorded load × reps for the selected exercise and unit |
| Estimated strength | Best eligible set using Epley |
| Bodyweight progression | Best unweighted repetitions, with recorded sets, total reps and average unweighted reps as supporting statistics |

Epley is load × (1 + reps / 30). For one rep, the estimate equals the recorded load. Reps 2–12 are standard, 13–15 appear as lower-confidence points, and higher reps are excluded. Extended points are outside standard e1RM PRs and smoothed progression. RIR does not adjust the estimate. Estimated strength is approximate. Recorded load volume is an exercise-specific index and cannot measure mechanical work or muscle growth.

The line chart shows raw session values and a trailing arithmetic mean of three eligible sessions. Established change needs six comparable sessions. It compares the median of the first three with the median of the last three. These windows do not overlap. First-to-latest change is preliminary. Supporting workouts can be paged through, including archived-pool exercises with active saved history. Positive resistance entered on a bodyweight movement remains visible in its recorded sets and is excluded from unweighted PRs and progression.

PR detection runs over all prior eligible history. First performances and first attempts at a load establish baselines. An improvement must exceed the previous value by more than `1e-9 × max(1, |previous|)`. Ties add no event. Categories are maximum load, reps at a previously recorded load, standard estimated strength, and unweighted bodyweight reps. Multiple qualifying sets at the same load collapse to the best evidence. Several qualifying loads retain evidence within one reps-at-load event. On the same calendar date, evidence is compared to the prior date baseline and consolidated by exercise, category and measurement convention because actual same-day sequence cannot generally be established. The displayed date filter does not reset PR baselines.

## Muscles, plans and consistency

The canonical [exercise mapping](analytics.js) covers all 34 active built-ins and recognized historical and archived-pool exercises. The taxonomy has chest, shoulders, back, arms, lower body and core, with subgroup details. It uses the verified pool descriptions as the reference where earlier records contain no structured historical muscle tags. Unknown names keep their valid sets in overall totals and are reported as unmapped.

Each set contributes one direct count for every primary subgroup, plus one secondary exposure for each secondary subgroup. These are separate counts. A direct classification takes precedence at a shared level. Parent groups deduplicate the physical set. For example, one machine shoulder press set contributes to both anterior and lateral deltoids and counts once for Shoulders. Frequency counts distinct dates, separately for direct and secondary work. Priority indicators cover chest, shoulders, biceps, triceps, quadriceps, hamstrings and glutes. Planned muscle targets are derived from plan exercises and set prescriptions.

Historical plan snapshots take precedence. The calculation supports separately verified, date-applicable plans if supplied. The current customized plan can be inspected as a labeled reference when no historical plan exists. Credited sets are capped for each planned exercise. An exercise counts as performed with any valid set, and a substitution receives credit only for its own identity. In V2.3 a replacement carries the original name in substituteFor. The session target moves the substituted set count to the new movement. Logged sets, strength trends and PRs stay with the exercise performed. The plan change timeline still uses the original plan snapshot. Extra exercises, above-target sets and skipped exercises are visible in session details. Weekly charts compare only the scope covered by verified evidence. A session snapshot does not establish the plan for an unrecorded opportunity.

The calendar compares by routine within Monday–Sunday weeks. It assigns each opportunity the nearest unmatched workout for the same routine, with stable date and key tie-breaking. Rescheduled workouts appear on the recorded date and are linked to their matching opportunity. Additional matching workouts are extras. Pending, missed and rest dates are distinguishable in text. A missed opportunity is finalized after the week ends. The denominator includes only elapsed opportunities whose scheduled dates fall within the selected range. Matching considers the whole week even when selected dates cut through it. The app currently supplies no verified historical schedule, so the display uses the labeled current Tuesday / Friday / Sunday reference. Verified-week schedule and plan logic is tested separately on synthetic evidence.

## Duration, cardio and insights

Duration uses positive finite recorded seconds. Reports show mean, median, extrema, total, routine averages, trend, coverage and aggregate sets per hour. Sets per hour divides eligible sets by the total recorded hours from the same sessions. Tuesday and Friday have 60-minute targets. Sunday has a 60-minute reference and no over-target alert.

Cardio includes the existing StairMaster, two Walking and two Running types. Reports show session counts, duration, distribution, weekly and monthly summaries, recorded distances and activity-specific trends. StairMaster level and steps/min are distinct from treadmill speed. Zero incline is valid. Treadmill distance and elevation are not inferred from a speed entry with no verified duration-wide convention. For each compatible activity and unit, pace divides minutes by recorded positive distance. Aggregate pace divides summed eligible minutes by summed eligible distance. Heart rate and RPE remain available as optional trends where recorded.

Insights read the same analytical results. Rules report PRs, changes of at least ±5% with six comparable strength sessions, completed verified schedules, completion below 80% of verified planned sets, priority muscle coverage below 80%, long Tuesday and Friday workouts, shorter sessions with similar set counts, and increased cardio minutes. Long-duration rules require the latest three valid routine durations to have a median at least ten minutes above target. Shorter-duration comparisons require six routine sessions with identical performed exercise, tracking and unit composition across both windows. Median duration must fall at least 10% while median set count stays within 10%. Cardio increases require both 20% and 15 minutes against the preceding equal-length window. Historical plan warnings apply only to completed, fully covered weeks. Overview shows up to five observations. Insights shows all qualifying evidence and links back to the relevant section. Thresholds are centralized in source.

## V2.2 additions

Overview summarizes the last calendar week intersecting the selected period, clipped to the filter boundaries. The completion denominator covers only sessions with usable saved plans. Consistency lists the first observed snapshot per routine and subsequent changes to exercise order, set counts or plan date. Older undated plans remain undated. No missed-day plan is inferred from this timeline.

A possible plateau means six recent comparable session values on six distinct dates, with the highest no more than 2% above the lowest. It is an observation, not a prediction. Repeated omissions require at least two recorded dates with the exercise planned and no credited set. Priority balance compares direct sets across at least two recorded sessions with plan evidence, flagging coverage below 80%. Custom muscle assignments apply across the exercise’s history without changing saved workouts.

## Verification

See the [regression test instructions](README.md#regression-tests). Synthetic JavaScript results are compared with independent Python calculations. Browser tests also verify that Analytics interactions leave the journal, pending queue and preferences unchanged.

## V2.3.1 assisted pull-ups

The assist tracking mode uses the existing numeric weight field for machine assistance. Zero means no assistance. History labels the value explicitly. The strength view groups comparable sets by repetition count and unit and shows the least assistance recorded. Assistance does not contribute to lifting volume, estimated one-rep max or load PRs. Completed sets still count toward muscle and workout totals.
