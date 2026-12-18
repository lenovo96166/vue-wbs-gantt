import { describe, expect, it } from 'vitest'
import {
  addBusinessDays,
  addDays,
  businessDaysInclusive,
  daysBetween,
  parseISODate,
  toISODate,
} from '../src/utils/date'

describe('date utilities', () => {
  it('uses local calendar dates without UTC day shifts', () => {
    expect(toISODate(parseISODate('2026-12-18'))).toBe('2026-12-18')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(daysBetween('2026-12-18', '2027-01-02')).toBe(15)
  })

  it('counts business days inclusively', () => {
    expect(businessDaysInclusive('2026-12-18', '2026-12-21')).toBe(2)
    expect(businessDaysInclusive('2026-12-19', '2026-12-20')).toBe(0)
    expect(addBusinessDays('2026-12-18', 2)).toBe('2026-12-22')
  })
})
