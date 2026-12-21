// Dashboard maths for the mobility-first Home: how much mobility, stretching,
// yoga and Pilates time the profile has actually logged, and which assessed
// area most needs attention. Pure functions over the stored workouts so the
// numbers can be tested without rendering the screen.
import { EXIDX } from './exercises.js'
import { workoutDay, workoutDuration } from './history.js'
import { ASSESSMENT_AREAS, ASSESSMENT_TESTS, assessmentGroupLabel } from './mobility-assessment.js'

export const MOBILITY_CATEGORIES = new Set(['mobility', 'stretching', 'yoga', 'pilates'])

const entryCategory = (entry, exidx) => exidx?.[entry?.id]?.cat || entry?.cat || null

// Timed holds logged on one entry, in seconds. Only finished sets count:
// an untouched plan row is not mobility time yet.
function timedSeconds(entry) {
  let total = 0
  for (const set of entry?.sets || []) {
    if (!set?.done) continue
    if (Number.isFinite(set.sec)) total += Math.max(0, set.sec)
    else if (Number.isFinite(set.min)) total += Math.max(0, set.min) * 60
    // A per-side hold is logged once per side; count both sides when present.
    for (const side of [set.sides?.L, set.sides?.R]) {
      if (!side?.done) continue
      if (Number.isFinite(side.sec)) total += Math.max(0, side.sec)
      else if (Number.isFinite(side.min)) total += Math.max(0, side.min) * 60
    }
  }
  return total
}

// Mobility seconds in one finished session. A session that is mostly
// mobility-category work counts by its real elapsed time (the guided flow
// includes transitions and breathing room); a mixed session only counts the
// timed holds of its mobility entries, so strength work never inflates it.
export function workoutMobilitySeconds(workout, exidx = EXIDX) {
  const entries = Array.isArray(workout?.entries) ? workout.entries : []
  if (!entries.length) return 0
  const mobility = entries.filter(e => MOBILITY_CATEGORIES.has(entryCategory(e, exidx)))
  if (!mobility.length) return 0
  const elapsed = Math.round(workoutDuration(workout) / 1000)
  if (elapsed > 0 && mobility.length * 2 >= entries.length) return elapsed
  return mobility.reduce((n, e) => n + timedSeconds(e), 0)
}

// Total / this-week / today mobility time plus the session count behind it.
// `weekStartIso` and `todayIso` are local calendar days (YYYY-MM-DD); a
// workout without a readable day still counts toward the total.
export function mobilityTimeSummary(workouts, { todayIso = null, weekStartIso = null, exidx = EXIDX } = {}) {
  const out = { totalSeconds: 0, weekSeconds: 0, todaySeconds: 0, sessions: 0 }
  for (const workout of Array.isArray(workouts) ? workouts : []) {
    const seconds = workoutMobilitySeconds(workout, exidx)
    if (!seconds) continue
    out.totalSeconds += seconds
    out.sessions += 1
    const day = workoutDay(workout)
    if (day && todayIso && day === todayIso) out.todaySeconds += seconds
    if (day && weekStartIso && day >= weekStartIso && (!todayIso || day <= todayIso)) out.weekSeconds += seconds
  }
  return out
}

// The lowest-scored assessed area (ties keep assessment order), or null when
// there is no assessment to focus from.
export function weakestAssessmentArea(assessment) {
  if (!assessment?.scores) return null
  // 10-test records: weakest region is the focus.
  if (assessment.regionScores && assessment.weakest) {
    const score = assessment.regionScores[assessment.weakest]
    if (typeof score === 'number') return { area: { id: assessment.weakest, pt: assessmentGroupLabel(assessment.weakest, 'pt'), name: assessmentGroupLabel(assessment.weakest, 'en') }, score }
  }
  let weakest = null
  for (const area of [...ASSESSMENT_TESTS, ...ASSESSMENT_AREAS]) {
    const score = assessment.scores[area.id]
    if (typeof score !== 'number') continue
    if (!weakest || score < weakest.score) weakest = { area, score }
  }
  return weakest
}

// "45 min", "1 h 20 min", "0 min" — the dashboard's compact duration.
export function formatMobilityMinutes(seconds) {
  const minutes = Math.round(Math.max(0, seconds || 0) / 60)
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `${h} h ${m} min` : `${h} h`
}
