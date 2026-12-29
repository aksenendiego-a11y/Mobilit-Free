// Mobility assessment with a score: a guided gyroscope test, one area at
// a time. The phone works as an inclinometer (DeviceOrientation, fused
// gyroscope + accelerometer against gravity): calibrate in the start
// position, move to the limit, hold ~2 s, and the captured angle becomes
// a 0–100 score per area and one overall, feeding the daily/weekly
// planner, which spends more time on the lowest-scored areas. It tracks
// the user's own evolution; it is not a clinical measurement. The old
// manual 0/50/100 self-rating survives only as legacy scoring below so
// assessments saved before the gyroscope stay readable. Labels are pt-BR
// first; `name` keeps the canonical English label.
import { uid } from './format.js'
import { CATALOGUE, EXIDX } from './exercises.js'
import { REGION_IDS } from './mobility-regions.js'

// How a test is scored: three honest self-assessment levels. The area
// score IS the level value, so an area is always 0, 50 or 100, and the
// overall score is the rounded mean of the answered areas — a user who
// answers everything therefore lands on a multiple of 50/6 ≈ 8.3, which
// is the granularity this scale can actually claim.
export const ASSESSMENT_LEVELS = [
  { value: 0, pt: 'Não consegui', name: 'Could not do it' },
  { value: 50, pt: 'Com dificuldade', name: 'With difficulty' },
  { value: 100, pt: 'Com facilidade', name: 'With ease' },
]

export const ASSESSMENT_LEVEL_VALUES = ASSESSMENT_LEVELS.map(l => l.value)

export function assessmentLevelByValue(value) {
  return ASSESSMENT_LEVELS.find(l => l.value === value) || null
}

export function assessmentLevelLabel(level, lang) {
  if (!level) return ''
  return String(lang || '').startsWith('pt') ? level.pt : level.name
}

