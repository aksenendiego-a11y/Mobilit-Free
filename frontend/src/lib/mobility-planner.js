// Mobility plan builder: time-based plans, Gowod-style — pick the regions (or
// the WOD's movements), pick how many minutes you have, get a plan of holds
// that fills exactly that time. A plan is plain data ({ items: [{ id, region,
// sec, sets }] }); `planToRoutine` turns it into an ordinary app routine, so
// it saves in Plan and runs as a guided session like any other routine.
// No media, no strength exercises: every pick comes from the retained
// mobility/stretching/yoga/pilates catalogue.
import { uid } from './format.js'
import { CATALOGUE } from './exercises.js'
import { defaultConfig } from './history.js'
import { exercisesForRegion, regionById } from './mobility-regions.js'
import { resolveCrossMovements, regionsForMovements, bestExercisesForMovements } from './cross-mobility-map.js'
import { prioritizedRegionIds, regionWeightsFromAssessment } from './mobility-assessment.js'

// Durations the builder offers, minutes — Gowod offers 8/15/22; this fork
// offers round 5/10/15/20, which is what the user asked for (time-based).
export const MOBILITY_DURATIONS = [5, 10, 15, 20]
export const MOBILITY_PHASES = ['daily', 'pre', 'post']

// One hold per set, in seconds, by phase: pre-WOD stays short and dynamic
// (30 s), the daily flow and post-WOD hold longer (45 s), where the stretch
// is the work rather than the warm-up.
export const PHASE_HOLD_SEC = { daily: 45, pre: 30, post: 45 }

// Which catalogue categories a phase prefers, in order: pre-WOD moves
// (mobility first), post-WOD and the daily flow stretch and hold
// (stretching/yoga first). Pilates fills in wherever it fits.
const PHASE_CATEGORIES = {
  daily: ['stretching', 'yoga', 'mobility', 'pilates'],
  pre: ['mobility', 'stretching', 'yoga', 'pilates'],
  post: ['stretching', 'yoga', 'mobility', 'pilates'],
}

