// Mobility assessment with a score, Gowod-style: a guided self-test, one
// area at a time, that produces a mobility profile (a 0–100 score per area
// and one overall) and feeds the daily planner, which then spends more time
// on the lowest-scored areas. Nothing here copies Gowod text, brand or
// content: the areas, tests and wording are this project's own, and every
// test movement is a retained catalogue exercise, body weight only, no
// equipment. Labels are pt-BR first, like the rest of the mobility
// feature; `name` keeps the canonical English label.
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
    id: 'ombro', name: 'Shoulders', pt: 'Ombro', regions: ['ombro', 'escapular'], test: '20108',
    instructions: 'Standing, reach one hand up your back from below and the other over your shoulder, and try to touch the fingertips of both hands.',
    instructionsPt: 'Em pé, leve uma mão por trás das costas, por baixo, e a outra por cima do ombro, e tente encostar os dedos das duas mãos.',
  },
  {
    id: 'overhead', name: 'Overhead', pt: 'Acima da cabeça', regions: ['ombro', 'toracica'], test: '20040',
    instructions: 'With your back to a wall, heels, lower back and head touching it, raise both straight arms overhead until your hands touch the wall, without arching your lower back.',
    instructionsPt: 'De costas para a parede, calcanhares, lombar e cabeça encostados nela, levante os dois braços esticados até encostar as mãos na parede, sem arquear a lombar.',
  },
  {
    id: 'quadril', name: 'Hips', pt: 'Quadril', regions: ['quadril'], test: '20008',
    instructions: 'Squat as low as you can, heels on the floor and chest up, and hold for 5 seconds.',
    instructionsPt: 'Agache o máximo que conseguir, com os calcanhares no chão e o peito para cima, e segure 5 segundos.',
  },
  {
    id: 'cadeia', name: 'Posterior chain', pt: 'Cadeia posterior', regions: ['lombar', 'quadril'], test: '20231',
    instructions: 'Standing with straight legs, fold forward and try to touch the floor with your fingertips.',
    instructionsPt: 'Em pé, com as pernas esticadas, dobre o tronco para a frente e tente tocar o chão com as pontas dos dedos.',
  },
  {
    id: 'tornozelo', name: 'Ankles', pt: 'Tornozelo', regions: ['tornozelo', 'panturrilha'], test: '20044',
    instructions: 'Facing a wall, foot about 10 cm from it, drive your knee to the wall without lifting your heel off the floor.',
    instructionsPt: 'De frente para a parede, com o pé a cerca de 10 cm dela, leve o joelho até a parede sem tirar o calcanhar do chão.',
  },
  {
    id: 'toracica', name: 'Thoracic spine', pt: 'Torácica', regions: ['toracica', 'escapular'], test: '20248',
    instructions: 'On all fours, one hand behind your head, rotate that elbow up as far as you can without moving your hips.',
    instructionsPt: 'De quatro apoios, com uma mão atrás da cabeça, gire o cotovelo para cima o máximo que conseguir, sem mexer o quadril.',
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
  for (const area of ASSESSMENT_AREAS) {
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
