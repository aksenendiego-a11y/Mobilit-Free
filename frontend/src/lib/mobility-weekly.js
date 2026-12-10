// Weekly mobility planning: the daily builder (lib/mobility-planner.js)
// spread over a whole week. The user picks which weekdays they will move
// on and how many minutes each session gets; the eleven regions are
// distributed over those days, weighted by the mobility assessment (the
// weakest areas get more appearances and more time, lib/mobility-
// assessment.js), exercises do not repeat inside the generated week, and
// exercises done in recent sessions are avoided while the catalogue
// allows it. Days not picked are rest days. The result is plain data,
// stored whole in the profile (S.mobilityWeeklyPlan), so it survives
// closing the app; regenerating replaces it explicitly. Each training
// day is shaped like a daily plan ({ items: [{ id, region, sec, sets }] }),
// so planToRoutine turns it into an ordinary routine and it runs as the
// same guided session (exercise + timer + YouTube). No medical promises:
// this is a simple, explainable distribution, not periodization.
import { uid, isoOf, todayISO } from './format.js'
import { CATALOGUE } from './exercises.js'
import { workoutDay } from './history.js'
import { REGION_IDS } from './mobility-regions.js'
import { regionWeightsFromAssessment } from './mobility-assessment.js'
import { pickForRegions, slotsFor } from './mobility-planner.js'

// Weekdays as getDay() indexes, Monday first — the order the week is
// shown in (seg–dom), whatever the profile's weekStart setting is.
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]
export const DEFAULT_WEEKDAYS = [1, 3, 5]

// How far back finished sessions make an exercise "recently done" and
// therefore avoided in a newly generated week.
export const RECENT_DAYS = 7

const DAY_MS = 86400000

function dateOfIso(iso) {
  const d = new Date(String(iso || '') + 'T12:00:00')
  return Number.isNaN(d.getTime()) ? null : d
}

export function addDaysIso(iso, days) {
  const d = dateOfIso(iso)
  if (!d) return null
  d.setDate(d.getDate() + days)
  return isoOf(d)
}

// The Monday of the week `iso` (default today) falls in.
export function mondayOfWeek(iso = todayISO()) {
  const d = dateOfIso(iso) || new Date()
  const sinceMonday = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - sinceMonday)
  return isoOf(d)
}

// Exercise ids from finished sessions in the RECENT_DAYS before
// `beforeIso` (the week's Monday): a session counts when it has a day
// and at least one entry; entries with sets only count when a set was
// actually done, so an untouched plan row does not block an exercise.
export function recentExerciseIds(workouts, { beforeIso = todayISO(), days = RECENT_DAYS } = {}) {
  const from = addDaysIso(beforeIso, -days)
  const ids = new Set()
  for (const workout of Array.isArray(workouts) ? workouts : []) {
    const day = workoutDay(workout)
    if (!day || day >= beforeIso || (from && day < from)) continue
    for (const entry of Array.isArray(workout?.entries) ? workout.entries : []) {
      if (!entry?.id) continue
      const sets = Array.isArray(entry.sets) ? entry.sets : []
      if (sets.length && !sets.some(s => s?.done || s?.sides?.L?.done || s?.sides?.R?.done)) continue
      ids.add(entry.id)
    }
  }
  return ids
}

// How many of the week's exercise slots each region gets: proportional
// to its assessment weight (weakest = 3 shares, good = 1), every region
// at least once when there are slots for all eleven, exact total via
// largest-remainder rounding. With fewer slots than regions, only the
// weakest regions make the week.
export function regionSlotCounts(totalSlots, weights) {
  const counts = Object.fromEntries(REGION_IDS.map(id => [id, 0]))
  if (totalSlots <= 0) return counts
  const ranked = [...REGION_IDS].sort((a, b) =>
    (weights?.[b] || 1) - (weights?.[a] || 1) || REGION_IDS.indexOf(a) - REGION_IDS.indexOf(b))
  if (totalSlots < REGION_IDS.length) {
    for (const id of ranked.slice(0, totalSlots)) counts[id] = 1
    return counts
  }
  for (const id of REGION_IDS) counts[id] = 1
  let left = totalSlots - REGION_IDS.length
  if (!left) return counts
  const totalWeight = REGION_IDS.reduce((n, id) => n + (weights?.[id] || 1), 0)
  const quota = REGION_IDS.map(id => ((weights?.[id] || 1) / totalWeight) * left)
  const extra = quota.map(q => Math.floor(q))
  left -= extra.reduce((n, v) => n + v, 0)
  const remainders = quota.map((q, i) => ({ i, frac: q - Math.floor(q) }))
    .sort((a, b) => b.frac - a.frac || (weights?.[REGION_IDS[b.i]] || 1) - (weights?.[REGION_IDS[a.i]] || 1) || a.i - b.i)
  for (const { i } of remainders) {
    if (left <= 0) break
    extra[i]++
    left--
  }
  REGION_IDS.forEach((id, i) => { counts[id] += extra[i] })
  return counts
}

