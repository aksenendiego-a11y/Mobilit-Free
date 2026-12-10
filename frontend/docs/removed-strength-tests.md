# Removed strength-only tests — Mobilit-Free (openGym fork)

This fork keeps only mobility, stretching, yoga and Pilates exercises
(1,009 of the original 6,554). The test files and test cases listed here
were removed during the 2026-12-08 test-fix pass because the feature they
cover is strength-only and has no retained equivalent in this catalogue.
Nothing was removed to hide a failure: each entry below states the reason,
and the suites that remain cover the same logic through retained exercises
or custom stand-ins where that was possible.

## Deleted test files (libmisc batch, commit cc227905e)

| File | Failures removed | Reason |
|---|---|---|
| `frontend/src/lib/structuralBalance.test.js` | 16 | Thibaudeau/Poliquin/ATG structural-balance templates point at removed lifts; remapping would mean rewriting the app templates — a scope change. |
| `frontend/src/lib/exercise-muscle-batch-1.test.js` | 21 | 104 muscle-metadata entries, 0 retained. |
| `frontend/src/lib/exercise-muscle-batch-2.test.js` | 15 | 119 muscle-metadata entries, 0 retained. |
| `frontend/src/lib/exercise-muscle-olympic.test.js` | 5 | 16 Olympic entries (clean/snatch/jerk), 0 retained. |
| `frontend/src/lib/machine-kinds.test.js` | 11 | Leg-press / smith / hack-squat / pec-deck machine kinds have no retained exercises. |
| `frontend/src/lib/cardio-reps.test.js` | 26 | Counted-cardio / jump-rope ids removed; no cardio body part, no burpee/jump-rope retained. |

Total: 6 files, 94 failures removed with them.

## Deleted test cases inside kept files

### imports batch
- `import-match` MAPS: 26 entries dropped (Treadmill, Cycling, Elliptical,
  Stationary Bike, and every Bicep Curl / Chest Fly / Butterfly / Face Pull /
  Battle Ropes / Hack Squat / Cable Row / Lateral Raise / Lu Raises /
  Squeeze Press / Triceps Kickback / Lat Pulldown / Band Walks / Frog Pumps /
  Cross Cable Extension / Bayesian Curl / Floor Press / Clamshell /
  Romanian Deadlift entry) — each points at a strength or cardio exercise
  that does not exist in this catalogue.
- `import-match` Smith-machine test (`Bench Press (Smith Machine)` → 0748)
  and `keeps the plain machine alias working` (`Seated Fly (Machine)` → 0596)
  — no Smith-machine or machine exercise survives in the fork.
- `import-match` `exerciseCandidates` "exact name the catalogue spells twice"
  (`ez barbell spider curl` → ['0454','1628']) — 0 duplicate names among the
  1,009 retained exercises, so the exact-multiple branch is unreachable.
- `import-match` Hevy "follows Hevy's artwork for common lifts" (Lat Pulldown,
  Face Pull, Butterfly, Triceps Pushdown, Chest Dip (Weighted), Single Arm
  Curl) — all six are strength exercises with no retained equivalent.
- `import-match` weighted-twin test rewritten (not deleted) with two distinct
  retained titles (Downward Dog → 3469, Kettlebell Halo → 2939); no retained
  weighted-twin pair exists.

### libmisc batch
- `catalogue-fixes-146`: 0316 incline-fly and leg-press/hack-squat describes
  deleted — removed exercises.
- `i18n-ja`: common-lifts test deleted — the lifted names are removed.
- `pt-br-instructions`: reverse-wrist-curl test deleted — removed exercise.
- `muscles.test.js`: leg-press/hack-squat describe replaced by a test
  documenting that no such exercise survives in the fork.

## Adapted, not deleted

- `relative-strength` — fixed, not deleted: generic math usable for any
  loaded exercise, with retained stand-ins.
- `exercise-muscle` batches for retained exercises, `cardio-*` tests that
  could be expressed with custom exercises (`registerCustom`), and the
  media/animation tests (`Animations`, `anim-packs`, `anim-data-safety`,
  `print-pictures`, `android-asset-packs`, `pack-manifests`) were adapted to
  the fork's no-media mode (placeholders) instead of being removed — no
  Gym Visual media was integrated anywhere.

## App-code fixes made while fixing the tests

- `frontend/src/lib/hevy-id-map.js` — Hevy id/title maps pruned to the 4
  entries pointing at retained exercises (kettlebell halo 2939, downward dog
  3469, yoga 4867, dead hang 5055).
- `frontend/src/lib/exercise-substitutes.js` — substitute families rebuilt
  on retained exercises (`jefferson curl`, `squat mobility`).
- `frontend/src/lib/print-doc.js` — footer "Made with openGym · opengym.ch"
  → "Made with Mobilit-Free".
- `frontend/src/lib/demoSeed.js` — demo history remapped to the new starter
  plans (Mobility / Stretching / Yoga and Pilates); newest workout is now
  "Full-body mobility", 12 sets, volume 2625, last weigh-in 78.6.
- `frontend/src/lib/live-samples.js` — live-widget preview samples remapped
  to retained exercises of the same shape.
- `frontend/src/views/Tools.jsx` — big-three strength totals remapped to
  retained stand-ins (squat → 2993, bench → 1972, deadlift → 10857).
- `frontend/src/views/settings-pages.js` + `src/locales/pt-BR.js` — the two
  missing Christmas search entries added (pre-existing upstream bug: the
  Themes page rows were not in the search index).
- `frontend/src/lib/anim-packs.js` and `scripts/android/make-asset-packs.mjs`
  — stale probe exercise `0001` → retained `1168`.
- `frontend/src/seasonal/advent-doors.js` — every exercise behind a door
  remapped to a retained exercise with the same character.
- `web/Dockerfile` — stale CSP script hash from openGym updated to the
  rebranded `frontend/index.html` hash.
- `frontend/src/lib/library-link.js` (earlier triage) — `libraryLinkFromUrl`
  no longer crashes on the empty default index URL.

## Strength-function removal (2026-12-09/10, local, awaiting approval)

The guided session became exercise + execution timer + YouTube search, and
load/reps/plate/1RM/progression/Structural Balance/Coach surfaces were
removed from the user experience. Tests that asserted those removed
surfaces were handled as follows:

- Deleted: `views/Tools.test.jsx`, `views/StructuralBalance.test.jsx`,
  `views/Programmes.test.jsx`, and the Coach chat/intake test files
  (`CoachChat.*.test.jsx`, `CoachIntake.test.jsx`) — the screens/routes
  no longer exist.
- Marked `.skip` with an explanatory header in each file: tests asserting
  the cards/list/compact set-row session, load/reps steppers, plates,
  dumbbells, supersets, tempo, effort/RIR/RPE, warm-up ramps, progression
  policies, programmes/%1RM, deload, volume/PR/1RM stats and history,
  strength settings rows, live-widget weight/reps buttons, and the typed
  strength log. They are kept for reference; the timer-only session is
  covered by `views/FocusView.test.jsx`, auto-holds by
  `views/Workout.auto-holds.test.jsx`, YouTube search by
  `lib/routine-link.test.js`, and the removal itself by
  `lib/no-strength.test.js`.
- Updated instead of skipped where the surface remains in mobility form:
  settings search/pages, modules, recap (rounds, not volume/PRs), heatmap
  (time only), stats exercise chart (hold time), exercise config
  (rounds + seconds), history (timed sessions), share/start preview.
