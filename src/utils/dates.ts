import type { WeekdayIndex } from '../types'

export const WEEKDAY_SHORT: readonly string[] = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
]

export const WEEKDAY_LONG: readonly string[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

export const WEEKDAY_LETTER: readonly string[] = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

export const ALL_WEEKDAYS: readonly WeekdayIndex[] = [0, 1, 2, 3, 4, 5, 6]

export const MONTH_NAMES: readonly string[] = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export const MONTH_SHORT: readonly string[] = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

/** Formats a Date object as local YYYY-MM-DD (never UTC) */
export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getTodayKey(): string {
  return toLocalDateKey(new Date())
}

/** Parses YYYY-MM-DD at local noon to stay immune to DST midnight shifts */
export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0)
}

/** Converts JS Date (Sun=0..Sat=6) into Mon=0..Sun=6 */
export function getWeekdayIndex(date: Date): WeekdayIndex {
  return ((date.getDay() + 6) % 7) as WeekdayIndex
}

export function getWeekdayFromKey(dateKey: string): WeekdayIndex {
  return getWeekdayIndex(parseLocalDateKey(dateKey))
}

export function addDays(dateKey: string, delta: number): string {
  const dt = parseLocalDateKey(dateKey)
  dt.setDate(dt.getDate() + delta)
  return toLocalDateKey(dt)
}

/**
 * Returns local date keys strictly between startKey and endKey (exclusive).
 * Capped at maxDays to protect storage if the app was unused for a very long time.
 */
export function getSkippedDateKeys(
  startKey: string,
  endKey: string,
  maxDays = 60
): string[] {
  if (!startKey || startKey >= endKey) return []
  const result: string[] = []
  let cursor = addDays(startKey, 1)
  let count = 0
  while (cursor < endKey && count < maxDays) {
    result.push(cursor)
    cursor = addDays(cursor, 1)
    count += 1
  }
  return result
}

/** Returns Mon..Sun local date keys for the ISO week containing referenceKey */
export function getWeekDateKeys(referenceKey: string): string[] {
  const weekday = getWeekdayFromKey(referenceKey)
  const monday = addDays(referenceKey, -weekday)
  return ALL_WEEKDAYS.map((offset) => addDays(monday, offset))
}

export interface CalendarCell {
  dateKey: string
  dayNumber: number
  inMonth: boolean
}

/** Builds a Mon–Sun aligned month grid (35 or 42 cells) */
export function getMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1, 12, 0, 0, 0)
  const leadingBlanks = getWeekdayIndex(firstOfMonth) // 0=Mon..6=Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0, 12, 0, 0, 0).getDate()
  const totalCells = leadingBlanks + daysInMonth <= 35 ? 35 : 42

  const cells: CalendarCell[] = []
  const gridStart = new Date(year, monthIndex, 1 - leadingBlanks, 12, 0, 0, 0)

  for (let i = 0; i < totalCells; i += 1) {
    const dt = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i,
      12,
      0,
      0,
      0
    )
    cells.push({
      dateKey: toLocalDateKey(dt),
      dayNumber: dt.getDate(),
      inMonth: dt.getMonth() === monthIndex && dt.getFullYear() === year,
    })
  }
  return cells
}

export function formatReadableDate(dateKey: string): string {
  const dt = parseLocalDateKey(dateKey)
  const month = MONTH_SHORT[dt.getMonth()]
  return `${month} ${dt.getDate()}, ${dt.getFullYear()}`
}

export function formatFullDateWithWeekday(dateKey: string): string {
  const dt = parseLocalDateKey(dateKey)
  const weekday = WEEKDAY_LONG[getWeekdayIndex(dt)]
  const month = MONTH_NAMES[dt.getMonth()]
  return `${weekday}, ${month} ${dt.getDate()}, ${dt.getFullYear()}`
}

/** Milliseconds remaining until the next local midnight (+1.2s safety margin) */
export function msUntilNextLocalMidnight(): number {
  const now = new Date()
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    1,
    200
  )
  return Math.max(2000, nextMidnight.getTime() - now.getTime())
}

export function isValidDateKey(value: unknown): value is string {
  if (typeof value !== 'string') return false
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const dt = parseLocalDateKey(value)
  return toLocalDateKey(dt) === value
}
