// Mobilit-Free: .skip tests asserted removed strength config/history.
// @vitest-environment happy-dom
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { EXDB, registerCustom } from './lib/exercises.js'
import { useStore } from './store/useStore.js'
import { useUI } from './store/useUI.js'
import { exConfigSheet } from './sheets.jsx'
import { exLine } from './lib/history.js'

// Back-off sets (lib/backoff.js): a switch under the progression Step, saved as `backoff: true`.
// Mobilit-Free fork: 0025 (barbell bench press) was removed; the stand-in is the retained
// barbell exercise in this catalogue (barbell jefferson curl).
const ex = EXDB.find(e => e.id === '10857')
// Mobilit-Free fork: 0009 (assisted chest dip) was removed, and no retained exercise is an
// assistance machine (assisted = eq 'leverage machine' + 'assist(ed)' in the name), so the
// subject is a custom exercise with the same shape — the way the app itself represents a
// user's own assisted exercise. It is registered here and kept in S.customEx.
const ASSISTED_DIP = { id: '0009', n: 'assisted chest dip (kneeling)', bp: 'chest', eq: 'leverage machine', tg: 'pectorals', custom: true }
registerCustom([ASSISTED_DIP])
const assisted = ASSISTED_DIP
const mounted = []

function render(sheet) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  mounted.push([root, host])
  act(() => root.render(sheet.render(() => useUI.getState().closeSheet(sheet.id))))
  return host
}
const backoffRow = host => [...host.querySelectorAll('.lrow')].find(r => r.querySelector('.lrow-t')?.textContent === 'Back-off sets')
const toggle = host => backoffRow(host).querySelector('button, [role=switch], input[type=checkbox]').click()
const save = host => [...host.querySelectorAll('button')].find(b => b.textContent.trim() === 'Save').click()
const open = (cfg, onSave) => {
  exConfigSheet(ex, { sets: 3, reps: 6, weight: 26, mode: 'reps', inc: 2, ...cfg }, onSave)
  return render(useUI.getState().sheets.at(-1))
}

describe('exercise settings: back-off sets', () => {
  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    useUI.setState({ sheets: [] })
    useStore.setState(s => ({ S: { ...s.S, unit: 'kg', customEx: [ASSISTED_DIP] } }))
    document.body.innerHTML = ''
  })
  afterEach(() => { act(() => { mounted.splice(0).forEach(([root, host]) => { root.unmount(); host.remove() }) }) })

  it.skip('is off by default and saves no field, so the plan keeps its shape', () => {
    const onSave = vi.fn()
    const host = open({}, onSave)
    expect(backoffRow(host)).toBeTruthy()
    expect(host.textContent).toContain('All sets at the same weight.')
    act(() => save(host))
    expect('backoff' in onSave.mock.calls[0][0]).toBe(false)
  })

  it.skip('switched on, previews the sets and saves the flag', () => {
    const onSave = vi.fn()
    const host = open({}, onSave)
    act(() => toggle(host))
    expect(host.textContent).toContain('Sets open at 26 → 24 → 22 kg.')
    act(() => save(host))
    const saved = onSave.mock.calls[0][0]
    expect(saved.backoff).toBe(true)
    expect(saved.inc).toBe(2)
    expect(exLine({ id: ex.id, ...saved }, 'kg')).toBe('3 × 6 · 26 → 24 → 22 kg')
  })

  it.skip('switched off again, drops the flag', () => {
    const onSave = vi.fn()
    const host = open({ backoff: true }, onSave)
    act(() => toggle(host))
    act(() => save(host))
    expect('backoff' in onSave.mock.calls[0][0]).toBe(false)
  })

  it('is not offered on an assistance machine', () => {
    exConfigSheet(assisted, { sets: 3, reps: 6, weight: 30, mode: 'reps' }, vi.fn())
    expect(backoffRow(render(useUI.getState().sheets.at(-1)))).toBeUndefined()
  })

  it('is not offered for pyramid sets', () => {
    const host = open({ pyramid: [12, 10, 8] }, vi.fn())
    expect(backoffRow(host)).toBeUndefined()
  })
})
