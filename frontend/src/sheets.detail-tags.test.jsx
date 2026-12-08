// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { detailTags } from './sheets.jsx'
import { exOr } from './lib/exercises.js'

// QA 10-06: the bench press showed "Chest" twice on its detail page, once as the body part and
// once as the main muscle. Order (user): equipment first, then the body part and the muscles.
describe('the exercise detail tags', () => {
  const tagsOf = id => detailTags(exOr(id))
  const labels = id => tagsOf(id).map(x => x.label.toLowerCase())

  it('lead with the equipment, then say Chest once as the body part (acc)', () => {
    // Mobilit-Free fork: 0025 (barbell bench press) was removed; the stand-in is a retained
    // chest exercise (above head chest stretch), whose body-part tag folds the same
    // percentage in (chest 71% here, chest 56% on the bench).
    const tags = tagsOf('1777')
    expect(tags[0]).toMatchObject({ icon: 'kettlebell', label: 'body weight' })
    expect(tags[1]).toMatchObject({ acc: true })
    expect(labels('1777').filter(x => x === 'chest 71%')).toHaveLength(1)
    expect(new Set(labels('1777')).size).toBe(tags.length)
  })

  it('never repeat a word across the whole catalogue, and keep at most three helpers', () => {
    // Mobilit-Free fork: the six subjects were removed strength exercises; the stand-ins
    // are retained exercises across equipment and body parts.
    for (const id of ['10857', '7329', '3244', '1777', '2993', '1952']) {
      const tags = detailTags(exOr(id))
      const l = tags.map(x => x.label.toLowerCase())
      expect(new Set(l).size, id).toBe(l.length)
      expect(tags.filter(x => !x.icon && !x.acc).length, id).toBeLessThanOrEqual(3)
    }
  })
})