// Spread each region's slots over the training days: one occurrence at a
// time, always to the day that (a) does not have that region yet when
// possible, (b) has the fewest slots so far, and (c) is furthest from
// the region's previous day — so a weak area returns through the week
// instead of piling into one session, and no day is all one region
// unless the week has a single training day.
function distributeRegions(counts, trainingDays) {
  const perDay = trainingDays.map(() => ({}))
  const dayTotals = trainingDays.map(() => 0)
  const occurrences = []
  for (const id of REGION_IDS) for (let k = 0; k < (counts[id] || 0); k++) occurrences.push(id)
  // Weakest/most frequent regions first, so they claim spaced days first.
  occurrences.sort((a, b) => (counts[b] - counts[a]) || REGION_IDS.indexOf(a) - REGION_IDS.indexOf(b))
  const lastDayOf = {}
  for (const id of occurrences) {
    let best = 0
    let bestScore = null
    trainingDays.forEach((_, d) => {
      const has = perDay[d][id] || 0
      const gap = lastDayOf[id] == null ? 99 : Math.abs(d - lastDayOf[id])
      // Lower is better: avoid same-region repeats in a day, balance the
      // day sizes, then prefer distance from the previous appearance.
      const score = [has, dayTotals[d], -gap, d]
      if (!bestScore || score.some((v, i) => v !== bestScore[i] && score.slice(0, i).every((u, j) => u === bestScore[j]) && v < bestScore[i])) {
        best = d
        bestScore = score
      }
    })
    perDay[best][id] = (perDay[best][id] || 0) + 1
    dayTotals[best]++
    lastDayOf[id] = best
  }
  return perDay
}

// Build the week. `weekdays` are getDay() indexes; `minutes` is per
// session; `assessment` (latest saved profile or null) weights the
// regions; `workouts` (saved sessions) feed the recent-exercise
// avoidance; `seed` makes a generation reproducible and lets
// "regenerate" produce a different week. Returns null with no training
// day picked.
export function buildWeeklyPlan({
  weekdays = DEFAULT_WEEKDAYS,
  minutes = 10,
  assessment = null,
  workouts = [],
  weekStartIso = null,
  seed = null,
  list = CATALOGUE,
} = {}) {
  const training = WEEK_ORDER.filter(d => (weekdays || []).includes(d))
  if (!training.length) return null
  const monday = mondayOfWeek(weekStartIso || todayISO())
  const { count, sec, totalSec } = slotsFor(minutes)
  const weights = regionWeightsFromAssessment(assessment)
  const counts = regionSlotCounts(count * training.length, weights)
  const perDay = distributeRegions(counts, training)
  const baseSeed = seed ?? Math.floor(dateOfIso(monday).getTime() / DAY_MS)
  const recent = recentExerciseIds(workouts, { beforeIso: monday })
  const used = new Set()

  const trainingPlans = new Map()
  training.forEach((weekday, d) => {
    const wanted = perDay[d]
    const regions = Object.keys(wanted).sort((a, b) =>
      (weights[b] || 1) - (weights[a] || 1) || REGION_IDS.indexOf(a) - REGION_IDS.indexOf(b))
    // Avoid, in order: exercises already used this week and recently
    // done; then only this week's; then anything — so a repeat happens
    // only when a region's catalogue is genuinely exhausted.
    let picks = []
    for (const exclude of [new Set([...used, ...recent]), new Set(used), new Set()]) {
      picks = pickForRegions(regions, count, 'daily', baseSeed + d * 131, list, wanted, null, exclude)
      if (picks.length >= count) break
      // Top up a short day from the same regions without the exclusion
      // that starved it, keeping what was already picked.
      if (picks.length) {
        const have = new Set(picks.map(p => p.id))
        const more = pickForRegions(regions, count - picks.length, 'daily', baseSeed + d * 131 + 7, list, wanted, null, have)
        picks = [...picks, ...more.filter(p => !have.has(p.id))]
        if (picks.length >= count) break
      }
    }
    picks = picks.slice(0, count)
    for (const p of picks) used.add(p.id)
    trainingPlans.set(weekday, {
      weekday,
      dateIso: addDaysIso(monday, WEEK_ORDER.indexOf(weekday)),
      rest: false,
      regions,
      minutes: Math.round(totalSec / 60),
      totalSec,
      items: picks.map(p => ({ ...p, sec, sets: 1 })),
    })
  })

  return {
    id: uid(),
    kind: 'weekly',
    createdAt: Date.now(),
    weekStartIso: monday,
    weekdays: training,
    minutes: Math.round(totalSec / 60),
    ...(assessment ? { assessmentId: assessment.id } : {}),
    days: WEEK_ORDER.map(weekday => trainingPlans.get(weekday) || {
      weekday,
      dateIso: addDaysIso(monday, WEEK_ORDER.indexOf(weekday)),
      rest: true,
      regions: [],
      minutes: 0,
      totalSec: 0,
      items: [],
    }),
  }
}

// A stored weekly plan is only shown when it still has the shape this
// builder writes — an older or half-synced copy falls back to "no plan"
// instead of crashing the screen.
export function isWeeklyPlan(plan) {
  return !!plan && plan.kind === 'weekly' && typeof plan.weekStartIso === 'string' &&
    Array.isArray(plan.days) && plan.days.length === 7 &&
    plan.days.every(d => d && typeof d.dateIso === 'string' && Array.isArray(d.items))
}

// Where one day of the week stands: rest, done (a finished session that
// day covered at least half of the planned exercises), today, pending
// (still ahead) or missed (past, not done). Inference only — the plan
// itself is never rewritten by doing a session.
export function weeklyDayStatus(day, workouts = [], today = todayISO()) {
  if (!day || day.rest || !day.items?.length) return 'rest'
  const planned = new Set(day.items.map(i => i.id))
  for (const workout of Array.isArray(workouts) ? workouts : []) {
    if (workoutDay(workout) !== day.dateIso) continue
    const done = new Set()
    for (const entry of Array.isArray(workout?.entries) ? workout.entries : []) {
      if (!planned.has(entry?.id)) continue
      const sets = Array.isArray(entry.sets) ? entry.sets : []
      if (!sets.length || sets.some(s => s?.done || s?.sides?.L?.done || s?.sides?.R?.done)) done.add(entry.id)
    }
    if (done.size * 2 >= planned.size) return 'done'
  }
  if (day.dateIso === today) return 'today'
  return day.dateIso > today ? 'pending' : 'missed'
}
