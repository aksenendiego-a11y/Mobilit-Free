// Athletic dark (1.5.11): the mobility hero's base gradient is the light
// blue-to-teal wash, hardcoded, so without an athletic override the main card
// stayed light blue over the dark background (Diego's 1.5.10 screenshot).
// The athletic theme must repaint hero, inner cards and plan row deep navy
// with teal/lime accents only.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')
const rule = sel => {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return css.match(new RegExp(`${esc}\\s*\\{([^}]*)\\}`))?.[1] || ''
}
const A = ':root[data-theme="athletic"]'

describe('athletic dark hero and cards', () => {
  it('repaints the hero deep navy, never the light blue wash', () => {
    const hero = rule(`${A} .mobility-hero`)
    expect(hero).toMatch(/#050d1f/)
    expect(hero).toMatch(/#081a38/)
    expect(hero).not.toMatch(/#176aa8|#2478c8|#0e93a8/)
  })
  it('keeps inner stat/shortcut cards dark with a teal hairline', () => {
    expect(css).toMatch(/:root\[data-theme="athletic"\] \.mobility-stat,\s*:root\[data-theme="athletic"\] \.mobility-shortcuts button\{[^}]*rgba\(11,29,56/)
  })
  it('makes the today-plan row a dark card, not white', () => {
    const plan = rule(`${A} .mobility-plan`)
    expect(plan).toMatch(/background:#0b1d38/)
    expect(plan).toMatch(/color:#f4fbff/)
  })
  it('uses teal/lime only as accents on ring, eyebrow and plan icon', () => {
    expect(rule(`${A} .score-ring`)).toMatch(/#2dd4bf/)
    expect(rule(`${A} .mobility-eyebrow`)).toMatch(/#a3e635/)
    expect(rule(`${A} .mobility-plan-icon`)).toMatch(/#a3e635/)
  })
})
