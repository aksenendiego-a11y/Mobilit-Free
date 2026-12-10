// Mobility regions ("per body zones", Gowod-style): the joints/body areas a daily
// mobility plan can target. Each region maps to the catalogue's own vocabulary —
// target muscle (`tg`), main muscle (`mg`), secondary muscles (`sm`) and body
// part (`bp`) — so the mapping stays true to the 291 test-catalogue exercises and
// never names a removed strength exercise. Labels are pt-BR first: this fork's
// users build mobility in Portuguese; `name` keeps the canonical English label.
import { CATALOGUE } from './exercises.js'

export const REGIONS = [
  { id: 'quadril', name: 'Hips', pt: 'Quadril', targets: ['glutes', 'hip flexors', 'adductors', 'abductors', 'quads', 'hamstrings', 'groin'], bodyParts: ['upper legs'] },
  { id: 'lombar', name: 'Lower back', pt: 'Lombar', targets: ['spine', 'lower back'], bodyParts: ['waist', 'back'] },
  { id: 'escapular', name: 'Scapular', pt: 'Escapular', targets: ['traps', 'serratus anterior', 'upper back', 'rear delts'], bodyParts: ['shoulders', 'back'] },
  { id: 'ombro', name: 'Shoulders', pt: 'Ombro', targets: ['front delts', 'side delts', 'rear delts', 'lats', 'pectorals'], bodyParts: ['shoulders', 'chest', 'upper arms'] },
  { id: 'punho', name: 'Wrists', pt: 'Punho', targets: ['forearms'], bodyParts: ['lower arms'] },
  { id: 'tornozelo', name: 'Ankles', pt: 'Tornozelo', targets: ['calves', 'shins'], bodyParts: ['lower legs'] },
  { id: 'joelho', name: 'Knees', pt: 'Joelho', targets: ['quads', 'hamstrings', 'calves'], bodyParts: ['upper legs', 'lower legs'] },
  { id: 'cotovelo', name: 'Elbows', pt: 'Cotovelo', targets: ['biceps', 'triceps'], bodyParts: ['upper arms'] },
  { id: 'pescoco', name: 'Neck', pt: 'Pescoço', targets: ['levator scapulae', 'traps'], bodyParts: ['neck'] },
  { id: 'toracica', name: 'Thoracic spine', pt: 'Torácica', targets: ['spine', 'upper back', 'lats', 'pectorals'], bodyParts: ['back', 'chest'] },
  { id: 'panturrilha', name: 'Calves', pt: 'Panturrilha', targets: ['calves', 'shins'], bodyParts: ['lower legs'] },
]

export const REGION_IDS = REGIONS.map(r => r.id)

export function regionById(id) {
  return REGIONS.find(r => r.id === id) || null
}

// The display label for a region in the current language: Portuguese for
// pt/pt-BR, the canonical English name otherwise.
export function regionLabel(region, lang) {
  if (!region) return ''
  return String(lang || '').startsWith('pt') ? region.pt : region.name
}

// Whether a catalogue exercise works a region: its target, main or secondary
// muscles name one of the region's muscles, or its body part is one of the
// region's body parts.
export function exerciseMatchesRegion(ex, region) {
  if (!ex || !region) return false
  const targets = new Set(region.targets)
  if (targets.has(ex.tg) || targets.has(ex.mg)) return true
  if (Array.isArray(ex.sm) && ex.sm.some(m => targets.has(m))) return true
  return region.bodyParts.includes(ex.bp)
}

// Retained exercises for a region, in catalogue order. `list` lets tests pass
// a small fixture catalogue instead of the real one.
export function exercisesForRegion(regionId, list = CATALOGUE) {
  const region = typeof regionId === 'string' ? regionById(regionId) : regionId
  if (!region) return []
  return (list || []).filter(ex => exerciseMatchesRegion(ex, region))
}
