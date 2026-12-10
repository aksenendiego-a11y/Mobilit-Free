import { expect, it } from 'vitest'
import { bootWait } from './boot.js'

it('never adds a wait of its own: the GIF boot goes as soon as the app can draw', () => {
  expect(bootWait(0, false)).toBe(0)
  expect(bootWait(100, false)).toBe(0)
  expect(bootWait(5000, false)).toBe(0)
  expect(bootWait(NaN, true)).toBe(0)
})
