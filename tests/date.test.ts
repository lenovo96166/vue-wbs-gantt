import { describe, expect, it } from 'vitest'
import {
  addBusinessDays,
  addDays,
  businessDaysInclusive,
  daysBetween,
  formatDisplayDate,
  formatMonthLabel,
  formatShortDate,
  parseISODate,
  toISODate,
  weekdayLabel,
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

  it('formats calendar labels for Chinese and English interfaces', () => {
    expect(formatDisplayDate('2026-12-18', 'zh-CN')).toBe('2026年12月18日')
    expect(formatDisplayDate('2026-12-18', 'en-US')).toBe('Dec 18, 2026')
    expect(formatShortDate('2026-12-18', 'zh-CN')).toBe('12月18日')
    expect(formatShortDate('2026-12-18', 'en-US')).toBe('Dec 18')
    expect(formatMonthLabel('2026-12', 'zh-CN')).toBe('2026年12月')
    expect(formatMonthLabel('2026-12', 'en-US')).toBe('Dec 2026')
    expect(weekdayLabel('2026-12-18', 'zh-CN')).toBe('周五')
    expect(weekdayLabel('2026-12-18', 'en-US')).toBe('Fri')
  })
})
