import { useMemo, useState } from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Lock,
  Sparkles,
  Sun,
  X,
} from 'lucide-react'
import type { DayRecord } from '../types'
import {
  MONTH_NAMES,
  WEEKDAY_SHORT,
  formatFullDateWithWeekday,
  getMonthGrid,
  parseLocalDateKey,
} from '../utils/dates'
import { calculateStreak, getDayProgress, getDayStatus } from '../utils/storage'

interface CalendarViewProps {
  todayKey: string
  history: Record<string, DayRecord>
  initialSelectedDate?: string | null
}

export function CalendarView({
  todayKey,
  history,
  initialSelectedDate,
}: CalendarViewProps) {
  const todayDate = parseLocalDateKey(todayKey)
  const initialDate = parseLocalDateKey(initialSelectedDate ?? todayKey)
  const [viewYear, setViewYear] = useState(initialDate.getFullYear())
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth())
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(
    initialSelectedDate ?? todayKey
  )

  const cells = useMemo(() => getMonthGrid(viewYear, viewMonth), [viewYear, viewMonth])

  const monthStats = useMemo(() => {
    let completed = 0
    let partial = 0
    for (const cell of cells) {
      if (!cell.inMonth || cell.dateKey > todayKey) continue
      const status = getDayStatus(history[cell.dateKey])
      if (status === 'complete') completed += 1
      else if (status === 'partial') partial += 1
    }
    return { completed, partial }
  }, [cells, history, todayKey])

  const streak = useMemo(
    () => calculateStreak(history, todayKey),
    [history, todayKey]
  )

  const isCurrentMonth =
    viewYear === todayDate.getFullYear() && viewMonth === todayDate.getMonth()

  function goPrevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1)
      setViewMonth(11)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  function goNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1)
      setViewMonth(0)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  function jumpToToday() {
    const dt = parseLocalDateKey(todayKey)
    setViewYear(dt.getFullYear())
    setViewMonth(dt.getMonth())
    setSelectedDateKey(todayKey)
  }

  const selectedRecord = selectedDateKey ? history[selectedDateKey] : undefined
  const selectedStatus = getDayStatus(selectedRecord)
  const selectedProgress = getDayProgress(selectedRecord)

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex items-start justify-between gap-3 pt-1">
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-stone-900 dark:text-stone-100">
            Calendar
          </h1>
          <p className="mt-0.5 text-sm font-medium text-stone-500 dark:text-stone-400">
            Saved daily snapshots &amp; history
          </p>
        </div>

        {!isCurrentMonth && (
          <button
            type="button"
            onClick={jumpToToday}
            className="min-h-[40px] rounded-2xl border border-stone-200 bg-white px-3.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-[#2e322c] dark:bg-[#1a1c19] dark:text-stone-200"
          >
            Jump to Today
          </button>
        )}
      </header>

      {/* Compact Stats Row */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-center gap-3 rounded-3xl border border-stone-200/80 bg-white px-4 py-3 dark:border-[#2a2d28] dark:bg-[#1a1c19]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400">
            <Check className="h-4 w-4" strokeWidth={3} />
          </span>
          <div>
            <p className="text-lg font-bold leading-none tabular-nums text-stone-900 dark:text-stone-100">
              {monthStats.completed}
            </p>
            <p className="mt-1 text-[11px] font-medium text-stone-500 dark:text-stone-400">
              Completed in {MONTH_NAMES[viewMonth].slice(0, 3)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-3xl border border-stone-200/80 bg-white px-4 py-3 dark:border-[#2a2d28] dark:bg-[#1a1c19]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-amber-100/90 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400">
            <Flame className="h-4 w-4" strokeWidth={2.4} />
          </span>
          <div>
            <p className="text-lg font-bold leading-none tabular-nums text-stone-900 dark:text-stone-100">
              {streak}
            </p>
            <p className="mt-1 text-[11px] font-medium text-stone-500 dark:text-stone-400">
              Day streak
            </p>
          </div>
        </div>
      </div>

      {/* Month Grid Card */}
      <section
        aria-label="Monthly calendar"
        className="rounded-3xl border border-stone-200/85 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-[#2a2d28] dark:bg-[#1a1c19]"
      >
        {/* Month Navigation */}
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Previous month"
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-stone-200 text-stone-600 transition-colors hover:bg-stone-50 dark:border-[#2e322c] dark:text-stone-300 dark:hover:bg-white/5"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <h2 className="text-base font-bold tracking-tight text-stone-900 dark:text-stone-100">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </h2>

          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Next month"
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-stone-200 text-stone-600 transition-colors hover:bg-stone-50 dark:border-[#2e322c] dark:text-stone-300 dark:hover:bg-white/5"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Mon–Sun Headers */}
        <div className="mb-1.5 grid grid-cols-7 text-center">
          {WEEKDAY_SHORT.map((day) => (
            <span
              key={day}
              className="py-1 text-[11px] font-semibold uppercase tracking-wide text-stone-400 dark:text-stone-500"
            >
              {day}
            </span>
          ))}
        </div>

        {/* Day Cells */}
        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell) => {
            const isFuture = cell.dateKey > todayKey
            const isToday = cell.dateKey === todayKey
            const isSelected = cell.dateKey === selectedDateKey
            const status = isFuture ? 'empty' : getDayStatus(history[cell.dateKey])

            let cellBg = 'bg-transparent'
            if (cell.inMonth && !isFuture) {
              if (status === 'complete') {
                cellBg = 'bg-emerald-50/90 dark:bg-emerald-500/15'
              } else if (status === 'partial') {
                cellBg = 'bg-amber-50/90 dark:bg-amber-500/12'
              }
            }

            return (
              <button
                key={cell.dateKey}
                type="button"
                disabled={isFuture}
                onClick={() => !isFuture && setSelectedDateKey(cell.dateKey)}
                aria-label={`${cell.dateKey}: ${status}`}
                aria-pressed={isSelected}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl transition-all ${cellBg} ${
                  !cell.inMonth ? 'opacity-35' : ''
                } ${
                  isSelected
                    ? 'ring-2 ring-stone-900 dark:ring-stone-100'
                    : isToday
                      ? 'ring-1.5 ring-emerald-600/80 dark:ring-emerald-400/80'
                      : !isFuture
                        ? 'hover:bg-stone-100/80 dark:hover:bg-white/5'
                        : 'cursor-default'
                }`}
              >
                <span
                  className={`text-xs font-semibold tabular-nums leading-none ${
                    isFuture
                      ? 'text-stone-300 dark:text-stone-600'
                      : status === 'complete'
                        ? 'text-emerald-900 dark:text-emerald-200'
                        : 'text-stone-800 dark:text-stone-200'
                  }`}
                >
                  {cell.dayNumber}
                </span>

                {/* Status Indicator */}
                <span className="flex h-3.5 items-center justify-center">
                  {status === 'complete' ? (
                    <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-600 text-white dark:bg-emerald-500 dark:text-stone-950">
                      <Check className="h-2.5 w-2.5" strokeWidth={3.2} />
                    </span>
                  ) : status === 'partial' ? (
                    <span className="h-1.5 w-3.5 rounded-full bg-amber-500/80 dark:bg-amber-400/85" />
                  ) : status === 'rest_done' ? (
                    <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-stone-200 text-emerald-700 dark:bg-stone-700 dark:text-emerald-300">
                      <Check className="h-2 w-2" strokeWidth={3.2} />
                    </span>
                  ) : status === 'rest' ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-stone-400/85 dark:bg-stone-500" />
                  ) : null}
                </span>
              </button>
            )
          })}
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-stone-100 pt-3 text-[11px] font-medium text-stone-500 dark:border-[#262a24] dark:text-stone-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-600 text-white dark:bg-emerald-500 dark:text-stone-950">
              <Check className="h-2 w-2" strokeWidth={3.5} />
            </span>
            Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-amber-200/90 dark:bg-amber-500/35" />
            Partial
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-stone-400 dark:bg-stone-500" />
            Rest day
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-stone-200 bg-transparent dark:border-stone-700" />
            Missed
          </span>
        </div>
      </section>

      {/* Selected Date Snapshot Detail */}
      {selectedDateKey && (
        <section
          id="calendar-day-detail"
          aria-label="Selected day details"
          className="animate-sheet-up rounded-3xl border border-stone-200/85 bg-white p-4 shadow-sm dark:border-[#2a2d28] dark:bg-[#1a1c19]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
                {formatFullDateWithWeekday(selectedDateKey)}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {selectedStatus === 'complete' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                    <Check className="h-3 w-3" strokeWidth={3} />
                    Day Complete ({selectedProgress.completedTasks}/
                    {selectedProgress.totalTasks})
                  </span>
                )}
                {selectedStatus === 'partial' && (
                  <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                    Partial · {selectedProgress.completedTasks}/
                    {selectedProgress.totalTasks} done
                  </span>
                )}
                {selectedStatus === 'missed' && (
                  <span className="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-600 dark:bg-white/10 dark:text-stone-300">
                    0/{selectedProgress.totalTasks} completed
                  </span>
                )}
                {(selectedStatus === 'rest' || selectedStatus === 'rest_done') && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-600 dark:bg-white/10 dark:text-stone-300">
                    <Sun className="h-3 w-3" />
                    {selectedStatus === 'rest_done'
                      ? 'Rest Day (Done)'
                      : 'Rest / Free Day'}
                  </span>
                )}
                {selectedStatus === 'empty' && (
                  <span className="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-500 dark:bg-white/10 dark:text-stone-400">
                    No saved record
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedDateKey(null)}
              aria-label="Close day detail"
              className="flex h-8 w-8 items-center justify-center rounded-xl text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-white/10 dark:hover:text-stone-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Saved Task Snapshot List */}
          <div className="mt-4">
            {!selectedRecord ? (
              <p className="rounded-2xl bg-stone-50 px-3.5 py-4 text-center text-xs text-stone-500 dark:bg-[#141613] dark:text-stone-400">
                No schedule snapshot was saved for this date.
              </p>
            ) : selectedRecord.tasks.length === 0 ? (
              <p className="rounded-2xl bg-stone-50 px-3.5 py-4 text-center text-xs text-stone-500 dark:bg-[#141613] dark:text-stone-400">
                No tasks were scheduled on this day.
              </p>
            ) : (
              <ul className="space-y-2">
                {selectedRecord.tasks.map((task) => {
                  const isDone = task.completedCount >= task.targetCount
                  const isPartialTask =
                    task.completedCount > 0 && task.completedCount < task.targetCount
                  return (
                    <li
                      key={task.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-stone-100 bg-stone-50/75 px-3.5 py-2.5 dark:border-[#262a24] dark:bg-[#141613]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                            isDone
                              ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-stone-950'
                              : isPartialTask
                                ? 'bg-amber-200/80 text-amber-800 dark:bg-amber-500/25 dark:text-amber-300'
                                : 'border border-stone-300 bg-white dark:border-stone-600 dark:bg-transparent'
                          }`}
                        >
                          {isDone && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium break-words ${
                              isDone
                                ? 'text-stone-500 line-through dark:text-stone-400'
                                : 'text-stone-800 dark:text-stone-200'
                            }`}
                          >
                            {task.title}
                          </p>
                          {task.isOneOff && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-stone-400 dark:text-stone-500">
                              <Sparkles className="h-2.5 w-2.5" />
                              One-off task
                            </span>
                          )}
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-xl px-2.5 py-1 text-xs font-semibold tabular-nums ${
                          isDone
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                            : isPartialTask
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                              : 'bg-stone-200/70 text-stone-600 dark:bg-white/10 dark:text-stone-400'
                        }`}
                      >
                        {task.targetCount > 1
                          ? `${task.completedCount}/${task.targetCount}`
                          : isDone
                            ? 'Done'
                            : 'Missed'}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          {selectedDateKey < todayKey && selectedRecord && (
            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-stone-400 dark:text-stone-500">
              <Lock className="h-3 w-3 shrink-0" />
              <span>
                Locked daily snapshot — future schedule edits never alter past days.
              </span>
            </p>
          )}
        </section>
      )}
    </div>
  )
}