// The six areas, most-limited first in nothing in particular — the order
// is the order the assessment walks through them. `regions` are the
// mobility regions the area feeds (lib/mobility-regions.js); `test` is the
// retained catalogue exercise that demonstrates the test movement.
export const ASSESSMENT_AREAS = [
  {
    id: 'ombro', name: 'Shoulders', pt: 'Ombro', regions: ['ombro', 'escapular'], test: '20108', referenceDeg: 170,
    phone: 'Hold the phone firmly in the hand of the arm being tested, screen facing you, top of the phone pointing up, arm resting by your side.',
    phonePt: 'Segure o celular firme na mão do braço testado, tela virada para você, topo do celular para cima, braço descansando ao lado do corpo.',
    instructions: 'Standing, raise the straight arm forward and up as far as you can without leaning back or shrugging, and hold the limit for 2 seconds.',
    instructionsPt: 'Em pé, levante o braço esticado para a frente e para cima o máximo que conseguir, sem inclinar o tronco para trás nem encolher o ombro, e segure o limite por 2 segundos.',
    avoid: 'Do not bend the elbow, rotate the wrist or arch your lower back to gain angle.',
    avoidPt: 'Evite: dobrar o cotovelo, girar o punho ou arquear as costas.',
    steps: [
      'Stand up. Keep your arm down, next to your body.',
      'Hold the phone in the hand of that arm. Screen facing you, top of the phone up.',
      'Tap the start button. Do not move yet.',
      'Raise your straight arm forward and up, as high as you can.',
      'Stop at your limit. Hold still for 2 seconds. The app saves by itself.',
    ],
    stepsPt: [
      'Fique em pé. Deixe o braço para baixo, encostado no corpo.',
      'Segure o celular na mão desse braço. Tela virada para você, topo do celular para cima.',
      'Toque no botão de começar. Não se mexa ainda.',
      'Levante o braço esticado para a frente e para cima, o mais alto que conseguir.',
      'Pare no seu limite. Fique parado por 2 segundos. O app salva sozinho.',
    ],
  },
  {
    id: 'overhead', name: 'Overhead', pt: 'Acima da cabeça', regions: ['ombro', 'toracica'], test: '20040', referenceDeg: 180,
    phone: 'Hold the phone between both hands, screen facing you, arms down in front of your thighs, back to a wall.',
    phonePt: 'Segure o celular entre as duas mãos, tela virada para você, braços para baixo na frente das coxas, de costas para uma parede.',
    instructions: 'With heels, lower back and head touching the wall, raise both straight arms overhead toward the wall as far as you can, and hold the limit for 2 seconds.',
    instructionsPt: 'Com calcanhares, lombar e cabeça encostados na parede, levante os dois braços esticados acima da cabeça em direção à parede o máximo que conseguir, e segure o limite por 2 segundos.',
    avoid: 'Keep ribs down: if the lower back leaves the wall, the angle is coming from the spine, not the shoulders.',
    avoidPt: 'Evite: tirar a lombar da parede. Se sair, você foi longe demais.',
    steps: [
      'Stand with your back to a wall. Heels, lower back and head touching the wall.',
      'Hold the phone with both hands in front of your thighs. Screen facing you.',
      'Tap the start button. Do not move yet.',
      'Raise both straight arms up, toward the wall behind you.',
      'Stop at your limit. Hold still for 2 seconds. The app saves by itself.',
    ],
    stepsPt: [
      'Fique de costas para uma parede. Calcanhares, lombar e cabeça encostados na parede.',
      'Segure o celular com as duas mãos na frente das coxas. Tela virada para você.',
      'Toque no botão de começar. Não se mexa ainda.',
      'Levante os dois braços esticados para cima, em direção à parede atrás de você.',
      'Pare no seu limite. Fique parado por 2 segundos. O app salva sozinho.',
    ],
  },
  {
    id: 'quadril', name: 'Hips', pt: 'Quadril', regions: ['quadril'], test: '20008', referenceDeg: 120,
    phone: 'Lying on your back, rest the phone flat on the front of the thigh being tested, screen up, top of the phone toward the knee. Keep it pressed to the thigh.',
    phonePt: 'Deitado de costas, apoie o celular deitado na frente da coxa testada, tela para cima, topo do celular em direção ao joelho. Mantenha-o pressionado contra a coxa.',
    instructions: 'With the other leg straight on the floor, bring the knee toward your chest as far as you can, and hold the limit for 2 seconds.',
    instructionsPt: 'Com a outra perna esticada no chão, traga o joelho em direção ao peito o máximo que conseguir, e segure o limite por 2 segundos.',
    avoid: 'Do not let the pelvis roll or the straight leg lift; that steals angle from the hip.',
    avoidPt: 'Evite: girar o quadril ou levantar a perna que está no chão.',
    steps: [
      'Lie on your back. One leg straight on the floor.',
      'Put the phone flat on the front of the other thigh. Screen up, top toward the knee. Press it to the thigh and do not let it slide.',
      'Tap the start button. Do not move yet.',
      'Bring that knee toward your chest, as far as you can. Keep holding the phone on the thigh.',
      'Stop at your limit. Hold still for 2 seconds. The app saves by itself.',
    ],
    stepsPt: [
      'Deite de costas. Uma perna fica esticada no chão.',
      'Apoie o celular deitado na frente da outra coxa. Tela para cima, topo em direção ao joelho. Pressione contra a coxa e não deixe escorregar.',
      'Toque no botão de começar. Não se mexa ainda.',
      'Traga esse joelho em direção ao peito, o máximo que conseguir. Continue segurando o celular na coxa.',
      'Pare no seu limite. Fique parado por 2 segundos. O app salva sozinho.',
    ],
  },
  {
    id: 'cadeia', name: 'Posterior chain', pt: 'Cadeia posterior', regions: ['lombar', 'quadril'], test: '20231', referenceDeg: 100,
    phone: 'Lying on your back, rest the phone flat on the shin of the leg being tested, screen up, top of the phone toward the knee. Keep it pressed to the shin.',
    phonePt: 'Deitado de costas, apoie o celular deitado na canela da perna testada, tela para cima, topo do celular em direção ao joelho. Mantenha-o pressionado contra a canela.',
    instructions: 'Keeping the knee straight and the other leg on the floor, raise the leg as far as you can, and hold the limit for 2 seconds.',
    instructionsPt: 'Mantendo o joelho esticado e a outra perna no chão, levante a perna o máximo que conseguir, e segure o limite por 2 segundos.',
    avoid: 'Do not bend the knee or roll the pelvis; stop before pain or tingling.',
    avoidPt: 'Evite: dobrar o joelho ou girar o quadril. Pare se doer ou formigar.',
    steps: [
      'Lie on your back. One leg stays on the floor.',
      'Put the phone flat on the shin of the other leg. Screen up, top toward the knee. Press it to the shin and do not let it slide.',
      'Tap the start button. Do not move yet.',
      'Raise that leg with the knee straight, as high as you can. Keep holding the phone on the shin.',
      'Stop at your limit. Hold still for 2 seconds. The app saves by itself.',
    ],
    stepsPt: [
      'Deite de costas. Uma perna fica no chão.',
      'Apoie o celular deitado na canela da outra perna. Tela para cima, topo em direção ao joelho. Pressione contra a canela e não deixe escorregar.',
      'Toque no botão de começar. Não se mexa ainda.',
      'Levante essa perna com o joelho esticado, o mais alto que conseguir. Continue segurando o celular na canela.',
      'Pare no seu limite. Fique parado por 2 segundos. O app salva sozinho.',
    ],
  },
  {
    id: 'tornozelo', name: 'Ankles', pt: 'Tornozelo', regions: ['tornozelo', 'panturrilha'], test: '20044', referenceDeg: 40,
    phone: 'Standing facing a wall, rest the phone flat against the front of the shin, screen facing you, top of the phone up. Keep it pressed to the shin.',
    phonePt: 'Em pé, de frente para uma parede, apoie o celular deitado na frente da canela, tela virada para você, topo do celular para cima. Mantenha-o pressionado contra a canela.',
    instructions: 'Foot flat on the floor, drive the knee forward over the toes as far as you can without the heel lifting, and hold the limit for 2 seconds.',
    instructionsPt: 'Com o pé inteiro no chão, avance o joelho sobre os dedos o máximo que conseguir sem o calcanhar levantar, e segure o limite por 2 segundos.',
    avoid: 'The heel must stay down and the knee must track over the second toe, not collapse inward.',
    avoidPt: 'Evite: levantar o calcanhar ou deixar o joelho cair para dentro.',
    steps: [
      'Stand facing a wall, close to it. Foot flat on the floor.',
      'Press the phone flat against the front of your shin. Screen facing you, top up. Do not let it slide.',
      'Tap the start button. Do not move yet.',
      'Bend the knee forward, over your toes, as far as you can. The heel stays on the floor.',
      'Stop at your limit. Hold still for 2 seconds. The app saves by itself.',
    ],
    stepsPt: [
      'Fique em pé, de frente e perto de uma parede. Pé inteiro no chão.',
      'Pressione o celular deitado na frente da canela. Tela virada para você, topo para cima. Não deixe escorregar.',
      'Toque no botão de começar. Não se mexa ainda.',
      'Avance o joelho para a frente, sobre os dedos do pé, o máximo que conseguir. O calcanhar fica no chão.',
      'Pare no seu limite. Fique parado por 2 segundos. O app salva sozinho.',
    ],
  },
  {
    id: 'toracica', name: 'Thoracic spine', pt: 'Torácica', regions: ['toracica', 'escapular'], test: '20248', referenceDeg: 45,
    phone: 'Seated with hips locked (knees together, feet flat), hold the phone flat against the centre of your chest with both hands, screen facing out.',
    phonePt: 'Sentado com o quadril travado (joelhos juntos, pés no chão), segure o celular deitado no centro do peito com as duas mãos, tela virada para fora.',
    instructions: 'Rotate the trunk to one side as far as you can without moving the hips or knees, and hold the limit for 2 seconds.',
    instructionsPt: 'Gire o tronco para um lado o máximo que conseguir, sem mexer o quadril nem os joelhos, e segure o limite por 2 segundos.',
    avoid: 'Rotation depends less on gravity than the other tests, so calibrate carefully and do not lean sideways to gain angle.',
    avoidPt: 'Evite: inclinar o tronco para o lado. É girar, não inclinar.',
    steps: [
      'Sit down. Knees together, feet flat on the floor. Your hips do not move in this test.',
      'Hold the phone flat on the middle of your chest with both hands. Screen facing out.',
      'Tap the start button. Do not move yet.',
      'Turn your trunk to one side, as far as you can. Hips and knees stay still.',
      'Stop at your limit. Hold still for 2 seconds. The app saves by itself.',
    ],
    stepsPt: [
      'Sente-se. Joelhos juntos, pés no chão. Neste teste, o quadril não se mexe.',
      'Segure o celular deitado no meio do peito com as duas mãos. Tela virada para fora.',
      'Toque no botão de começar. Não se mexa ainda.',
      'Gire o tronco para um lado, o máximo que conseguir. Quadril e joelhos ficam parados.',
      'Pare no seu limite. Fique parado por 2 segundos. O app salva sozinho.',
    ],
  },
]

