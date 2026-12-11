// @vitest-environment happy-dom
import { act } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useStore } from './store/useStore.js'
import { useUI } from './store/useUI.js'
import { startFlow } from './sheets.jsx'

// Free Mobility never asks for a weigh-in before a workout (mobility, not
// weight loss — approved preview, 2026-12-11): Start begins the session at
// once, whatever a legacy profile stored in S.weighIn.

describe('no weigh-in before a workout', () => {
  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    useUI.setState({ sheets: [], toasts: [] })
    useStore.setState(s => ({ S: { ...s.S, active: null, routines: [], workouts: [], bodyweight: [], weighIn: true } }))
  })

  it('legacy weighIn on: Start begins the session at once, no sheet', () => {
    act(() => startFlow([]))
    expect(useUI.getState().sheets).toHaveLength(0)
    expect(useStore.getState().S.active).not.toBeNull()
    expect(useStore.getState().S.active.bw).toBeNull()
  })

  it('a profile written before the setting existed also starts at once', () => {
    useStore.setState(s => { const S = { ...s.S }; delete S.weighIn; return { S } })
    act(() => startFlow([]))
    expect(useUI.getState().sheets).toHaveLength(0)
    expect(useStore.getState().S.active).not.toBeNull()
  })

  it('off: Start begins the session at once, with no sheet and no body weight', () => {
    useStore.setState(s => ({ S: { ...s.S, weighIn: false } }))
    act(() => startFlow([]))
    expect(useUI.getState().sheets).toHaveLength(0)
    const { active } = useStore.getState().S
    expect(active).not.toBeNull()
    expect(active.bw).toBeNull()
    expect(active.routineIds).toEqual([])
  })
})
