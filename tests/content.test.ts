import { describe, expect, it } from 'vitest'
import { PIECES } from '../src/content/pieces'
import { exercises0 } from '../src/content/p0'
import { exercises1 } from '../src/content/p1'
import { parseTab, problems } from '../src/lib/music'

const playable = [...PIECES, ...exercises0, ...exercises1]
describe('music', () => {
  for (const p of playable) if (p.tab) it(p.title, () => {
    const s = parseTab(p.tab!, p.meter, p.pos)
    expect(problems(s)).toEqual([])
    if ('sections' in p) for (const [, a, b] of p.sections) { expect(a).toBeLessThanOrEqual(b); expect(b).toBeLessThanOrEqual(s.bars) }
  })
})