export const ASSESSMENT_AREA_IDS = ASSESSMENT_AREAS.map(a => a.id)

export function assessmentAreaById(id) {
  return ASSESSMENT_AREAS.find(a => a.id === id) || null
}

export function assessmentAreaLabel(area, lang) {
  if (!area) return ''
  return String(lang || '').startsWith('pt') ? area.pt : area.name
}

export function assessmentAreaInstructions(area, lang) {
  if (!area) return ''
  return String(lang || '').startsWith('pt') ? area.instructionsPt : area.instructions
}

export function assessmentAreaPhone(area, lang) {
  if (!area) return ''
  return String(lang || '').startsWith('pt') ? area.phonePt : area.phone
}

export function assessmentAreaSteps(area, lang) {
  if (!area) return []
  return String(lang || '').startsWith('pt') ? (area.stepsPt || []) : (area.steps || [])
}

export function assessmentAreaAvoid(area, lang) {
  if (!area) return ''
  return String(lang || '').startsWith('pt') ? area.avoidPt : area.avoid
}

// What an overall score means: under 40 is limited, 40–69 is developing,
// 70 and up is good. The bands are deliberately wide — a 3-level
// self-assessment cannot honestly claim finer distinctions.
export function scoreBand(score) {
  if (score == null || Number.isNaN(score)) return null
  if (score < 40) return { id: 'limited', pt: 'Limitado', name: 'Limited' }
  if (score < 70) return { id: 'developing', pt: 'Em desenvolvimento', name: 'Developing' }
  return { id: 'good', pt: 'Bom', name: 'Good' }
}

