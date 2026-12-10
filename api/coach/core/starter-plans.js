/* The starter plans as data, shared by the app's plan chooser (frontend/src/lib/starter.js) and
 * the Coach's routines library (core/routine-library.js), so both offer exactly the same plans.
 *
 * Mobilit-Free fork of openGym: only mobility, stretching, yoga and Pilates. The original
 * strength plans (Push/Pull/Legs, Upper/Lower, Full Body, 5x5, dumbbells, bands, hotel) were
 * removed because their exercises are not in this catalogue. Every id below was verified
 * against catalogue/exercises/ after filtering.
 *
 * A routine is [key, name, glyph, [[exerciseId, sets, reps], …]]; a timed exercise (a hold)
 * is [exerciseId, sets, seconds, 'time']. Names stay canonical English: they become ordinary
 * user routines, which are not translated. */
const MOBILITY = [
  ['upper-mob', 'Upper mobility', 'figureMobility', [['20204', 2, 30, 'time'], ['20009', 2, 30, 'time'], ['20040', 2, 30, 'time'], ['20268', 2, 30, 'time'], ['20013', 2, 30, 'time']]],
  ['lower-mob', 'Lower mobility', 'figureMobility', [['20174', 2, 30, 'time'], ['20008', 2, 30, 'time'], ['20044', 2, 30, 'time'], ['20089', 2, 30, 'time'], ['20129', 2, 30, 'time']]],
  ['full-mob', 'Full-body mobility', 'figureMobility', [['20204', 2, 30, 'time'], ['20174', 2, 30, 'time'], ['20268', 2, 30, 'time'], ['20008', 2, 30, 'time'], ['20013', 2, 30, 'time'], ['20044', 2, 30, 'time']]]
]

const STRETCHING = [
  ['stretch-upper', 'Upper stretch', 'figureStretch', [['20012', 2, 30, 'time'], ['20013', 2, 30, 'time'], ['20283', 2, 30, 'time'], ['20164', 2, 30, 'time'], ['20268', 2, 30, 'time']]],
  ['stretch-lower', 'Lower stretch', 'figureStretch', [['20129', 2, 30, 'time'], ['20174', 2, 30, 'time'], ['20191', 2, 30, 'time'], ['20089', 2, 30, 'time'], ['20010', 2, 30, 'time']]],
  ['stretch-full', 'Full-body stretch', 'figureStretch', [['20007', 2, 30, 'time'], ['20090', 2, 30, 'time'], ['20013', 2, 30, 'time'], ['20129', 2, 30, 'time'], ['20164', 2, 30, 'time']]]
]

const YOGA_PILATES = [
  ['yoga-flow', 'Yoga flow', 'figureYoga', [['20007', 2, 30, 'time'], ['20090', 2, 30, 'time'], ['20008', 2, 30, 'time'], ['20174', 2, 30, 'time'], ['20010', 2, 30, 'time'], ['20268', 2, 30, 'time']]],
  ['pilates-core', 'Pilates core', 'figurePilates', [['20005', 2, 30, 'time'], ['20119', 2, 30, 'time'], ['20090', 2, 30, 'time'], ['20007', 2, 30, 'time'], ['20001', 2, 30, 'time'], ['20006', 2, 30, 'time']]],
  ['yoga-restore', 'Yoga restore', 'figureYoga', [['20174', 2, 30, 'time'], ['20006', 2, 30, 'time'], ['20010', 2, 30, 'time'], ['20090', 2, 30, 'time'], ['20164', 2, 30, 'time'], ['20089', 2, 30, 'time']]]
]

// [weekday, routineKey] — weekday is a DAYN index, so 1 is Monday.
export const STARTER_PLANS = {
  mobility: { routines: MOBILITY, schedule: [[1, 'upper-mob'], [3, 'lower-mob'], [5, 'full-mob']] },
  stretching: { routines: STRETCHING, schedule: [[2, 'stretch-upper'], [4, 'stretch-lower'], [6, 'stretch-full']] },
  'yoga-pilates': { routines: YOGA_PILATES, schedule: [[1, 'yoga-flow'], [3, 'pilates-core'], [5, 'yoga-restore']] }
}
// No "away from the gym" group in this fork: every plan is equipment-free already.
export const AWAY_PLANS = []
