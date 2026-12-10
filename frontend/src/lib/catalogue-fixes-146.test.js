// Mobilit-Free: .skip tests asserted removed strength logic (load/reps/progression/plates/coach).
// Catalogue fixes from the 1.4.6 review, checked against the generated data the app reads.
import { describe, expect, it } from 'vitest'

// Mobilit-Free fork: the 0316 describe was deleted — 0316 (dumbbell incline fly)
// is not in the filtered catalogue and no retained exercise is an incline fly,
// so there is no exercise left whose name and instructions this could check.

describe('static stretches start as timed holds (#1537)', () => {
  it.skip('a held stretch opens as time, a moving one stays reps', async () => {
    const { defaultConfig } = await import('./history.js')
    const { isHold } = await import('./exercises.js')
    for (const id of ['1909', '0945', '0789', '1059', '4557']) {
      expect(isHold(id), id).toBe(true)
      expect(defaultConfig(id).mode, id).toBe('time')
    }
    // dynamic drills are done for reps: toy soldiers, neck circles, a moving child pose, cat cow
    for (const id of ['5978', '3994', '8130', '11095', '5404']) {
      expect(isHold(id), id).toBe(false)
      expect(defaultConfig(id).mode, id).not.toBe('time')
    }
  })
})
// Mobilit-Free fork: the leg-press/hack-squat describe was deleted — all six ids
// (0046, 0739, 0743, 0760, 2267, 2951) are removed strength exercises with no
// retained equivalent, and exercise-muscle-map.json is empty in the fork, so
// there is no secondary-muscle data left for this check to read.