export function scoreBandLabel(band, lang) {
  if (!band) return ''
  return String(lang || '').startsWith('pt') ? band.pt : band.name
}

// Score a set of answers ({ areaId: levelValue }). Unknown areas and
// values that are not one of the three levels are ignored, never counted
// as zero — a skipped test is missing data, not a failed one. Returns null
// when nothing was answered.
export function scoreAssessment(answers) {
  const scores = {}
  for (const area of ASSESSMENT_AREAS) {
    const value = answers?.[area.id]
    if (ASSESSMENT_LEVEL_VALUES.includes(value)) scores[area.id] = value
  }
  const values = Object.values(scores)
  if (!values.length) return null
  return {
    scores,
    overall: Math.round(values.reduce((n, v) => n + v, 0) / values.length),
    answered: values.length,
    total: ASSESSMENT_AREAS.length,
  }
}

// An assessment record, as stored in the profile: the day it was taken,
// the score per area and the overall score.
export function createAssessment(answers, date) {
  const scored = scoreAssessment(answers)
  if (!scored) return null
  return {
    id: uid(),
    date: date || new Date().toISOString().slice(0, 10),
    createdAt: Date.now(),
    scores: scored.scores,
    overall: scored.overall,
  }
}

// The most recent assessment in a saved list, or null. The list is kept
// in the order assessments were taken, so the last one wins; a list that
// arrives out of order is still resolved by date, then by creation time.
export function latestAssessment(list) {
  const items = (list || []).filter(a => a && typeof a.overall === 'number')
  if (!items.length) return null
  return [...items].sort((a, b) =>
    String(a.date || '').localeCompare(String(b.date || '')) || (a.createdAt || 0) - (b.createdAt || 0)
  ).at(-1)
}

// How the newest assessment moved against the previous one: the overall
// delta and one per area (areas missing from either side are skipped).
// Returns null when there is nothing to compare against.
export function assessmentDelta(prev, next) {
  if (!prev || !next) return null
  const areas = {}
  for (const area of [...ASSESSMENT_AREAS, ...ASSESSMENT_TESTS]) {
    if (typeof prev.scores?.[area.id] === 'number' && typeof next.scores?.[area.id] === 'number') {
      areas[area.id] = next.scores[area.id] - prev.scores[area.id]
    }
  }
  return { overall: next.overall - prev.overall, areas }
}

// The average score of each mobility region under an assessment: a region
// covered by several areas takes their mean; a region no area covers is
// left out (the planner treats it as unprioritized, weight 1).
export function regionScoresFromAssessment(assessment) {
  if (!assessment) return {}
  // 10-test records store region scores directly (ombro/quadril/cadeia/
  // tornozelo/toracica); map them onto planner regions.
  if (assessment.regionScores) {
    const out = {}
    for (const [group, regions] of Object.entries(ASSESSMENT_GROUP_REGIONS)) {
      const score = assessment.regionScores[group]
      if (typeof score !== 'number') continue
      for (const region of regions) if (REGION_IDS.includes(region)) out[region] = score
    }
    if (Object.keys(out).length) return out
  }
  const sums = {}
  const counts = {}
  for (const area of ASSESSMENT_AREAS) {
    const score = assessment.scores?.[area.id]
    if (typeof score !== 'number') continue
    for (const region of area.regions) {
      if (!REGION_IDS.includes(region)) continue
      sums[region] = (sums[region] || 0) + score
      counts[region] = (counts[region] || 0) + 1
    }
  }
  const out = {}
  for (const region of Object.keys(sums)) out[region] = sums[region] / counts[region]
  return out
}

// How much plan time a region deserves: the worst score (0) gets three
// shares, a middling one (50) two, a good one (100) one — so a daily plan
// spends its minutes where the assessment says the user is limited.
// Regions the assessment says nothing about keep weight 1.
export function regionWeightsFromAssessment(assessment) {
  const scores = regionScoresFromAssessment(assessment)
  const weights = {}
  for (const region of REGION_IDS) {
    const score = scores[region]
    weights[region] = score == null ? 1 : 3 - score / 50
  }
  return weights
}

// Region ids ordered worst-first under an assessment (ties keep the given
// order), so the daily plan works the most limited areas first.
export function prioritizedRegionIds(assessment, regionIds) {
  const weights = regionWeightsFromAssessment(assessment)
  const ids = (regionIds || []).filter(id => REGION_IDS.includes(id))
  return [...ids].sort((a, b) => weights[b] - weights[a])
}


