import { describe, expect, it } from 'vitest'
import { migrateAthleticTheme } from './theme-default.js'

describe('athletic dark default migration', () => {
  it('moves a saved light theme (the old default) to athletic once', () => {
    const s = migrateAthleticTheme({ theme: 'light' })
    expect(s.theme).toBe('athletic')
    expect(s.themeAthleticDefault).toBe(true)
  })
  it('never overrides an explicit choice made after the migration', () => {
    const s = migrateAthleticTheme({ theme: 'light', themeAthleticDefault: true })
    expect(s.theme).toBe('light')
  })
  it('leaves dark and system choices alone, still marking the migration done', () => {
    expect(migrateAthleticTheme({ theme: 'dark' }).theme).toBe('dark')
    expect(migrateAthleticTheme({ theme: 'system' }).theme).toBe('system')
    expect(migrateAthleticTheme({ theme: 'dark' }).themeAthleticDefault).toBe(true)
  })
  it('defaults a profile with no theme to athletic', () => {
    expect(migrateAthleticTheme({}).theme).toBe('athletic')
  })
})
