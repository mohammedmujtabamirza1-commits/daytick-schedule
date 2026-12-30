import type {
  AppData,
  DayRecord,
  DayStatus,
  DayTaskSnapshot,
  ThemeMode,
  WeekdayIndex,
  WeeklyTask,
} from '../types'
import {
  addDays,
  getSkippedDateKeys,
  getTodayKey,
  getWeekdayFromKey,
  isValidDateKey,
} from './dates'

export const STORAGE_KEY = 'daytick_app_data_v1'

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

export function sortWeeklyTasks(tasks: WeeklyTask[]): WeeklyTask[] {
  return [...tasks].sort((a, b) => a.order - b.order)
}

/** Generates a fresh unchecked snapshot for any given local dateKey */
export function createSnapshotForDate(
  dateKey: string,
  weeklyTasks: WeeklyTask[]
): DayRecord {
  const weekday = getWeekdayFromKey(dateKey)
  const scheduled = sortWeeklyTasks(weeklyTasks).filter((task) =>
    task.days.includes(weekday)
  )

  const tasks: DayTaskSnapshot[] = scheduled.map((task, idx) => ({
    id: `tpl_${task.id}`,
    templateId: task.id,
    title: task.title,
    targetCount: Math.max(1, task.targetCount),
    completedCount: 0,
    isOneOff: false,
    order: idx,
  }))

  return {
    date: dateKey,
    weekday,
    tasks,
    isRestDayDone: false,
    updatedAt: new Date().toISOString(),
  }
}

/**
 * Syncs ONLY today's active record when the weekly schedule changes.
 * Preserves today's existing tick/counter progress and today's one-off tasks.
 * Past dates are NEVER passed into this function so history remains immutable.
 */
export function syncTodayWithSchedule(
  todayRecord: DayRecord,
  weeklyTasks: WeeklyTask[]
): DayRecord {
  const weekday = todayRecord.weekday
  const scheduled = sortWeeklyTasks(weeklyTasks).filter((task) =>
    task.days.includes(weekday)
  )

  const existingByTemplate = new Map<string, DayTaskSnapshot>()
  const oneOffTasks: DayTaskSnapshot[] = []

  for (const item of todayRecord.tasks) {
    if (item.isOneOff || !item.templateId) {
      oneOffTasks.push(item)
    } else {
      existingByTemplate.set(item.templateId, item)
    }
  }

  const syncedScheduled: DayTaskSnapshot[] = scheduled.map((tpl, idx) => {
    const prev = existingByTemplate.get(tpl.id)
    const targetCount = Math.max(1, tpl.targetCount)
    return {
      id: prev?.id ?? `tpl_${tpl.id}`,
      templateId: tpl.id,
      title: tpl.title,
      targetCount,
      completedCount: prev ? Math.min(prev.completedCount, targetCount) : 0,
      isOneOff: false,
      order: idx,
    }
  })

  const mergedOneOffs = oneOffTasks.map((item, idx) => ({
    ...item,
    order: syncedScheduled.length + idx,
  }))

  const allTasks = [...syncedScheduled, ...mergedOneOffs]

  return {
    ...todayRecord,
    tasks: allTasks,
    isRestDayDone: allTasks.length > 0 ? false : Boolean(todayRecord.isRestDayDone),
    updatedAt: new Date().toISOString(),
  }
}

/**
 * Reconciles midnight rollovers and multi-day gaps cleanly:
 * - Backfills any skipped days between lastActiveDate and today with unchecked snapshots
 *   so editing the weekly schedule later never rewrites missed or rest days.
 * - Ensures today has an active DayRecord generated from the weekly schedule.
 * - Never modifies existing past DayRecords.
 */
