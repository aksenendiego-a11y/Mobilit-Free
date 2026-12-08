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
  ['upper-mob', 'Upper mobility', 'figureMobility', [['0256', 2, 10], ['1428', 2, 10], ['2329', 2, 10], ['10937', 2, 10], ['4553', 2, 8]]],
  ['lower-mob', 'Lower mobility', 'figureMobility', [['1368', 2, 10], ['10551', 2, 8], ['1604', 2, 8], ['1422', 2, 10], ['1563', 2, 10]]],
  ['full-mob', 'Full-body mobility', 'figureMobility', [['0256', 2, 10], ['1368', 2, 10], ['2329', 2, 10], ['10551', 2, 8], ['4553', 2, 8], ['1604', 2, 8]]]
]

const STRETCHING = [
  ['stretch-upper', 'Upper stretch', 'figureStretch', [['0462', 2, 30, 'time'], ['0817', 2, 30, 'time'], ['1271', 2, 30, 'time'], ['1980', 2, 30, 'time'], ['1404', 2, 30, 'time']]],
  ['stretch-lower', 'Lower stretch', 'figureStretch', [['1511', 2, 30, 'time'], ['1059', 2, 30, 'time'], ['1053', 2, 30, 'time'], ['0692', 2, 30, 'time'], ['1056', 2, 30, 'time']]],
  ['stretch-full', 'Full-body stretch', 'figureStretch', [['0945', 2, 30, 'time'], ['0959', 2, 30, 'time'], ['1404', 2, 30, 'time'], ['1511', 2, 30, 'time'], ['0713', 2, 30, 'time']]]
]

const YOGA_PILATES = [
  ['yoga-flow', 'Yoga flow', 'figureYoga', [['0942', 2, 10], ['4580', 2, 10], ['0949', 2, 30, 'time'], ['0961', 2, 30, 'time'], ['1943', 2, 10], ['4511', 2, 30, 'time']]],
  ['pilates-core', 'Pilates core', 'figurePilates', [['2846', 2, 10], ['2843', 2, 10], ['2863', 2, 10], ['2861', 2, 10], ['2870', 2, 10], ['2873', 2, 10]]],
  ['yoga-restore', 'Yoga restore', 'figureYoga', [['1494', 2, 10], ['0951', 2, 10], ['1491', 2, 30, 'time'], ['1362', 2, 30, 'time'], ['1482', 2, 10], ['0956', 2, 30, 'time']]]
]

// [weekday, routineKey] — weekday is a DAYN index, so 1 is Monday.
export const STARTER_PLANS = {
  mobility: { routines: MOBILITY, schedule: [[1, 'upper-mob'], [3, 'lower-mob'], [5, 'full-mob']] },
  stretching: { routines: STRETCHING, schedule: [[2, 'stretch-upper'], [4, 'stretch-lower'], [6, 'stretch-full']] },
  'yoga-pilates': { routines: YOGA_PILATES, schedule: [[1, 'yoga-flow'], [3, 'pilates-core'], [5, 'yoga-restore']] }
}
// No "away from the gym" group in this fork: every plan is equipment-free already.
export const AWAY_PLANS = []
