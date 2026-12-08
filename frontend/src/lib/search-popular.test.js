// A muscle search opens on the movements people actually do here, not on the alphabetically
// first entries (Discord, 2026-10-27: "chest" listed stretches first — in this app the
// stretches ARE the catalogue, so "chest" opens on the chest stretches).
import { expect, it } from 'vitest'
import { CATALOGUE, searchExercises } from './exercises.js'

const top = (q, n = 5) => searchExercises(CATALOGUE, q).slice(0, n)

it('"chest" opens on the chest stretches first', () => {
  const first = top('chest', 10)
  expect(first[0].id).toBe('1167')
  expect(first.map(e => e.id)).toContain('7553')
  expect(first.every(e => ['stretching', 'mobility', 'yoga', 'pilates'].includes(e.cat))).toBe(true)
})

it('"back", "biceps" and "shoulders" lead with staples', () => {
  expect(top('back', 8).map(e => e.id)).toEqual(expect.arrayContaining(['1362']))
  expect(top('biceps', 8).map(e => e.id)).toEqual(expect.arrayContaining(['2764']))
  expect(top('shoulders', 8).map(e => e.id)).toEqual(expect.arrayContaining(['0669']))
})

it('asking for a stretch still gets stretches first', () => {
  const first = top('chest stretch', 3)
  expect(first.every(e => /stretch/.test(e.n))).toBe(true)
})

it('a named movement is unchanged: "downward dog" still starts with downward facing dog', () => {
  expect(top('downward dog', 1)[0].id).toBe('3469')
  expect(top('jefferson curl', 1)[0].id).toBe('10857')
})

// Discord, 2026-11-04: "plank" opened on jack plank and plank jack; the front plank sat sixth.
// In this catalogue the only plank is the front plank to downward dog.
it('a bare word that means one exercise opens on it: plank, row, downward dog', () => {
  expect(top('plank', 1)[0].id).toBe('4500')
  expect(top('planks', 1)[0].id).toBe('4500')
  expect(top('row', 1)[0].id).toBe('4392')
  expect(top('downward dog', 1)[0].id).toBe('3469')
  // A more precise search still gets what it says.
  expect(top('squat mobility', 1)[0].id).toBe('2988')
})