// ---------------------------------------------------------- gyroscope ---
// Score from a measured angle: angle / reference, capped at 100, rounded.
// Non-finite or negative input is missing data, not a zero.
export function scoreFromAngle(areaId, degrees) {
  const area = assessmentAreaById(areaId)
  if (!area || typeof degrees !== 'number' || !Number.isFinite(degrees) || degrees < 0) return null
  return Math.min(100, Math.round((degrees / area.referenceDeg) * 100))
}

// Measurements: { areaId: degrees } or { areaId: { degrees, method } },
// method 'gyro' (real sensor) or 'simulation' (labelled fallback when no
// sensor answers). Unknown areas / bad angles are ignored.
export function scoreGyroAssessment(measurements) {
  const scores = {}
  const angles = {}
  const methods = {}
  for (const area of ASSESSMENT_AREAS) {
    const raw = measurements?.[area.id]
    const degrees = typeof raw === 'number' ? raw : raw?.degrees
    const score = scoreFromAngle(area.id, degrees)
    if (score == null) continue
    scores[area.id] = score
    angles[area.id] = Math.round(degrees)
    methods[area.id] = raw?.method === 'simulation' ? 'simulation' : 'gyro'
  }
  const values = Object.values(scores)
  if (!values.length) return null
  const method = Object.values(methods).includes('simulation') ? 'simulation' : 'gyro'
  return {
    scores, angles, methods, method,
    overall: Math.round(values.reduce((n, v) => n + v, 0) / values.length),
    answered: values.length,
    total: ASSESSMENT_AREAS.length,
  }
}

// A gyroscope assessment record: same scores/overall shape as the legacy
// record (so planner, dashboard and history keep working), plus the
// measured angle and method per area. Simulation is stored labelled as
// simulation, never as a real measurement.
export function createGyroAssessment(measurements, date) {
  const scored = scoreGyroAssessment(measurements)
  if (!scored) return null
  return {
    id: uid(),
    date: date || new Date().toISOString().slice(0, 10),
    createdAt: Date.now(),
    scores: scored.scores,
    angles: scored.angles,
    methods: scored.methods,
    method: scored.method,
    overall: scored.overall,
  }
}

export function assessmentMethodLabel(record, lang) {
  const pt = String(lang || '').startsWith('pt')
  if (record?.method === 'simulation') return pt ? 'Simulação — não é medição real' : 'Simulation — not a real measurement'
  if (record?.method === 'gyro') return pt ? 'Medido com o giroscópio' : 'Measured with the gyroscope'
  if (record?.method === 'mixed') return pt ? 'Giroscópio + resultado inserido' : 'Gyroscope + inserted result'
  return pt ? 'Avaliação manual antiga' : 'Legacy manual assessment'
}

// DeviceOrientation (alpha around Z, beta around X, gamma around Y, in
// degrees) as a quaternion. The angle between the calibrated start
// orientation and the current one is the total rotation magnitude —
// exactly what an inclinometer test needs, whatever plane the segment
// moved in. Returns null for a reading with missing axes (no sensor).
export function quaternionFromOrientation(reading) {
  const { alpha, beta, gamma } = reading || {}
  if (![alpha, beta, gamma].every(v => typeof v === 'number' && Number.isFinite(v))) return null
  const rad = d => (d * Math.PI) / 180
  const [x, y, z] = [rad(beta) / 2, rad(gamma) / 2, rad(alpha) / 2]
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)]
  // Intrinsic Z-X-Y order, as the DeviceOrientation spec defines it.
  return {
    w: cz * cx * cy - sz * sx * sy,
    x: cz * sx * cy - sz * cx * sy,
    y: cz * cx * sy + sz * sx * cy,
    z: sz * cx * cy + cz * sx * sy,
  }
}

export function angleBetweenOrientations(start, current) {
  const a = quaternionFromOrientation(start)
  const b = quaternionFromOrientation(current)
  if (!a || !b) return null
  const dot = Math.min(1, Math.abs(a.w * b.w + a.x * b.x + a.y * b.y + a.z * b.z))
  return (2 * Math.acos(dot) * 180) / Math.PI
}

// Hold-to-capture: feed live angles with timestamps; capture only once
// the angle has stayed truly still — within `toleranceDeg` of the angle
// where the hold window started (the anchor), near the running maximum
// and past `minDeg` so resting at the start never captures — for the
// whole `holdMs`. Moving out of the anchor band in either direction
// restarts the window, so a slow continuous raise never counts as
// holding still (Diego, real phone, 2026-12-28: it saved mid-raise
// because the old logic compared against the moving maximum, which a
// rising angle is always within tolerance of). Pure and clock-injected
// so it is unit-testable; `holdProgress` (0–1) drives the on-screen
// "hold still" countdown.
export function initialHoldState() {
  return { max: 0, stableSince: null, stableAngle: null }
}

