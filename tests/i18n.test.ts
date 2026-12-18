import { describe, expect, it } from 'vitest'
import { GANTT_MESSAGES, formatMessage, localizeLabel } from '../src/i18n'

function keysOf(value: unknown, prefix = ''): string[] {
  if (!value || typeof value !== 'object') return [prefix]
  return Object.entries(value).flatMap(([key, child]) => keysOf(child, prefix ? `${prefix}.${key}` : key))
}

describe('interface messages', () => {
  it('keeps the same message structure for both locales', () => {
    expect(keysOf(GANTT_MESSAGES['en-US'])).toEqual(keysOf(GANTT_MESSAGES['zh-CN']))
  })

  it('interpolates params and leaves unknown placeholders intact', () => {
    expect(formatMessage('Task "{name}" saved', { name: 'Gantt' })).toBe('Task "Gantt" saved')
    expect(formatMessage('Imported {count} tasks and {missing}', { count: 3 })).toBe('Imported 3 tasks and {missing}')
  })

  it('localizes known domain values and falls back to original data', () => {
    expect(localizeLabel(GANTT_MESSAGES['en-US'].enums.taskTypes, '技术评审')).toBe('Technical Review')
    expect(localizeLabel(GANTT_MESSAGES['en-US'].enums.taskTypes, 'Custom Type')).toBe('Custom Type')
  })
})