// A small deterministic PRNG (mulberry32): the same seed always shuffles the
// same way, so a plan is reproducible in tests and stable within a day.
function rng(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffled(list, seed) {
  const out = [...list]
  const rand = rng(seed)
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const clampMinutes = m => Math.min(30, Math.max(5, Math.round(m || 10)))

// How many exercises a plan holds, and how long each one runs: enough items
// that the flow varies, few enough that each hold is worth doing. The hold
// is a round 5 s number and the total is exact: 5 min → 5 × 60 s;
// 10 min → 10 × 60 s; 15 min → 12 × 75 s; 20 min → 12 × 100 s.
export function slotsFor(minutes) {
  const totalSec = clampMinutes(minutes) * 60
  const count = Math.min(12, Math.max(4, Math.round(totalSec / 60)))
  const sec = Math.round(totalSec / count / 5) * 5
  return { count, sec, totalSec: sec * count }
}

// Pick `count` exercises across `regions`, round-robin so every chosen region
// gets its share, each region's picks in seeded order and never repeated.
// `phase` orders each region's candidates by preferred category first.
// `preferred` ({ regionId: exerciseId }) puts a recommended exercise first
// in its region's pool — the Cross plan's best exercise for the WOD — so
// it is picked before any generic candidate for that region.
// With `weights` ({ regionId: shares }), the picks are allocated in
// proportion to the weights instead — the assessment's worst areas get more
// of the plan's time — each region still getting at least one pick when
// there are picks to spare, in seeded order and never repeated.
export function pickForRegions(regions, count, phase, seed, list = CATALOGUE, weights = null, preferred = null, exclude = null) {
  const order = PHASE_CATEGORIES[phase] || PHASE_CATEGORIES.daily
  const pools = regions.map(id => {
    const region = regionById(id)
    if (!region) return []
    const cands = exercisesForRegion(id, list).filter(e => !exclude?.has(e.id))
    const byCat = cat => shuffled(cands.filter(e => e.cat === cat), seed + id.length)
    const pool = order.flatMap(byCat)
    const pick = preferred?.[id]
    if (pick) {
      const at = pool.findIndex(e => e.id === pick)
      if (at > 0) { const [first] = pool.splice(at, 1); pool.unshift(first) }
    }
    return pool
  })
  const taken = new Set()
  const picks = []
  if (weights) {
    // Largest-remainder allocation: each region's share of `count`, rounded
    // down, with the leftover picks going to the largest remainders (ties
    // keep region order), so the split is exact and deterministic.
    const raw = regions.map(id => (weights[id] || 1))
    const total = raw.reduce((n, w) => n + w, 0) || regions.length
    const quota = raw.map(w => (w / total) * count)
    const alloc = quota.map(q => Math.floor(q))
    let left = count - alloc.reduce((n, a) => n + a, 0)
    const remainders = quota.map((q, i) => ({ i, frac: q - Math.floor(q) }))
      .sort((a, b) => b.frac - a.frac || a.i - b.i)
    for (const { i } of remainders) {
      if (left <= 0) break
      alloc[i]++
      left--
    }
    regions.forEach((regionId, r) => {
      for (let k = 0; k < alloc[r]; k++) {
        const next = pools[r].find(e => !taken.has(e.id))
        if (!next) break
        taken.add(next.id)
        picks.push({ id: next.id, region: regionId })
      }
    })
    return picks
  }
  let i = 0
  while (picks.length < count) {
    let progressed = false
    for (let r = 0; r < pools.length && picks.length < count; r++) {
      const pool = pools[(i + r) % pools.length]
      const next = pool.find(e => !taken.has(e.id))
      if (!next) continue
      taken.add(next.id)
      picks.push({ id: next.id, region: regions[(i + r) % regions.length] })
      progressed = true
    }
    if (!progressed) break
    i++
  }
  return picks
}

// Build a daily mobility plan from regions. `seed` defaults to the day of
// the year, so today's plan is stable all day and different tomorrow.
// With an `assessment` (a saved mobility profile), the chosen regions are
// ordered worst-first and the plan's time is weighted toward the lowest
// scores, so the day's minutes go where the assessment says the user is
// limited; without one, every region gets an equal share.
// Returns null when no region is chosen or no exercise matches.
export function buildMobilityPlan({ regions, minutes = 10, phase = 'daily', seed, list = CATALOGUE, assessment = null, preferred = null } = {}) {
  const ids = (regions || []).filter(id => regionById(id))
  if (!ids.length) return null
  const totalMin = clampMinutes(minutes)
  const { count, sec, totalSec } = slotsFor(totalMin)
  const s = seed ?? Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000)
  const ordered = assessment ? prioritizedRegionIds(assessment, ids) : ids
  const weights = assessment ? regionWeightsFromAssessment(assessment) : null
  const picks = pickForRegions(ordered, count, phase, s, list, weights, preferred)
  if (!picks.length) return null
  return {
    kind: 'daily', regions: ids, minutes: totalMin, phase,
    totalSec, items: picks.map(p => ({ ...p, sec, sets: 1 })),
    ...(assessment ? { assessmentId: assessment.id } : {}),
  }
}

// Build a mobility plan for today's Cross workout. `movements` are picked
// ids and/or typed lines; unresolvable lines come back in `unresolved`
// instead of being silently dropped. `phase` is 'pre' (before the WOD) or
// 'post' (after it). Returns null when no movement resolves.
export function buildCrossPlan({ movements, minutes = 10, phase = 'pre', seed, list = CATALOGUE } = {}) {
  const { resolved, unresolved } = resolveCrossMovements(movements)
  if (!resolved.length) return { plan: null, resolved, unresolved }
  const regions = regionsForMovements(resolved)
  const preferred = bestExercisesForMovements(resolved)
  const plan = buildMobilityPlan({ regions, minutes, phase, seed, list, preferred })
  return { plan: plan ? { ...plan, kind: 'cross', movements: resolved.map(m => m.id) } : null, resolved, unresolved }
}

// A plan as an ordinary routine, ready to save in Plan and run as a guided
// session: one timed hold per exercise, the plan's seconds per hold.
export function planToRoutine(plan, name) {
  if (!plan || !plan.items?.length) return null
  return {
    id: uid(),
    name: name || defaultPlanName(plan),
    emoji: '🧘',
    ex: plan.items.map(item => ({ ...defaultConfig(item.id, 'time'), id: item.id, sets: 1, sec: item.sec, weight: 0 })),
  }
}

export function defaultPlanName(plan) {
  if (!plan) return ''
  return plan.kind === 'cross' ? 'Mobilidade para o Cross de hoje' : 'Mobilidade diária'
}