export function updateHold(state, angle, now, { holdMs = 2000, toleranceDeg = 2.5, minDeg = 8 } = {}) {
  const next = {
    max: state?.max || 0,
    stableSince: state?.stableSince ?? null,
    stableAngle: state?.stableAngle ?? null,
  }
  if (typeof angle !== 'number' || !Number.isFinite(angle)) {
    return { state: next, captured: null, holdProgress: 0 }
  }
  if (angle > next.max) next.max = angle
  const nearMax = angle >= next.max - toleranceDeg
  if (!nearMax || next.max < minDeg) {
    next.stableSince = null
    next.stableAngle = null
    return { state: next, captured: null, holdProgress: 0 }
  }
  if (next.stableSince == null || next.stableAngle == null
    || Math.abs(angle - next.stableAngle) > toleranceDeg) {
    // First still sample, or movement out of the anchor band: (re)start.
    next.stableSince = now
    next.stableAngle = angle
    return { state: next, captured: null, holdProgress: 0 }
  }
  const heldMs = now - next.stableSince
  if (heldMs >= holdMs) {
    return { state: next, captured: Math.round(next.max), holdProgress: 1 }
  }
  return { state: next, captured: null, holdProgress: Math.max(0, heldMs / holdMs) }
}

// Sanity: every assessment area names regions that exist and a test
// exercise that is actually in the retained catalogue.
export function validateAssessmentAreas(list = CATALOGUE) {
  const problems = []
  for (const area of ASSESSMENT_AREAS) {
    for (const region of area.regions) {
      if (!REGION_IDS.includes(region)) problems.push(`${area.id}: unknown region ${region}`)
    }
    const ex = EXIDX[area.test]
    if (!ex || !(list || []).includes(ex)) problems.push(`${area.id}: test exercise ${area.test} is not in the retained catalogue`)
    else if (ex.eq !== 'body weight') problems.push(`${area.id}: test exercise ${area.test} needs equipment (${ex.eq})`)
  }
  return problems
}


