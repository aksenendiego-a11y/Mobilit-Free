// @vitest-environment happy-dom
// The chooser is where a starter plan can quietly do the wrong thing: overwrite a weekday
// without asking, ask when there was nothing to overwrite, or apply a plan the user cancelled.
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createRoot } from 'react-dom/client'
import { useStore } from './store/useStore.js'
import { useUI } from './store/useUI.js'
import { loadStarterPlan, starterPlanSheet } from './sheets.jsx'

const mounted = []

const S = () => useStore.getState().S
// S.week[day] is a routine-id list now; the starter plan writes a one-element list per day.
const nameOn = day => S().routines.find(r => r.id === [].concat(S().week[day] ?? [])[0])?.name

// Renders whatever sheet is on top and returns its host element.
function renderTop() {
  const sheet = useUI.getState().sheets.at(-1)
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  mounted.push(root)
  act(() => root.render(sheet.render(() => useUI.getState().closeSheet(sheet.id))))
  return host
}

const rowFor = (host, name) => [...host.querySelectorAll('.item')].find(el => el.querySelector('.tt')?.textContent === name)
const buttonFor = (host, label) => [...host.querySelectorAll('button')].find(b => b.textContent === label)

// Opens the chooser and taps one of its rows.
function choose(name) {
  starterPlanSheet()
  const host = renderTop()
  act(() => { rowFor(host, name).click() })
}

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  useUI.setState({ sheets: [], toastMsg: '' })
  useStore.setState(s => ({
    S: { ...s.S, routines: [{ id: 'mine', name: 'My routine', emoji: 'star', ex: [] }], week: {}, active: null, equipProfiles: [], activeEquipId: null, equipFilterOn: false },
  }))
  document.body.innerHTML = ''
})

afterEach(() => {
  act(() => { mounted.splice(0).forEach(root => root.unmount()) })
})

describe('starter plan chooser', () => {
  it('lists every plan with its day count', () => {
    starterPlanSheet()
    const host = renderTop()
    expect([...host.querySelectorAll('.item .tt')].map(el => el.textContent))
      .toEqual(['Mobility', 'Stretching', 'Yoga and Pilates'])
    expect(rowFor(host, 'Stretching').querySelector('.ss').textContent).toContain('3 days per week')
    // There is no away group in the mobility fork: every plan is equipment-free.
    expect(rowFor(host, 'Yoga and Pilates').querySelector('.ss').textContent).toContain('3 days per week')
  })

  it('loads straight away when the plan’s weekdays are free, without asking', () => {
    useStore.setState(s => ({ S: { ...s.S, week: { 0: ['mine'], 1: ['mine'] } } }))
    choose('Stretching')

    expect(useUI.getState().sheets).toHaveLength(0)   // no confirmation was raised
    expect(nameOn(2)).toBe('Upper stretch')
    expect(nameOn(4)).toBe('Lower stretch')
    expect(nameOn(6)).toBe('Full-body stretch')
    expect(S().week[0]).toEqual(['mine'])             // untouched weekdays stay put
    expect(S().week[1]).toEqual(['mine'])
    expect(S().routines[0].name).toBe('My routine')   // and nothing is deleted
    expect(useUI.getState().toastMsg).toBe('Stretching loaded')
  })

  it('loading the same plan twice reuses its routines instead of duplicating them', () => {
    expect(loadStarterPlan('stretching')).toBe(true)
    const ids = S().routines.map(r => r.id)
    const week = structuredClone(S().week)
    expect(loadStarterPlan('stretching')).toBe(true)
    expect(S().routines.map(r => r.id)).toEqual(ids)
    expect(S().routines.filter(r => r.name === 'Upper stretch')).toHaveLength(1)
    expect(S().week).toEqual(week)
  })

  it('asks first when a weekday the plan wants is already taken', () => {
    useStore.setState(s => ({ S: { ...s.S, week: { 3: ['mine'] } } }))
    choose('Mobility')

    const confirm = renderTop()
    expect(confirm.querySelector('h3').textContent).toBe('Load Mobility?')
    expect(confirm.textContent).toContain('Monday, Wednesday and Friday')
    expect(S().week[3]).toEqual(['mine'])                  // nothing applied yet
    expect(S().routines).toHaveLength(1)

    act(() => { buttonFor(confirm, 'Load plan').click() })
    expect(nameOn(1)).toBe('Upper mobility')
    expect(nameOn(3)).toBe('Lower mobility')
    expect(nameOn(5)).toBe('Full-body mobility')
  })

  it('leaves everything alone when the confirmation is cancelled', () => {
    useStore.setState(s => ({ S: { ...s.S, week: { 1: ['mine'] } } }))
    const before = structuredClone(S())
    choose('Yoga and Pilates')

    const confirm = renderTop()
    act(() => { buttonFor(confirm, 'Cancel').click() })
    expect(S()).toEqual(before)
    expect(useUI.getState().toastMsg).toBe('')
  })

  it('does not ask when only weekdays outside the plan are occupied', () => {
    useStore.setState(s => ({ S: { ...s.S, week: { 2: ['mine'], 4: ['mine'] } } }))   // Tue + Thu
    choose('Mobility')                                                           // wants Mon/Wed/Fri
    expect(useUI.getState().sheets).toHaveLength(0)
    expect(nameOn(1)).toBe('Upper mobility')
  })
})