export function reconcileDateRollover(
  data: AppData,
  currentTodayKey: string = getTodayKey()
): AppData {
  const nextHistory: Record<string, DayRecord> = { ...data.history }
  let changed = false

  if (data.lastActiveDate && data.lastActiveDate < currentTodayKey) {
    const skippedKeys = getSkippedDateKeys(data.lastActiveDate, currentTodayKey, 60)
    for (const skippedKey of skippedKeys) {
      if (!nextHistory[skippedKey]) {
        nextHistory[skippedKey] = createSnapshotForDate(skippedKey, data.weeklyTasks)
        changed = true
      }
    }
  }

  if (!nextHistory[currentTodayKey]) {
    nextHistory[currentTodayKey] = createSnapshotForDate(
      currentTodayKey,
      data.weeklyTasks
    )
    changed = true
  }

  if (data.lastActiveDate !== currentTodayKey) {
    changed = true
  }

  if (!changed) return data

  return {
    ...data,
    history: nextHistory,
    lastActiveDate: currentTodayKey,
  }
}

export function getDayProgress(record: DayRecord | undefined): {
  completedTasks: number
  totalTasks: number
  isDayComplete: boolean
  hasAnyProgress: boolean
} {
  if (!record || record.tasks.length === 0) {
    return {
      completedTasks: 0,
      totalTasks: 0,
      isDayComplete: false,
      hasAnyProgress: false,
    }
  }

  let completedTasks = 0
  let hasAnyProgress = false

  for (const task of record.tasks) {
    if (task.completedCount > 0) hasAnyProgress = true
    if (task.completedCount >= task.targetCount) completedTasks += 1
  }

  return {
    completedTasks,
    totalTasks: record.tasks.length,
    isDayComplete: completedTasks === record.tasks.length,
    hasAnyProgress,
  }
}

export function getDayStatus(record: DayRecord | undefined): DayStatus {
  if (!record) return 'empty'
  if (record.tasks.length === 0) {
    return record.isRestDayDone ? 'rest_done' : 'rest'
  }
  const { isDayComplete, hasAnyProgress } = getDayProgress(record)
  if (isDayComplete) return 'complete'
  if (hasAnyProgress) return 'partial'
  return 'missed'
}

/** Counts consecutive completed days (rest days do not break an active streak) */
export function calculateStreak(
  history: Record<string, DayRecord>,
  todayKey: string
): number {
  let streak = 0
  let cursor = todayKey

  // If today is not yet complete, start checking from yesterday so active streak stays visible
  const todayStatus = getDayStatus(history[todayKey])
  if (todayStatus !== 'complete' && todayStatus !== 'rest_done') {
    cursor = addDays(todayKey, -1)
  }

  for (let i = 0; i < 365; i += 1) {
    const status = getDayStatus(history[cursor])
    if (status === 'complete') {
      streak += 1
      cursor = addDays(cursor, -1)
    } else if (status === 'rest' || status === 'rest_done') {
      // Rest days are neutral and preserve streak without artificially inflating it unless done
      if (status === 'rest_done') streak += 1
      cursor = addDays(cursor, -1)
    } else {
      break
    }
  }

  return streak
}

function getDefaultTheme(): ThemeMode {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark'
  }
  return 'light'
}

export function createInitialAppData(todayKey: string = getTodayKey()): AppData {
  const base: AppData = {
    version: 1,
    weeklyTasks: [],
    history: {},
    theme: getDefaultTheme(),
    lastActiveDate: todayKey,
  }
  return reconcileDateRollover(base, todayKey)
}

export function loadAppData(): AppData {
  const todayKey = getTodayKey()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialAppData(todayKey)
    const parsed = JSON.parse(raw)
    const validated = validateAndNormalizeBackup(parsed, todayKey)
    if (validated.ok) {
      return reconcileDateRollover(validated.data, todayKey)
    }
  } catch {
    // Fall back cleanly if localStorage is corrupted or unavailable
  }
  return createInitialAppData(todayKey)
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Ignore quota errors gracefully
  }
}

export function exportAppDataJson(data: AppData): string {
  return JSON.stringify(data, null, 2)
}

