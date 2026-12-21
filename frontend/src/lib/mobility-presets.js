// Ready-made mobility plans ("Planos prontos"): ankle, hip and shoulder
// sequences curated from the 291-exercise catalogue, graded by difficulty
// so a person with low mobility never gets an exercise that is too hard
// for them. Every exercise here carries a level — 1 (supported, small
// range), 2 (active control, medium range) or 3 (full range, band/load,
// demanding positions) — graded on the range it demands, whether it is
// assisted, whether it uses a band or load, and how complex the position
// is. The catalogue itself has no difficulty field; the grading lives
// here, with the plans that use it.
//
// The plan's level comes from that region's score in the latest mobility
// assessment, on the bands the app already uses (scoreBand): under 40
// (Limited) only level 1, 40–69 (Developing) levels 1–2, 70 and up
// (Good) up to level 3. No assessment means level 1 — the app never
// presumes good mobility. A manual lighter/heavier override adjusts one
// day without touching the assessment.
import { slotsFor } from './mobility-planner.js'

// Hip level 3 includes half lotus on wall (20124) as the lotus goal
// Diego chose on 2026-12-19: the 90/90 stays the hip-rotation test in
// the complete assessment, and lotus is the level-3 milestone a person
// unlocks by improving — never a test a limited person must force.
// `areas` are the assessment areas whose scores set the plan's level
// (shoulder averages shoulder + overhead, as the daily planner does).
// `exercises` is the curated progression: [catalogue id, level], easiest
// first within each level. Exercise names stay in English, as everywhere
// in this fork; plan names and focus lines are pt-BR first.
export const PRESET_PLANS = [
  {
    id: 'tornozelo', region: 'tornozelo', areas: ['knee-to-wall', 'tornozelo'],
    name: 'Ankle mobility', pt: 'Mobilidade de tornozelo',
    focus: 'Dorsiflexion, calves and feet — the base of the squat and of running.',
    focusPt: 'Dorsiflexão, panturrilha e pé — base do agachamento e da corrida.',
    exercises: [
      ['20025', 1], ['20047', 1], ['20044', 1], ['20089', 1], ['20287', 1],
      ['20079', 1], ['20209', 1], ['20281', 1], ['20088', 1], ['20027', 1],
      ['20282', 1], ['20284', 1],
      ['20043', 2], ['20087', 2], ['20288', 2], ['20052', 2], ['20131', 2], ['20032', 2], ['20113', 2],
      ['20029', 3], ['20084', 3], ['20144', 3], ['20195', 3], ['20051', 3], ['20223', 3],
    ],
  },
  {
    id: 'quadril', region: 'quadril', areas: ['quadril', 'lotus', 'straddle-split'],
    name: 'Hip mobility', pt: 'Mobilidade de quadril',
    focus: 'Rotation, hip flexors and adductors — the base of the squat and of lifting.',
    focusPt: 'Rotação, flexores e adutores — base do agachamento e do LPO.',
    exercises: [
      ['20086', 1], ['20006', 1], ['20263', 1], ['20132', 1], ['20232', 1],
      ['20136', 1], ['20134', 1], ['20135', 1], ['20145', 1], ['20035', 1], ['20034', 1], ['20137', 1],
      ['20001', 2], ['20002', 2], ['20003', 2], ['20010', 2], ['20014', 2], ['20203', 2], ['20271', 2],
      ['20252', 3], ['20174', 3], ['20124', 3], ['20094', 3], ['20194', 3], ['20062', 3], ['20058', 3], ['20133', 3], ['20117', 3],
    ],
  },
  {
    id: 'ombro', region: 'ombro', areas: ['ombro', 'overhead', 'freeze', 'compass'],
    name: 'Shoulder mobility', pt: 'Mobilidade de ombro',
    focus: 'Overhead range, rotation and shoulder blades — press, snatch and gymnastics.',
    focusPt: 'Overhead, rotação e escápula — press, snatch e ginástica.',
    exercises: [
      ['20040', 1], ['20278', 1], ['20207', 1], ['20100', 1], ['20212', 1],
      ['20095', 1], ['20046', 1], ['20013', 1], ['20283', 1], ['20289', 1], ['20153', 1], ['20160', 1],
      ['20268', 2], ['20016', 2], ['20184', 2], ['20026', 2], ['20215', 2], ['20107', 2], ['20140', 2],
      ['20049', 3], ['20050', 3], ['20115', 3], ['20081', 3], ['20188', 3], ['20211', 3], ['20182', 3], ['20166', 3],
    ],
  },
]

