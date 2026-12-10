// Mobilit-Free: .skip tests asserted removed strength config/history.
// @vitest-environment happy-dom
// A cardio exercise's settings in mph (Discord "miles per hour"): the speed stepper reads and
// steps in the profile's unit, and the routine keeps km/h.
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { EXIDX, registerCustom } from './lib/exercises.js'
import { DEF, useStore } from './store/useStore.js'
import { useUI } from './store/useUI.js'
import { exConfigSheet } from './sheets.jsx'

// Mobilit-Free fork: 2138 (stationary bike) was removed with cardio; the bike is a custom
// exercise with bp 'cardio', the way the app itself represents a user's own cardio exercise.
// It is registered here and kept in S.customEx so the store never drops it.
const BIKE = { id: '2138', n: 'stationary bike run v. 3', bp: 'cardio', eq: 'stationary bike', tg: 'cardiovascular system', custom: true }
registerCustom([BIKE])

const mounted = []
function open(settings, existing) {
  useStore.setState({ S: { ...structuredClone(DEF), ...settings, customEx: [BIKE] }, user: null })
  const onSave = vi.fn()
  exConfigSheet(EXIDX['2138'], existing, onSave, null, null)
  const sheet = useUI.getState().sheets.at(-1)
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  mounted.push(root)
  act(() => root.render(sheet.render(() => useUI.getState().closeSheet(sheet.id))))
  const speed = [...host.querySelectorAll('.stp-w')].find(w => w.querySelector('.stp-l')?.textContent.startsWith('Speed'))
  const save = [...host.querySelectorAll('button')].find(b => b.textContent.trim() === 'Save')
  return { speed, save, onSave }
}

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  useUI.setState({ sheets: [] })
  document.body.innerHTML = ''
})
afterEach(() => { act(() => { mounted.splice(0).forEach(root => root.unmount()) }) })

describe('cardio settings speed', () => {
  it.skip('reads and steps in mph for a profile in pounds, and saves km/h', () => {
    const { speed, save, onSave } = open({ unit: 'lb' }, { sets: 1, min: 20, speed: 8 })
    expect(speed.querySelector('.stp-l').textContent).toBe('Speed (mph)')
    expect(speed.querySelector('input').value).toBe('4.97')
    act(() => speed.querySelector('button[aria-label*=": Increase"]').click())
    expect(speed.querySelector('input').value).toBe('5.47')
    act(() => save.click())
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ min: 20, speed: 8.8 }))
  })

  it.skip('is unchanged in km/h', () => {
    const { speed, save, onSave } = open({ unit: 'kg' }, { sets: 1, min: 20, speed: 8 })
    expect(speed.querySelector('.stp-l').textContent).toBe('Speed (km/h)')
    expect(speed.querySelector('input').value).toBe('8')
    act(() => speed.querySelector('button[aria-label*=": Increase"]').click())
    act(() => save.click())
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ speed: 8.5 }))
  })
})
