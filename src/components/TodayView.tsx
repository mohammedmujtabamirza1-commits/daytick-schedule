import { useState, type FormEvent } from 'react'
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  Minus,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react'
import type { DayRecord } from '../types'
import {
  WEEKDAY_LETTER,
  WEEKDAY_LONG,
  formatReadableDate,
  getWeekDateKeys,
  getWeekdayFromKey,
  parseLocalDateKey,
} from '../utils/dates'
import { getDayProgress, getDayStatus } from '../utils/storage'

interface TodayViewProps {
  todayKey: string
  todayRecord: DayRecord
  history: Record<string, DayRecord>
  hasWeeklySchedule: boolean
  onToggleSingleTask: (taskId: string) => void
  onIncrementTask: (taskId: string) => void
  onDecrementTask: (taskId: string) => void
  onAddOneOffTask: (title: string, targetCount: number) => void
  onDeleteOneOffTask: (taskId: string) => void
  onToggleRestDayDone: () => void
  onOpenSchedule: () => void
  onInspectDate: (dateKey: string) => void
}

export function TodayView({
  todayKey,
  todayRecord,
  history,
  hasWeeklySchedule,
  onToggleSingleTask,
  onIncrementTask,
  onDecrementTask,
  onAddOneOffTask,
  onDeleteOneOffTask,
  onToggleRestDayDone,
  onOpenSchedule,
  onInspectDate,
}: TodayViewProps) {
  const [showOneOffForm, setShowOneOffForm] = useState(false)
  const [oneOffTitle, setOneOffTitle] = useState('')
  const [oneOffTarget, setOneOffTarget] = useState(1)
  const [customTargetMode, setCustomTargetMode] = useState(false)

  const weekdayIndex = getWeekdayFromKey(todayKey)
  const weekdayName = WEEKDAY_LONG[weekdayIndex]
  const readableDate = formatReadableDate(todayKey)
  const weekKeys = getWeekDateKeys(todayKey)

  const { completedTasks, totalTasks, isDayComplete } = getDayProgress(todayRecord)
  const progressPct =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  function handleAddOneOffSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = oneOffTitle.trim()
    if (!trimmed) return
    onAddOneOffTask(trimmed, Math.max(1, Math.min(99, oneOffTarget)))
    setOneOffTitle('')
    setOneOffTarget(1)
    setCustomTargetMode(false)
    setShowOneOffForm(false)
  }

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <header className="flex items-start justify-between gap-3 pt-1">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-[28px] font-bold leading-tight tracking-tight text-stone-900 dark:text-stone-100">
              {weekdayName}
            </h1>
            {isDayComplete && (
              <span
                aria-label="Day complete badge"
                className="animate-tick-pop inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm dark:bg-emerald-500 dark:text-stone-950"
              >
                <Check className="h-4 w-4" strokeWidth={3} />
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm font-medium text-stone-500 dark:text-stone-400">
            {readableDate}
          </p>
        </div>

        <button
          id="btn-create-schedule"
          type="button"
          onClick={onOpenSchedule}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-2xl bg-emerald-700 px-3.5 py-2 text-[13px] font-semibold text-white shadow-sm transition-all hover:bg-emerald-800 active:scale-[0.98] dark:bg-emerald-600 dark:hover:bg-emerald-500"
        >
          <CalendarPlus className="h-4 w-4" />
          <span>Create a Schedule</span>
        </button>
      </header>

      {/* Compact 7-Day Weekly Strip */}
      <section
        aria-label="This week completion strip"
        className="rounded-3xl border border-stone-200/80 bg-white p-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-[#2a2d28] dark:bg-[#1a1c19]"
      >
        <div className="grid grid-cols-7 gap-1">
          {weekKeys.map((dateKey, idx) => {
            const isToday = dateKey === todayKey
            const isFuture = dateKey > todayKey
            const status = isFuture ? 'empty' : getDayStatus(history[dateKey])
            const dayNum = parseLocalDateKey(dateKey).getDate()
            const canInspect = !isFuture && dateKey !== todayKey

            return (
              <button
                key={dateKey}
                type="button"
                disabled={!canInspect}
                onClick={() => canInspect && onInspectDate(dateKey)}
                aria-label={`${WEEKDAY_LONG[idx]} ${dayNum}: ${status}`}
                className={`flex min-h-[60px] flex-col items-center justify-between rounded-2xl px-1 py-2 transition-colors ${
                  isToday
                    ? 'bg-emerald-50/90 ring-1.5 ring-emerald-600/70 dark:bg-emerald-500/15 dark:ring-emerald-400/70'
                    : canInspect
                      ? 'hover:bg-stone-100/80 dark:hover:bg-white/5'
                      : ''
                }`}
              >
                <span
                  className={`text-[11px] font-semibold ${
                    isToday
                      ? 'text-emerald-800 dark:text-emerald-300'
                      : 'text-stone-400 dark:text-stone-500'
                  }`}
                >
                  {WEEKDAY_LETTER[idx]}
                </span>

                <span
                  className={`text-xs font-semibold tabular-nums ${
                    isFuture
                      ? 'text-stone-300 dark:text-stone-600'
                      : isToday
                        ? 'text-stone-900 dark:text-stone-100'
                        : 'text-stone-700 dark:text-stone-300'
                  }`}
                >
                  {dayNum}
                </span>

                <span className="flex h-4 items-center justify-center">
                  {status === 'complete' ? (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white dark:bg-emerald-500 dark:text-stone-950">
                      <Check className="h-2.5 w-2.5" strokeWidth={3.2} />
                    </span>
                  ) : status === 'rest_done' ? (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/25 dark:text-emerald-300">
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                    </span>
                  ) : status === 'partial' ? (
                    <span className="h-2 w-2 rounded-full bg-amber-500/90 dark:bg-amber-400" />
                  ) : status === 'rest' ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-stone-300 dark:bg-stone-600" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-transparent" />
                  )}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Progress Bar Card */}
      {totalTasks > 0 && (
        <section
          aria-label="Today progress"
          className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-[#2a2d28] dark:bg-[#1a1c19]"
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-stone-700 dark:text-stone-200">
              Today&apos;s Progress
            </span>
            <span
              id="today-progress-label"
              className="text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400"
            >
              {completedTasks} / {totalTasks} done
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={completedTasks}
            aria-valuemin={0}
            aria-valuemax={totalTasks}
            className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-[#262a24]"
          >
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300 ease-out dark:bg-emerald-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </section>
      )}

      {/* Automatic "Day Complete" Banner */}
      {isDayComplete && (
        <div
          id="day-complete-banner"
          role="status"
          className="animate-banner-enter flex items-center gap-3 rounded-3xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm dark:bg-emerald-500 dark:text-stone-950">
            <CheckCircle2 className="h-5 w-5" strokeWidth={2.5} />
          </div>
          <div className="min-w-0">
            <p className="text-[15px] font-bold leading-snug">Day Complete</p>
            <p className="text-xs text-emerald-800/80 dark:text-emerald-200/80">
              All {totalTasks} {totalTasks === 1 ? 'task' : 'tasks'} finished — your
              full-day tick is saved.
            </p>
          </div>
        </div>
      )}

      {/* Task List OR Rest / Free Day State */}
      {totalTasks === 0 ? (
        <section className="rounded-3xl border border-stone-200/80 bg-white px-5 py-8 text-center shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-[#2a2d28] dark:bg-[#1a1c19]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-stone-100 text-stone-600 dark:bg-[#232622] dark:text-stone-300">
            {todayRecord.isRestDayDone ? (
              <CheckCircle2 className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Sun className="h-7 w-7" />
            )}
          </div>
          <h2 className="mt-4 text-lg font-bold text-stone-900 dark:text-stone-100">
            {todayRecord.isRestDayDone ? 'Rest Day Done' : 'Rest / Free Day'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-[280px] text-sm leading-relaxed text-stone-500 dark:text-stone-400">
            {hasWeeklySchedule
              ? `Nothing is scheduled for ${weekdayName}. Enjoy the break, mark your rest day done, or add a one-off task.`
              : 'You haven’t set up a weekly schedule yet. Create one anytime or add a quick task just for today.'}
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              id="btn-mark-rest-done"
              type="button"
              onClick={onToggleRestDayDone}
              className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition-all active:scale-[0.98] ${
                todayRecord.isRestDayDone
                  ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500'
              }`}
            >
              <Check className="h-4 w-4" strokeWidth={2.5} />
              <span>
                {todayRecord.isRestDayDone
                  ? 'Rest Day Marked Done (Undo)'
                  : 'Mark Rest Day Done'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowOneOffForm(true)}
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm font-semibold text-stone-800 transition-colors hover:bg-stone-100 dark:border-[#2e322c] dark:bg-[#232622] dark:text-stone-200 dark:hover:bg-[#2c302a]"
            >
              <Plus className="h-4 w-4" />
              <span>Add for Today Only</span>
            </button>
          </div>
        </section>
      ) : (
        <section aria-label="Today's tasks" className="space-y-3">
          {todayRecord.tasks.map((task) => {
            const isMulti = task.targetCount > 1
            const isDone = task.completedCount >= task.targetCount

            return (
              <article
                key={task.id}
                className={`group flex items-center gap-3.5 rounded-3xl border p-3.5 transition-all duration-200 ${
                  isDone
                    ? 'border-emerald-200/80 bg-emerald-50/45 dark:border-emerald-500/25 dark:bg-emerald-500/[0.08]'
                    : 'border-stone-200/85 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-[#2a2d28] dark:bg-[#1a1c19]'
                }`}
              >
                {/* Standard 1x/day: Left large thumb-friendly tick button */}
                {!isMulti && (
                  <button
                    type="button"
                    onClick={() => onToggleSingleTask(task.id)}
                    aria-pressed={isDone}
                    aria-label={`${isDone ? 'Uncheck' : 'Complete'} ${task.title}`}
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 transition-all duration-200 active:scale-95 ${
                      isDone
                        ? 'animate-tick-pop border-emerald-600 bg-emerald-600 text-white shadow-sm dark:border-emerald-500 dark:bg-emerald-500 dark:text-stone-950'
                        : 'border-stone-300 bg-stone-50/60 text-transparent hover:border-emerald-500 dark:border-stone-600 dark:bg-[#222521] dark:hover:border-emerald-400'
                    }`}
                  >
                    <Check className="h-6 w-6" strokeWidth={3} />
                  </button>
                )}

                {/* Task Text Info */}
                <div
                  className={`min-w-0 flex-1 ${!isMulti ? 'cursor-pointer py-1' : 'pl-1 py-1'}`}
                  onClick={() => {
                    if (!isMulti) onToggleSingleTask(task.id)
                  }}
                >
                  <p
                    className={`text-[15.5px] font-semibold leading-snug break-words transition-all duration-200 ${
                      isDone
                        ? 'text-stone-400 line-through decoration-emerald-600/60 decoration-2 dark:text-stone-500'
                        : 'text-stone-900 dark:text-stone-100'
                    }`}
                  >
                    {task.title}
                  </p>

                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    {isMulti && (
                      <div className="flex items-center gap-1.5">
                        {task.targetCount <= 6 ? (
                          <div className="flex items-center gap-1" aria-hidden="true">
                            {Array.from({ length: task.targetCount }).map((_, idx) => (
                              <span
                                key={idx}
                                className={`h-1.5 w-3.5 rounded-full transition-colors ${
                                  idx < task.completedCount
                                    ? 'bg-emerald-600 dark:bg-emerald-400'
                                    : 'bg-stone-200 dark:bg-stone-700'
                                }`}
                              />
                            ))}
                          </div>
                        ) : null}
                        <span className="text-xs font-medium tabular-nums text-stone-500 dark:text-stone-400">
                          {isDone
                            ? `Completed (${task.targetCount}/${task.targetCount})`
                            : `${task.completedCount} of ${task.targetCount} done`}
                        </span>
                      </div>
                    )}

                    {task.isOneOff && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600 dark:bg-white/10 dark:text-stone-300">
                        <Sparkles className="h-2.5 w-2.5" />
                        Today only
                      </span>
                    )}
                  </div>
                </div>

                {/* Multi-time/day Counter Pill + Undo Minus Control */}
                {isMulti && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    {task.completedCount > 0 && (
                      <button
                        type="button"
                        onClick={() => onDecrementTask(task.id)}
                        aria-label={`Decrease count for ${task.title}`}
                        title="Undo one tap"
                        className="flex h-11 w-10 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-600 transition-colors hover:bg-stone-100 active:scale-95 dark:border-[#323630] dark:bg-[#232622] dark:text-stone-300 dark:hover:bg-[#2c302a]"
                      >
                        <Minus className="h-4 w-4" strokeWidth={2.5} />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onIncrementTask(task.id)}
                      aria-label={
                        isDone
                          ? `${task.title} completed ${task.completedCount} of ${task.targetCount}`
                          : `Increment ${task.title}, currently ${task.completedCount} of ${task.targetCount}`
                      }
                      className={`flex h-12 min-w-[74px] items-center justify-center gap-1 rounded-2xl px-3.5 text-sm font-bold tabular-nums transition-all duration-200 active:scale-95 ${
                        isDone
                          ? 'animate-tick-pop bg-emerald-600 text-white shadow-sm dark:bg-emerald-500 dark:text-stone-950'
                          : 'border-2 border-emerald-600/35 bg-emerald-50/70 text-emerald-800 hover:border-emerald-600 hover:bg-emerald-100/70 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                      }`}
                    >
                      {isDone && <Check className="h-4 w-4" strokeWidth={3} />}
                      <span>
                        {task.completedCount}/{task.targetCount}
                      </span>
                    </button>
                  </div>
                )}

                {/* One-off Delete Action */}
                {task.isOneOff && (
                  <button
                    type="button"
                    onClick={() => onDeleteOneOffTask(task.id)}
                    aria-label={`Remove one-off task ${task.title}`}
                    title="Remove today-only task"
                    className="flex h-10 w-9 shrink-0 items-center justify-center rounded-xl text-stone-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-stone-500 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </article>
            )
          })}
        </section>
      )}

      {/* Quick "+ Add for Today Only" Section */}
      <section>
        {!showOneOffForm ? (
          <button
            id="btn-add-today-only"
            type="button"
            onClick={() => setShowOneOffForm(true)}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-stone-300 bg-transparent px-4 py-3 text-sm font-semibold text-stone-600 transition-colors hover:border-emerald-500 hover:bg-emerald-50/40 hover:text-emerald-800 dark:border-[#323630] dark:text-stone-300 dark:hover:border-emerald-500/60 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            <span>Add for Today Only</span>
          </button>
        ) : (
          <form
            onSubmit={handleAddOneOffSubmit}
            className="animate-banner-enter rounded-3xl border border-stone-200 bg-white p-4 shadow-sm dark:border-[#2e322c] dark:bg-[#1a1c19]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-stone-900 dark:text-stone-100">
                Add for Today Only
              </span>
              <button
                type="button"
                onClick={() => setShowOneOffForm(false)}
                aria-label="Close one-off task form"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-white/10 dark:hover:text-stone-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
              Won&apos;t change your repeating weekly schedule.
            </p>

            <input
              id="input-today-only-title"
              type="text"
              autoFocus
              value={oneOffTitle}
              onChange={(e) => setOneOffTitle(e.target.value)}
              placeholder="e.g., Pick up parcel, Call dentist"
              maxLength={120}
              className="mt-3 w-full rounded-2xl border border-stone-200 bg-stone-50 px-3.5 py-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-[#323630] dark:bg-[#131512] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-emerald-500"
            />

            <div className="mt-3">
              <span className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                Times today
              </span>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {[1, 2, 3].map((count) => {
                  const active = !customTargetMode && oneOffTarget === count
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => {
                        setCustomTargetMode(false)
                        setOneOffTarget(count)
                      }}
                      className={`min-h-[38px] rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-emerald-700 text-white dark:bg-emerald-600'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-[#242823] dark:text-stone-300'
                      }`}
                    >
                      {count}x
                    </button>
                  )
                })}
                <button
                  type="button"
                  onClick={() => {
                    setCustomTargetMode(true)
                    if (oneOffTarget < 4) setOneOffTarget(4)
                  }}
                  className={`min-h-[38px] rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                    customTargetMode
                      ? 'bg-emerald-700 text-white dark:bg-emerald-600'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-[#242823] dark:text-stone-300'
                  }`}
                >
                  Custom
                </button>

                {customTargetMode && (
                  <div className="ml-auto flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setOneOffTarget((v) => Math.max(1, v - 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700 dark:border-[#323630] dark:bg-[#242823] dark:text-stone-200"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[32px] text-center text-sm font-bold tabular-nums">
                      {oneOffTarget}x
                    </span>
                    <button
                      type="button"
                      onClick={() => setOneOffTarget((v) => Math.min(20, v + 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700 dark:border-[#323630] dark:bg-[#242823] dark:text-stone-200"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="submit"
                disabled={!oneOffTitle.trim()}
                className="flex-1 min-h-[44px] rounded-2xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-45 dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                Add to Today
              </button>
              <button
                type="button"
                onClick={() => setShowOneOffForm(false)}
                className="min-h-[44px] rounded-2xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-50 dark:border-[#323630] dark:text-stone-300 dark:hover:bg-white/5"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