export function presetById(id) {
  return PRESET_PLANS.find(p => p.id === id) || null
}

export function presetLabel(preset, lang) {
  if (!preset) return ''
  return String(lang || '').startsWith('pt') ? preset.pt : preset.name
}

export function presetFocus(preset, lang) {
  if (!preset) return ''
  return String(lang || '').startsWith('pt') ? preset.focusPt : preset.focus
}

// The region's score in an assessment: the mean of its areas' scores, or
// null when the assessment says nothing about this region (no assessment
// at all, or that area was skipped — missing data is not a zero).
export function presetScore(preset, assessment) {
  if (!preset || !assessment?.scores) return null
  const values = preset.areas
    .map(area => assessment.scores[area])
    .filter(v => typeof v === 'number' && Number.isFinite(v))
  if (!values.length) return null
  return Math.round(values.reduce((n, v) => n + v, 0) / values.length)
}

// Score → highest exercise level the plan may use, on the app's existing
// bands (under 40 Limited, 40–69 Developing, 70+ Good). No score is
// level 1: never presume good mobility.
export function levelForScore(score) {
  if (typeof score !== 'number' || !Number.isFinite(score)) return 1
  if (score < 40) return 1
  if (score < 70) return 2
  return 3
}

export const LEVEL_LABELS = {
  1: { name: 'Level 1 · supported, small range', pt: 'Nível 1 · com apoio, amplitude pequena' },
  2: { name: 'Level 2 · active control, medium range', pt: 'Nível 2 · controle ativo, amplitude média' },
  3: { name: 'Level 3 · full range, demanding positions', pt: 'Nível 3 · amplitude total, posições exigentes' },
}

export function levelLabel(level, lang) {
  const label = LEVEL_LABELS[level]
  if (!label) return ''
  return String(lang || '').startsWith('pt') ? label.pt : label.name
}

// How a plan of `count` exercises splits across levels: a level-2 plan
// still warms up on level 1, a level-3 plan climbs 1 → 2 → 3. Largest
// remainder, so the split always sums to exactly `count`.
const LEVEL_SHARES = { 1: [1, 0, 0], 2: [0.4, 0.6, 0], 3: [0.25, 0.35, 0.4] }

function allocate(count, level) {
  const shares = LEVEL_SHARES[level] || LEVEL_SHARES[1]
  const quota = shares.map(s => s * count)
  const alloc = quota.map(q => Math.floor(q))
  let left = count - alloc.reduce((n, a) => n + a, 0)
  const remainders = quota.map((q, i) => ({ i, frac: q - Math.floor(q) }))
    .sort((a, b) => b.frac - a.frac || b.i - a.i)
  for (const { i } of remainders) {
    if (left <= 0) break
    alloc[i]++
    left--
  }
  return alloc
}

