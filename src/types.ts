/** ISO-ordered weekday index: 0 = Mon, 1 = Tue, ..., 6 = Sun */
export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type TabId = 'today' | 'schedule' | 'calendar' | 'settings'

export type ThemeMode = 'light' | 'dark'

/** Repeating task template defined in the Schedule Builder */
export interface WeeklyTask {
  id: string
  title: string
  /** Sorted unique weekday indices (0 = Mon ... 6 = Sun) */
  days: WeekdayIndex[]
  /** Required ticks per day (>= 1) */
  targetCount: number
  /** Ordering priority inside lists */
  order: number
  createdAt: string
}

/** Snapshot of a single task on a specific calendar date */
export interface DayTaskSnapshot {
  id: string
  /** Reference to WeeklyTask.id when generated from the repeating schedule */
  templateId?: string
  title: string
  targetCount: number
  completedCount: number
  isOneOff: boolean
  order: number
}

/** Immutable daily snapshot (for past dates) or active record (for today) */
export interface DayRecord {
  /** Local calendar date key in YYYY-MM-DD format */
  date: string
  weekday: WeekdayIndex
  tasks: DayTaskSnapshot[]
  /** Allows the user to explicitly mark a rest / free day as done */
  isRestDayDone?: boolean
  updatedAt: string
}

export type DayStatus =
  | 'complete'
  | 'partial'
  | 'rest'
  | 'rest_done'
  | 'missed'
  | 'empty'

export interface AppData {
  version: 1
  weeklyTasks: WeeklyTask[]
  /** Keyed by local YYYY-MM-DD date string */
  history: Record<string, DayRecord>
  theme: ThemeMode
  lastActiveDate: string
}
