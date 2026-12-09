// CrossFit movements → mobility regions: what a WOD asks of each joint, so the
// app can build a mobility plan specific to today's Cross workout (Gowod-style
// pre/post-WOD). The mapping is the project's own, written from the movements'
// biomechanics — no Gowod text, brand or content is copied. `regions` are
// mobility-region ids (lib/mobility-regions.js), most-demanded first.
// `keywords` are the words a typed movement matches on, in English and
// Portuguese, so free text resolves without an exact list pick.
import { REGION_IDS } from './mobility-regions.js'

export const CROSS_MOVEMENTS = [
  { id: 'snatch', name: 'Snatch', pt: 'Snatch', keywords: ['snatch', 'arranque'], regions: ['ombro', 'punho', 'tornozelo', 'quadril', 'toracica'] },
  { id: 'clean', name: 'Clean', pt: 'Clean', keywords: ['clean'], regions: ['quadril', 'punho', 'ombro', 'lombar'] },
  { id: 'power-clean', name: 'Power clean', pt: 'Power clean', keywords: ['power clean'], regions: ['quadril', 'punho', 'ombro', 'lombar'] },
  { id: 'hang-clean', name: 'Hang clean', pt: 'Hang clean', keywords: ['hang clean'], regions: ['quadril', 'punho', 'ombro'] },
  { id: 'clean-jerk', name: 'Clean and jerk', pt: 'Clean and jerk', keywords: ['clean and jerk', 'clean & jerk', 'clean jerk', 'arremesso'], regions: ['ombro', 'punho', 'quadril', 'toracica'] },
  { id: 'jerk', name: 'Jerk', pt: 'Jerk', keywords: ['jerk', 'push jerk', 'split jerk'], regions: ['ombro', 'punho', 'quadril', 'toracica'] },
  { id: 'overhead-squat', name: 'Overhead squat', pt: 'Overhead squat', keywords: ['overhead squat', 'ohs'], regions: ['quadril', 'tornozelo', 'ombro', 'punho', 'toracica'] },
  { id: 'front-squat', name: 'Front squat', pt: 'Front squat', keywords: ['front squat'], regions: ['quadril', 'tornozelo', 'lombar'] },
  { id: 'back-squat', name: 'Back squat', pt: 'Back squat', keywords: ['back squat', 'agachamento'], regions: ['quadril', 'lombar', 'tornozelo'] },
  { id: 'deadlift', name: 'Deadlift', pt: 'Deadlift', keywords: ['deadlift', 'levantamento terra'], regions: ['quadril', 'lombar', 'panturrilha'] },
  { id: 'sumo-deadlift', name: 'Sumo deadlift', pt: 'Sumo deadlift', keywords: ['sumo deadlift'], regions: ['quadril', 'lombar'] },
  { id: 'pull-up', name: 'Pull-up', pt: 'Pull-up', keywords: ['pull-up', 'pullup', 'pull up', 'barra fixa'], regions: ['ombro', 'escapular', 'punho'] },
  { id: 'chest-to-bar', name: 'Chest-to-bar pull-up', pt: 'Chest-to-bar', keywords: ['chest-to-bar', 'chest to bar', 'ctb'], regions: ['ombro', 'escapular', 'punho'] },
  { id: 'muscle-up', name: 'Muscle-up', pt: 'Muscle-up', keywords: ['muscle-up', 'muscle up', 'mu'], regions: ['ombro', 'escapular', 'punho', 'cotovelo'] },
  { id: 'handstand-push-up', name: 'Handstand push-up', pt: 'Handstand push-up', keywords: ['handstand push-up', 'hspu', 'parada de mão'], regions: ['ombro', 'escapular', 'punho', 'toracica'] },
  { id: 'handstand-walk', name: 'Handstand walk', pt: 'Handstand walk', keywords: ['handstand walk'], regions: ['ombro', 'punho', 'escapular'] },
  { id: 'burpee', name: 'Burpee', pt: 'Burpee', keywords: ['burpee'], regions: ['quadril', 'ombro', 'panturrilha'] },
  { id: 'box-jump', name: 'Box jump', pt: 'Box jump', keywords: ['box jump', 'salto na caixa'], regions: ['quadril', 'tornozelo', 'panturrilha', 'joelho'] },
  { id: 'row', name: 'Row', pt: 'Remo', keywords: ['row', 'remo', 'rowing'], regions: ['lombar', 'escapular', 'quadril', 'panturrilha'] },
  { id: 'wall-ball', name: 'Wall ball', pt: 'Wall ball', keywords: ['wall ball', 'wallball'], regions: ['quadril', 'ombro', 'tornozelo'] },
  { id: 'thruster', name: 'Thruster', pt: 'Thruster', keywords: ['thruster'], regions: ['quadril', 'ombro', 'tornozelo'] },
  { id: 'kettlebell-swing', name: 'Kettlebell swing', pt: 'Kettlebell swing', keywords: ['kettlebell swing', 'kb swing', 'swing'], regions: ['quadril', 'lombar', 'ombro'] },
  { id: 'kettlebell-snatch', name: 'Kettlebell snatch', pt: 'Kettlebell snatch', keywords: ['kettlebell snatch', 'kb snatch'], regions: ['ombro', 'punho', 'quadril'] },
  { id: 'toes-to-bar', name: 'Toes-to-bar', pt: 'Toes-to-bar', keywords: ['toes-to-bar', 'toes to bar', 'ttb'], regions: ['lombar', 'quadril'] },
  { id: 'double-under', name: 'Double-under', pt: 'Double-under', keywords: ['double-under', 'double under', 'du', 'corda dupla'], regions: ['tornozelo', 'panturrilha', 'punho'] },
  { id: 'running', name: 'Running', pt: 'Corrida', keywords: ['running', 'run', 'corrida'], regions: ['quadril', 'panturrilha', 'tornozelo', 'joelho'] },
  { id: 'push-up', name: 'Push-up', pt: 'Flexão', keywords: ['push-up', 'pushup', 'push up', 'flexão', 'flexao'], regions: ['ombro', 'toracica', 'punho'] },
  { id: 'dip', name: 'Dip', pt: 'Dip', keywords: ['dip', 'mergulho'], regions: ['ombro', 'cotovelo', 'toracica'] },
  { id: 'lunge', name: 'Lunge', pt: 'Afundo', keywords: ['lunge', 'afundo', 'passada'], regions: ['quadril', 'joelho', 'tornozelo'] },
]

