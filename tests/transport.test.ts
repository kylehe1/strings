import { expect, it } from 'vitest'
import { Segments } from '../src/lib/transport'

it('keeps time continuous through tempo changes', () => {
  const s = new Segments(10, 0, 120)
  expect(s.time(4)).toBe(12)
  s.change(4, 60)
  expect(s.time(4)).toBe(12); expect(s.time(6)).toBe(14); expect(s.time(2)).toBe(11)
  for (const b of [0.5, 3.9, 4, 7.25]) expect(s.beat(s.time(b))).toBeCloseTo(b, 9)
})
it('does not drift over a long session', () => {
  const s = new Segments(0, 0, 97)
  expect(s.time(97 * 60)).toBeCloseTo(3600, 6)
})