function normalizeDays(days: unknown): WeekdayIndex[] {
  if (!Array.isArray(days)) return []
  const unique = new Set<WeekdayIndex>()
  for (const d of days) {
    if (typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6) {
      unique.add(d as WeekdayIndex)
    }
  }
  return Array.from(unique).sort((a, b) => a - b)
}

export function validateAndNormalizeBackup(
  raw: unknown,
  fallbackTodayKey: string = getTodayKey()
): { ok: true; data: AppData } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Backup file is not a valid JSON object.' }
  }

  const obj = raw as Record<string, unknown>

  if (!Array.isArray(obj.weeklyTasks)) {
    return { ok: false, error: 'Backup is missing a valid "weeklyTasks" list.' }
  }
  if (!obj.history || typeof obj.history !== 'object' || Array.isArray(obj.history)) {
    return { ok: false, error: 'Backup is missing a valid "history" object.' }
  }

  const weeklyTasks: WeeklyTask[] = []
  for (let i = 0; i < obj.weeklyTasks.length; i += 1) {
    const item = obj.weeklyTasks[i] as Record<string, unknown>
    if (!item || typeof item !== 'object' || typeof item.title !== 'string') {
      continue
    }
    const title = item.title.trim()
    if (!title) continue
    const targetCount =
      typeof item.targetCount === 'number' && Number.isFinite(item.targetCount)
        ? Math.min(99, Math.max(1, Math.round(item.targetCount)))
        : 1
    weeklyTasks.push({
      id: typeof item.id === 'string' && item.id ? item.id : createId('task'),
      title,
      days: normalizeDays(item.days),
      targetCount,
      order: typeof item.order === 'number' ? item.order : i,
      createdAt:
        typeof item.createdAt === 'string'
          ? item.createdAt
          : new Date().toISOString(),
    })
  }

  const history: Record<string, DayRecord> = {}
  for (const [dateKey, recRaw] of Object.entries(
    obj.history as Record<string, unknown>
  )) {
    if (!isValidDateKey(dateKey) || !recRaw || typeof recRaw !== 'object') continue
    const rec = recRaw as Record<string, unknown>
    const rawTasks = Array.isArray(rec.tasks) ? rec.tasks : []
    const tasks: DayTaskSnapshot[] = []
    for (let i = 0; i < rawTasks.length; i += 1) {
      const t = rawTasks[i] as Record<string, unknown>
      if (!t || typeof t !== 'object' || typeof t.title !== 'string') continue
      const title = t.title.trim()
      if (!title) continue
      const targetCount =
        typeof t.targetCount === 'number' && Number.isFinite(t.targetCount)
          ? Math.min(99, Math.max(1, Math.round(t.targetCount)))
          : 1
      const completedCount =
        typeof t.completedCount === 'number' && Number.isFinite(t.completedCount)
          ? Math.min(targetCount, Math.max(0, Math.round(t.completedCount)))
          : 0
      tasks.push({
        id: typeof t.id === 'string' && t.id ? t.id : createId('snap'),
        templateId: typeof t.templateId === 'string' ? t.templateId : undefined,
        title,
        targetCount,
        completedCount,
        isOneOff: Boolean(t.isOneOff),
        order: typeof t.order === 'number' ? t.order : i,
      })
    }

    history[dateKey] = {
      date: dateKey,
      weekday: getWeekdayFromKey(dateKey),
      tasks,
      isRestDayDone: Boolean(rec.isRestDayDone),
      updatedAt:
        typeof rec.updatedAt === 'string' ? rec.updatedAt : new Date().toISOString(),
    }
  }

  const theme: ThemeMode = obj.theme === 'dark' ? 'dark' : 'light'
  const lastActiveDate = isValidDateKey(obj.lastActiveDate)
    ? obj.lastActiveDate
    : fallbackTodayKey

  return {
    ok: true,
    data: {
      version: 1,
      weeklyTasks: sortWeeklyTasks(weeklyTasks).map((t, i) => ({ ...t, order: i })),
      history,
      theme,
      lastActiveDate,
    },
  }
}
