const DAY_MS = 24 * 60 * 60 * 1000

export function parseISODate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, (month || 1) - 1, day || 1)
}

export function toISODate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function todayISO(): string {
  return toISODate(new Date())
}

export function addDays(value: string | Date, amount: number): string {
  const date = typeof value === 'string' ? parseISODate(value) : new Date(value)
  date.setDate(date.getDate() + amount)
  return toISODate(date)
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parseISODate(to).getTime() - parseISODate(from).getTime()) / DAY_MS)
}

export function inclusiveDays(from: string, to: string): number {
  return Math.max(1, daysBetween(from, to) + 1)
}

export function minDate(a: string, b: string): string {
  return a <= b ? a : b
}

export function maxDate(a: string, b: string): string {
  return a >= b ? a : b
}

export function isWeekend(value: string | Date): boolean {
  const date = typeof value === 'string' ? parseISODate(value) : value
  const day = date.getDay()
  return day === 0 || day === 6
}

export function businessDaysInclusive(from: string, to: string): number {
  if (from > to) return 0
  const cursor = parseISODate(from)
  const end = parseISODate(to)
  let count = 0
  while (cursor.getTime() <= end.getTime()) {
    if (!isWeekend(cursor)) count += 1
    cursor.setDate(cursor.getDate() + 1)
  }
  return count
}

export function formatChineseDate(value: string): string {
  if (!value) return '—'
  const [year, month, day] = value.split('-').map(Number)
  return `${year}年${month}月${day}日`
}

export function formatShortDate(value: string): string {
  if (!value) return '—'
  const [, month, day] = value.split('-').map(Number)
  return `${month}月${day}日`
}

export function formatMonthLabel(value: string): string {
  const [year, month] = value.split('-').map(Number)
  return `${year}年${month}月`
}

export function weekdayShort(value: string): string {
  return ['日', '一', '二', '三', '四', '五', '六'][parseISODate(value).getDay()]
}

export function clampDays(from: string, to: string, minimum: string, maximum?: string): string {
  if (to < minimum) return addDays(to, daysBetween(to, minimum))
  if (maximum && to > maximum) return addDays(to, daysBetween(maximum, to) * -1)
  return to
}

export function eachDate(from: string, to: string): string[] {
  const result: string[] = []
  if (from > to) return result
  let cursor = from
  while (cursor <= to) {
    result.push(cursor)
    cursor = addDays(cursor, 1)
  }
  return result
}

export function addBusinessDays(value: string, amount: number): string {
  let cursor = value
  let remaining = Math.abs(amount)
  const direction = amount >= 0 ? 1 : -1
  while (remaining > 0) {
    cursor = addDays(cursor, direction)
    if (!isWeekend(cursor)) remaining -= 1
  }
  return cursor
}