// Build a ready-made plan: the curated sequence filtered to the level the
// person's assessment allows (or a manual override for one day), sized
// to the chosen minutes with the same slots as the daily builder.
// Returns the same plan shape as buildMobilityPlan, so it previews,
// saves as a routine and runs as a guided session unchanged.
export function buildPresetPlan({ presetId, minutes = 10, assessment = null, levelOverride = null } = {}) {
  const preset = presetById(presetId)
  if (!preset) return null
  const score = presetScore(preset, assessment)
  const assessedLevel = levelForScore(score)
  const level = [1, 2, 3].includes(levelOverride) ? levelOverride : assessedLevel
  const { count, sec, totalSec } = slotsFor(minutes)
  const alloc = allocate(count, level)
  const items = []
  for (let lvl = 1; lvl <= 3; lvl++) {
    const pool = preset.exercises.filter(([, l]) => l === lvl)
    // Every pool holds at least the largest allocation; the cycle is a
    // safety net so a future grading edit can never shorten the plan.
    for (let k = 0; k < alloc[lvl - 1]; k++) {
      const [id] = pool[k % pool.length]
      items.push({ id, region: preset.region, level: lvl, sec, sets: 1 })
    }
  }
  return {
    kind: 'preset', presetId: preset.id, regions: [preset.region],
    minutes: Math.round(totalSec / 60), phase: 'daily', totalSec, items,
    level, assessedLevel, score,
    ...(assessment ? { assessmentId: assessment.id } : {}),
  }
}

// ------------------------------------------------------- athlete plan --
// The athlete's own plan ("Plano do atleta"): the whole body, built from
// the assessment. Each assessed area is read as priority (under 40),
// needs work (40–69) or good — keep it up (70 and up). Exercise slots
// are shared out by the same weight the daily planner uses
// (3 − score/50, so a limited area gets up to three times a good area's
// share), good areas keep a maintenance dose, and every exercise still
// respects that area's level. Shoulder reads shoulder + overhead
// together, as in the shoulder preset; posterior chain and thoracic
// have their own graded pools below.
const ATHLETE_POOLS = {
  cadeia: [
    ['20090', 1], ['20011', 1], ['20265', 1], ['20149', 1], ['20129', 1], ['20028', 1], ['20118', 1],
    ['20103', 2], ['20130', 2], ['20231', 2], ['20120', 2], ['20057', 2], ['20255', 2], ['20007', 2],
    ['20106', 3], ['20127', 3], ['20200', 3], ['20121', 3], ['20053', 3], ['20222', 3], ['20269', 3], ['20276', 3],
  ],
  toracica: [
    ['20096', 1], ['20240', 1], ['20041', 1], ['20018', 1], ['20045', 1], ['20268', 1],
    ['20125', 2], ['20266', 2], ['20091', 2], ['20185', 2], ['20037', 2], ['20074', 2], ['20083', 2],
    ['20078', 3], ['20177', 3], ['20156', 3], ['20155', 3], ['20126', 3], ['20218', 3], ['20275', 3], ['20176', 3],
  ],
}

export const ATHLETE_AREAS = [
  { id: 'tornozelo', region: 'tornozelo', areas: ['knee-to-wall', 'tornozelo'], name: 'Ankles', pt: 'Tornozelo', pool: () => presetById('tornozelo').exercises },
  { id: 'quadril', region: 'quadril', areas: ['quadril', 'lotus', 'straddle-split'], name: 'Hips', pt: 'Quadril', pool: () => presetById('quadril').exercises },
  { id: 'cadeia', region: 'lombar', areas: ['standing-forward-bend', 'cadeia'], name: 'Posterior chain', pt: 'Cadeia posterior', pool: () => ATHLETE_POOLS.cadeia },
  { id: 'toracica', region: 'toracica', areas: ['toracica'], name: 'Thoracic spine', pt: 'Torácica', pool: () => ATHLETE_POOLS.toracica },
  { id: 'ombro', region: 'ombro', areas: ['ombro', 'overhead', 'freeze', 'compass'], name: 'Shoulders', pt: 'Ombro', pool: () => presetById('ombro').exercises },
]

export function athleteAreaLabel(area, lang) {
  if (!area) return ''
  return String(lang || '').startsWith('pt') ? area.pt : area.name
}

// What an area's score means for the athlete plan. `status` drives the
// words on screen; the slot weight is continuous (see buildAthletePlan).
export function athleteStatus(score) {
  if (typeof score !== 'number' || !Number.isFinite(score)) return 'unknown'
  if (score < 40) return 'priority'
  if (score < 70) return 'improve'
  return 'maintain'
}

