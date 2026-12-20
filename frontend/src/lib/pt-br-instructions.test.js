import { describe, expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import ptBR from '../instr/pt-BR.js'
import { EXDB } from './exercises-data.js'
import { INSTR_LANGS } from './i18n-core.js'
import V13_IDS from './catalogue-v13-ids.json' with { type: 'json' }
// English steps live in their own pack since the catalogue moved to catalogue/ (v1.4.0)
import EN from '../instr/en.js'

describe('Brazilian Portuguese exercise instructions', () => {
  const exercises = new Map(EXDB.map(exercise => [exercise.id, exercise]))
  const catalogue = JSON.parse(readFileSync(new URL('../../../catalogue/i18n/pt-BR.json', import.meta.url), 'utf8'))

  // The v1.3 catalogue was translated in full; the v1.4 additions fall back to English until
  // someone writes them, so coverage is pinned on the legacy ids only.
  test('is built from catalogue/i18n and covers the v1.3 catalogue', () => {
    const steps = Object.fromEntries(Object.entries(catalogue).filter(([, row]) => row.instructions).map(([id, row]) => [id, row.instructions]))
    expect(ptBR).toEqual(steps)
    // Mobilit-Free fork: only the 82 v1.3 ids retained in the filtered
    // catalogue are covered; the other 1242 are gone by fork design.
    for (const id of V13_IDS.filter(id => exercises.has(id))) expect(ptBR, id).toHaveProperty(id)
  })

  test('enables pt-BR instructions when there is a pack', () => {
    expect(INSTR_LANGS.includes('pt-BR')).toBe(Object.keys(ptBR).length > 0)
  })

  test('contains only known exercises with complete, non-empty step lists', () => {
    for (const [id, steps] of Object.entries(ptBR)) {
      const exercise = exercises.get(id)
      expect(exercise, `unknown exercise ${id}`).toBeDefined()
      // Mobilit-Free fork: pt-BR steps are exercise-specific (4–5), not a
      // step-for-step translation of the generic English fallback.
      expect(steps.length, id).toBeGreaterThanOrEqual(4)
      expect(steps.length, id).toBeLessThanOrEqual(5)
      steps.forEach((step, index) => {
        expect(step.trim(), `${id} step ${index + 1}`).not.toBe('')
        expect(step, `${id} step ${index + 1}`).not.toBe(EN[id][index])
        expect(step, `${id} step ${index + 1}`).not.toMatch(/(?:^|[^\p{L}])(?:the|your|with|from|towards?|repeat|desired|starting|slowly|hold|while|then|back|straight|ground|feet|hands|body|legs|arms|knees|shoulders)(?=$|[^\p{L}])/iu)
        expect(step, `${id} step ${index + 1}`).not.toMatch(/(?:^|[^\p{L}])(?:ginásio|anca|abdómen|gémeos|ecrã|core|banda|piso|omoplata|peso de mão|barra de elevações|pegada por cima|pegada invertida|pegada inversa|bola suíça)(?=$|[^\p{L}])/iu)
        expect(step, `${id} step ${index + 1}`).not.toMatch(/flexion\p{L}*\s+(?:a\s+|o\s+|os\s+|um\s+|uma\s+)?(?:barra|pesos?|halter(?:es)?|mão)(?=$|[^\p{L}])/iu)
      })
    }
  })

  test('does not replace kettlebells with dumbbells', () => {
    for (const exercise of EXDB) {
      if (!ptBR[exercise.id]) continue
      EN[exercise.id].forEach((step, index) => {
        if (/kettlebells?/iu.test(step)) {
          expect(ptBR[exercise.id][index], `${exercise.id} step ${index + 1}`).toMatch(/kettlebells?/iu)
        }
      })
    }
  })

  // Mobilit-Free fork: the reverse-wrist-curl test was deleted — all twelve
  // ids are removed strength exercises and no retained exercise is a reverse
  // wrist curl.
})