export function crossMovementById(id) {
  return CROSS_MOVEMENTS.find(m => m.id === id) || null
}

// The display label for a Cross movement in the current language.
export function crossMovementLabel(movement, lang) {
  if (!movement) return ''
  return String(lang || '').startsWith('pt') ? movement.pt : movement.name
}

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

// Resolve typed or picked text to a Cross movement: exact id, then a keyword
// hit (longest keyword first, so "power clean" beats "clean"), else null.
// `input` may be an id, a name, or free text ("snatches 5x3", "arranque").
// A movement whose regions are not all known regions is a data bug, not a
// user error, so the map is validated by test, not at runtime.
export function resolveCrossMovement(input) {
  const text = norm(input)
  if (!text) return null
  const byId = CROSS_MOVEMENTS.find(m => m.id === text)
  if (byId) return byId
  let best = null
  for (const m of CROSS_MOVEMENTS) {
    for (const kw of m.keywords) {
      const k = norm(kw)
      if (text === k || text.includes(k)) {
        if (!best || k.length > best.len) best = { movement: m, len: k.length }
      }
    }
  }
  return best ? best.movement : null
}

// Resolve a list of picked ids and/or typed lines. `resolved` keeps the
// pick order; `unresolved` lists the lines no movement matched, so the UI
// can say so instead of silently dropping them.
export function resolveCrossMovements(inputs) {
  const resolved = []
  const unresolved = []
  for (const input of inputs || []) {
    const m = typeof input === 'string' && input.includes(' ') ? resolveCrossMovement(input) : (crossMovementById(input) || resolveCrossMovement(input))
    if (m && !resolved.some(r => r.id === m.id)) resolved.push(m)
    else if (!m && String(input || '').trim()) unresolved.push(String(input).trim())
  }
  return { resolved, unresolved }
}

// The regions a set of movements demands, most-demanded first (ties keep
// first-appearance order), so the plan spends its time where the WOD asks
// most. Every id returned is a known mobility region.
export function regionsForMovements(movements) {
  const counts = new Map()
  const order = []
  for (const m of movements || []) {
    for (const r of m.regions || []) {
      if (!REGION_IDS.includes(r)) continue
      if (!counts.has(r)) { counts.set(r, 0); order.push(r) }
      counts.set(r, counts.get(r) + 1)
    }
  }
  return order.sort((a, b) => counts.get(b) - counts.get(a))
}