// ------------------------------------------------- 10-test assessment ---
// Approved by Diego on 2026-12-20: GOWOD-style flow — instructions with
// the character photo + do/avoid checklist, then insert the result
// (discrete slider compared with the image, or gyroscope holding 3 s),
// finishing with overall score, region bars and the weakest region as
// focus. Shoulder/hip/thoracic gyroscope tests are the previous ones,
// unchanged; leg tests are new (standing forward bend, straddle split,
// knee to wall) plus lotus and shoulder rotations by slider. Legacy
// 6-area records stay readable: scores keep the same shape, region
// scores are stored alongside, and presets read old and new keys.
export const ASSESSMENT_GROUPS = [
  { id: 'ombro', name: 'Shoulders', pt: 'Ombro' },
  { id: 'quadril', name: 'Hips', pt: 'Quadril' },
  { id: 'cadeia', name: 'Posterior chain', pt: 'Cadeia posterior' },
  { id: 'tornozelo', name: 'Ankles', pt: 'Tornozelo' },
  { id: 'toracica', name: 'Thoracic spine', pt: 'Torácica' },
]
export const ASSESSMENT_GROUP_REGIONS = {
  ombro: ['ombro', 'escapular'],
  quadril: ['quadril'],
  cadeia: ['lombar', 'quadril'],
  tornozelo: ['tornozelo', 'panturrilha'],
  toracica: ['toracica', 'escapular'],
}
export function assessmentGroupLabel(group, lang) {
  const g = ASSESSMENT_GROUPS.find(x => x.id === group)
  if (!g) return group || ''
  return String(lang || '').startsWith('pt') ? g.pt : g.name
}
const gyroTest = (areaId, group, photo, video) => {
  const a = assessmentAreaById(areaId)
  return { id: a.id, name: a.name, pt: a.pt, group, kind: 'gyro', photo: photo || a.test, video,
    referenceDeg: a.referenceDeg, holdMs: 2000, steps: a.steps, stepsPt: a.stepsPt, avoid: a.avoid, avoidPt: a.avoidPt }
}
const sliderLevels = pairs => pairs.map(([score, pt, name]) => ({ score, pt, name }))
export const ASSESSMENT_TESTS = [
  { id: 'standing-forward-bend', name: 'standing forward bend', pt: 'standing forward bend', group: 'cadeia', kind: 'slider', photo: '20231', video: '01-standing-forward-bend.mp4',
    stepsPt: ['Fique em pé, um pé na frente do outro, pernas esticadas.', 'Incline o tronco em direção ao pé da frente, o máximo que conseguir.', 'Segure a posição por 5 segundos.', 'Veja até onde suas mãos chegaram e marque no controle.'],
    steps: ['Stand with one foot in front of the other, legs straight.', 'Fold your trunk toward the front foot as far as you can.', 'Hold the position for 5 seconds.', 'Check how far your hands reached and mark it on the slider.'],
    avoidPt: 'Evite: dobrar os joelhos ou apoiar as palmas das mãos no chão.',
    avoid: 'Do not bend the knees or put your palms on the floor.',
    levels: sliderLevels([[0,'Mãos acima do joelho','Hands above the knee'],[25,'Mãos no meio da canela','Hands mid-shin'],[50,'Mãos no tornozelo','Hands at the ankle'],[75,'Mãos na ponta do pé','Hands at the toes'],[100,'Mãos além do pé','Hands past the foot']]) },
  gyroTest('ombro', 'ombro', null, '02-ombro.mp4'),
  gyroTest('overhead', 'ombro', null, '03-acima-da-cabeca.mp4'),
  { id: 'straddle-split', name: 'the straddle split', pt: 'the straddle split', group: 'quadril', kind: 'gyro', photo: '20237', video: '04-straddle-split.mp4', referenceDeg: 120, holdMs: 3000,
    stepsPt: ['Sente-se no chão, pernas esticadas e abertas o máximo que conseguir.', 'Encoste a borda do celular na face interna da coxa esquerda.', 'Toque no botão de começar. Não se mexa ainda.', 'Mova o celular para a face interna da coxa direita, sem fechar as pernas.', 'Segure por 3 segundos. O app valida sozinho.'],
    steps: ['Sit on the floor, legs straight and open as wide as you can.', 'Rest the edge of the phone against the inner left thigh.', 'Tap the start button. Do not move yet.', 'Move the phone to the inner right thigh without closing the legs.', 'Hold for 3 seconds. The app validates by itself.'],
    avoidPt: 'Evite: dobrar os joelhos ou girar as pernas para dentro.',
    avoid: 'Do not bend the knees or roll the legs inward.' },
  { id: 'lotus', name: 'the lotus', pt: 'the lotus', group: 'quadril', kind: 'slider', photo: '20124', video: '05-lotus.mp4',
    stepsPt: ['Sente-se no chão com as pernas esticadas.', 'Coloque a sola de um pé na coxa oposta, como na foto.', 'Deixe o joelho descer em direção ao chão, sem forçar com as mãos.', 'Segure 5 segundos e marque a altura do joelho no controle.'],
    steps: ['Sit on the floor with legs straight.', 'Place the sole of one foot on the opposite thigh, as in the photo.', 'Let the knee lower toward the floor without pushing it down.', 'Hold 5 seconds and mark the knee height on the slider.'],
    avoidPt: 'Evite: forçar o joelho para baixo ou sentir dor no joelho.',
    avoid: 'Do not force the knee down or push through knee pain.',
    levels: sliderLevels([[0,'Joelho bem alto, longe do chão','Knee high, far from the floor'],[25,'Joelho desceu um pouco','Knee lowered a little'],[50,'Joelho na metade do caminho','Knee halfway down'],[75,'Joelho quase encosta no chão','Knee almost touches the floor'],[100,'Joelho encostado no chão','Knee resting on the floor']]) },
  gyroTest('quadril', 'quadril', null, '06-quadril.mp4'),
  { id: 'freeze', name: 'the freeze test', pt: 'the freeze test', group: 'ombro', kind: 'slider', photo: '20188', video: '07-freeze-test.mp4',
    stepsPt: ['Deite de costas, braço aberto a 90° do corpo, cotovelo dobrado a 90° com a mão para cima.', 'Gire o antebraço para trás, em direção ao chão, o máximo que conseguir.', 'Segure 5 segundos, sem levantar as costas do chão.', 'Marque no controle a distância do punho até o chão.'],
    steps: ['Lie on your back, arm out at 90° from the body, elbow bent 90° with the hand up.', 'Rotate the forearm backward toward the floor as far as you can.', 'Hold 5 seconds without lifting your back off the floor.', 'Mark the wrist-to-floor distance on the slider.'],
    avoidPt: 'Evite: arquear as costas ou tirar o cotovelo do chão.',
    avoid: 'Do not arch your back or lift the elbow off the floor.',
    levels: sliderLevels([[0,'Punho longe do chão','Wrist far from the floor'],[25,'Punho desceu um pouco','Wrist lowered a little'],[50,'Punho na metade do caminho','Wrist halfway down'],[75,'Punho quase encosta no chão','Wrist almost touches the floor'],[100,'Costas da mão no chão','Back of the hand on the floor']]) },
  { id: 'compass', name: 'the compass', pt: 'the compass', group: 'ombro', kind: 'slider', photo: '20214', video: '08-compass.mp4',
    stepsPt: ['Fique em pé, tronco ereto.', 'Leve uma mão por trás das costas e suba pela coluna o máximo que conseguir.', 'Segure 5 segundos, sem inclinar o tronco.', 'Marque no controle até onde a mão chegou.'],
    steps: ['Stand tall.', 'Reach one hand behind your back and climb up the spine as far as you can.', 'Hold 5 seconds without leaning the trunk.', 'Mark how high the hand reached on the slider.'],
    avoidPt: 'Evite: inclinar o tronco para o lado para ganhar altura.',
    avoid: 'Do not lean the trunk sideways to gain height.',
    levels: sliderLevels([[0,'Mão no quadril','Hand at the hip'],[25,'Mão na lombar','Hand at the lower back'],[50,'Mão no meio das costas','Hand mid-back'],[75,'Mão entre as escápulas','Hand between the shoulder blades'],[100,'Mão acima das escápulas','Hand above the shoulder blades']]) },
  gyroTest('toracica', 'toracica', null, '09-toracica.mp4'),
  { id: 'knee-to-wall', name: 'knee to wall', pt: 'knee to wall', group: 'tornozelo', kind: 'slider', photo: '20282', video: '10-knee-to-wall.mp4',
    stepsPt: ['Fique de frente para uma parede, pé perpendicular a ela.', 'Avance o joelho tentando tocar a parede, sem levantar o calcanhar.', 'Afaste o pé aos poucos até achar a maior distância em que o joelho ainda toca.', 'Marque no controle a distância do pé até a parede.'],
    steps: ['Face a wall, foot perpendicular to it.', 'Drive the knee toward the wall without lifting the heel.', 'Move the foot back little by little to the farthest distance where the knee still touches.', 'Mark the foot-to-wall distance on the slider.'],
    avoidPt: 'Evite: levantar o calcanhar ou deixar o joelho cair para dentro.',
    avoid: 'Do not lift the heel or let the knee collapse inward.',
    levels: sliderLevels([[0,'Joelho não toca nem com o pé colado','Knee cannot touch even with foot at the wall'],[25,'Joelho toca com o pé a uns 5 cm','Knee touches with foot about 5 cm away'],[50,'Joelho toca com o pé a uns 8 cm','Knee touches with foot about 8 cm away'],[75,'Joelho toca com o pé a uns 11 cm','Knee touches with foot about 11 cm away'],[100,'Joelho toca com o pé a 14 cm ou mais','Knee touches with foot 14 cm or more away']]) },
]
export const ASSESSMENT_TEST_IDS = ASSESSMENT_TESTS.map(t => t.id)
export function assessmentTestById(id) { return ASSESSMENT_TESTS.find(t => t.id === id) || null }
export function assessmentTestLabel(test, lang) {
  if (!test) return ''
  return String(lang || '').startsWith('pt') ? test.pt : test.name
}
export function scoreTestFromAngle(testId, degrees) {
  const test = assessmentTestById(testId)
  if (!test || test.kind !== 'gyro' || typeof degrees !== 'number' || !Number.isFinite(degrees) || degrees < 0) return null
  return Math.min(100, Math.round((degrees / test.referenceDeg) * 100))
}
// results: { testId: { score, method, degrees?, level? } }. Region score
// is the mean of its tests; overall is the mean of region scores (so a
// region with more tests does not outweigh the others); weakest is the
// lowest region — the focus the plans spend extra time on.
export function scoreAssessment10(results) {
  const scores = {}; const angles = {}; const methods = {}; const levels = {}
  for (const test of ASSESSMENT_TESTS) {
    const r = results?.[test.id]
    if (!r || typeof r.score !== 'number' || !Number.isFinite(r.score)) continue
    scores[test.id] = Math.max(0, Math.min(100, Math.round(r.score)))
    methods[test.id] = r.method || (test.kind === 'slider' ? 'slider' : 'gyro')
    if (typeof r.degrees === 'number') angles[test.id] = Math.round(r.degrees)
    if (typeof r.level === 'number') levels[test.id] = r.level
  }
  if (!Object.keys(scores).length) return null
  const regionScores = {}
  for (const group of ASSESSMENT_GROUPS) {
    const values = ASSESSMENT_TESTS.filter(t => t.group === group.id && typeof scores[t.id] === 'number').map(t => scores[t.id])
    if (values.length) regionScores[group.id] = Math.round(values.reduce((n, v) => n + v, 0) / values.length)
  }
  const regionValues = Object.values(regionScores)
  const weakest = Object.entries(regionScores).sort((a, b) => a[1] - b[1])[0]?.[0] || null
  const method = Object.values(methods).includes('simulation') ? 'simulation' : 'mixed'
  return { scores, angles, methods, levels, method, regionScores, weakest,
    overall: Math.round(regionValues.reduce((n, v) => n + v, 0) / regionValues.length),
    answered: Object.keys(scores).length, total: ASSESSMENT_TESTS.length }
}
export function createAssessment10(results, date) {
  const scored = scoreAssessment10(results)
  if (!scored) return null
  return { id: uid(), date: date || new Date().toISOString().slice(0, 10), createdAt: Date.now(),
    version: 10, scores: scored.scores, angles: scored.angles, methods: scored.methods,
    levels: scored.levels, method: scored.method, regionScores: scored.regionScores,
    weakest: scored.weakest, overall: scored.overall }
}