// The diagnosis: every area with its score, status and level, weakest
// first — what is good and what needs work, before any plan is built.
export function athleteDiagnosis(assessment) {
  return ATHLETE_AREAS.map(area => {
    const score = presetScore(area, assessment)
    return {
      ...area, score, status: athleteStatus(score), level: levelForScore(score),
      weight: score == null ? 2 : 3 - score / 50,
    }
  }).sort((a, b) => (a.score ?? 50) - (b.score ?? 50))
}

function allocateByWeight(count, diagnosis) {
  const total = diagnosis.reduce((n, d) => n + d.weight, 0)
  const quota = diagnosis.map(d => (d.weight / total) * count)
  const alloc = quota.map(q => Math.floor(q))
  let left = count - alloc.reduce((n, a) => n + a, 0)
  const remainders = quota.map((q, i) => ({ i, frac: q - Math.floor(q) }))
    .sort((a, b) => b.frac - a.frac || (diagnosis[a.i].score ?? 50) - (diagnosis[b.i].score ?? 50))
  for (const { i } of remainders) {
    if (left <= 0) break
    alloc[i]++
    left--
  }
  // Whole body: from 10 minutes up every area keeps at least one
  // exercise, taken from the largest share so the focus stays.
  if (count >= 10) {
    for (let i = 0; i < alloc.length; i++) {
      if (alloc[i] > 0) continue
      const donor = alloc.indexOf(Math.max(...alloc))
      if (alloc[donor] <= 1) break
      alloc[donor]--
      alloc[i] = 1
    }
  }
  return alloc
}

// Pick `n` exercises from a graded pool at or below `level`, spread
// across the pool so a small share still covers different movements and
// climbs in difficulty, skipping ids another area already took.
function pickFromPool(pool, n, level, taken) {
  const allowed = pool.filter(([, l]) => l <= level)
  const picks = []
  for (let k = 0; k < n; k++) {
    let idx = n === 1
      ? Math.floor(allowed.length / 2)
      : Math.round((k * (allowed.length - 1)) / (n - 1))
    while (idx < allowed.length && taken.has(allowed[idx][0])) idx++
    if (idx >= allowed.length) idx = allowed.findIndex(([id]) => !taken.has(id))
    if (idx < 0) break
    const [id, lvl] = allowed[idx]
    taken.add(id)
    picks.push({ id, level: lvl })
  }
  return picks
}

// Build the athlete plan. `levelDelta` (−1, 0 or +1) is the manual
// lighter/heavier adjustment for one day, applied to every area's level
// and clamped to 1–3. Without an assessment every area is level 1 and
// shares the plan equally — the diagnosis says so, nothing is invented.
export function buildAthletePlan({ minutes = 10, assessment = null, levelDelta = 0 } = {}) {
  const diagnosis = athleteDiagnosis(assessment)
  const { count, sec, totalSec } = slotsFor(minutes)
  const alloc = allocateByWeight(count, diagnosis)
  const delta = [-1, 0, 1].includes(levelDelta) ? levelDelta : 0
  const taken = new Set()
  const items = []
  const areas = diagnosis.map((d, i) => ({ ...d, exercises: alloc[i] }))
  for (const area of areas) {
    if (!area.exercises) continue
    const level = Math.min(3, Math.max(1, area.level + delta))
    for (const pick of pickFromPool(area.pool(), area.exercises, level, taken)) {
      items.push({
        id: pick.id, region: area.region, area: area.id,
        areaName: area.name, areaPt: area.pt, level: pick.level, sec, sets: 1,
      })
    }
  }
  const focus = areas.filter(a => a.status === 'priority' || a.status === 'improve')
  return {
    kind: 'athlete', regions: [...new Set(items.map(i => i.region))],
    minutes: Math.round(totalSec / 60), phase: 'daily', totalSec, items,
    diagnosis: areas, focus: focus.map(a => a.id),
    ...(assessment ? { assessmentId: assessment.id } : {}),
  }
}