describe('starter plan chooser, fitted to equipment', () => {
  const home = { id: 'home', name: 'Home', equipment: ['dumbbell'] }
  const chip = (host, label) => [...host.querySelectorAll('.chip')].find(b => b.textContent === label)
  const exIds = () => S().routines.slice(1).flatMap(r => r.ex.map(e => e.id))

  it('points to Settings when there is no profile, and offers no chips', () => {
    starterPlanSheet()
    const host = renderTop()
    expect(host.querySelector('.chip')).toBeNull()
    expect(host.textContent).toContain('Add an equipment profile in Settings')
  })

  it('loads the plan as written unless a profile is picked', () => {
    useStore.setState(s => ({ S: { ...s.S, equipProfiles: [home], activeEquipId: 'home', equipFilterOn: false } }))
    starterPlanSheet()
    const host = renderTop()
    expect(chip(host, 'As written').className).toContain('on')
    act(() => { rowFor(host, 'Mobility').click() })
    expect(exIds()).toContain('0256')   // elbow arm circles, body weight, as written
  })

  it('starts on the profile the library is filtered by, and fits the plan to it', () => {
    useStore.setState(s => ({ S: { ...s.S, equipProfiles: [home], activeEquipId: 'home', equipFilterOn: true } }))
    starterPlanSheet()
    const host = renderTop()
    expect(chip(host, 'Home').className).toContain('on')
    act(() => { rowFor(host, 'Mobility').click() })
    expect(exIds()).not.toContain('0025')
    expect(useUI.getState().toastMsg).toMatch(/^Mobility loaded, fitted to "Home": 0 swapped, 0 dropped$/)
  })

  it('lets you pick a profile by hand', () => {
    useStore.setState(s => ({ S: { ...s.S, equipProfiles: [home], activeEquipId: '', equipFilterOn: false } }))
    starterPlanSheet()
    const host = renderTop()
    act(() => { chip(host, 'Home').click() })
    act(() => { rowFor(host, 'Stretching').click() })
    expect(exIds()).not.toContain('0043')   // no barbell squat on a dumbbell-only profile
  })

  it('fitting changes nothing here: a fitted plan reuses the same routines', () => {
    loadStarterPlan('mobility')
    loadStarterPlan('mobility', { id: 'home', name: 'Home', equipment: ['dumbbell'] })
    const uppers = S().routines.filter(r => r.name === 'Upper mobility')
    expect(uppers).toHaveLength(1)
    expect(uppers[0].ex.map(e => e.id)).toEqual(S().routines.filter(r => r.name === 'Upper mobility')[0].ex.map(e => e.id))
  })

  it('still reuses the routines when the same fitted plan is loaded twice', () => {
    const home = { id: 'home', name: 'Home', equipment: ['dumbbell'] }
    loadStarterPlan('mobility', home)
    loadStarterPlan('mobility', home)
    expect(S().routines.filter(r => r.name === 'Upper mobility')).toHaveLength(1)
  })
})

describe('loadStarterPlan', () => {
  it('two different plans add independent routines', () => {
    loadStarterPlan('mobility')
    const first = S().routines.slice(1).map(r => r.id)
    loadStarterPlan('stretching')
    const second = S().routines.slice(4).map(r => r.id)
    expect(S().routines).toHaveLength(7)
    expect(new Set([...first, ...second]).size).toBe(6)
  })

  it('refuses a plan it does not know and changes nothing', () => {
    const before = structuredClone(S())
    expect(loadStarterPlan('nope')).toBe(false)
    expect(loadStarterPlan(undefined)).toBe(false)
    expect(S()).toEqual(before)
    expect(useUI.getState().toastMsg).toBe('')
  })
})
