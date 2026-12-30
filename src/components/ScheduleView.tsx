import { useMemo, useState, type FormEvent } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Check,
  Minus,
  Pencil,
  Plus,
  Repeat,
  Trash2,
  X,
} from 'lucide-react'
import type { WeekdayIndex, WeeklyTask } from '../types'
import {
  ALL_WEEKDAYS,
  WEEKDAY_LETTER,
  WEEKDAY_LONG,
  WEEKDAY_SHORT,
} from '../utils/dates'

interface ScheduleViewProps {
  weeklyTasks: WeeklyTask[]
  todayWeekday: WeekdayIndex
  onAddWeeklyTask: (title: string, days: WeekdayIndex[], targetCount: number) => void
  onUpdateWeeklyTask: (
    id: string,
    updates: { title: string; days: WeekdayIndex[]; targetCount: number }
  ) => void
  onToggleTaskDay: (id: string, day: WeekdayIndex) => void
  onDeleteWeeklyTask: (id: string) => void
  onReorderWeeklyTask: (id: string, direction: 'up' | 'down', filterDay: WeekdayIndex | 'all') => void
}

const FREQUENCY_PRESETS: Array<{
  id: string
  label: string
  days: WeekdayIndex[]
}> = [
  { id: 'everyday', label: 'Every day', days: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'weekdays', label: 'Mon–Fri', days: [0, 1, 2, 3, 4] },
  { id: '1x', label: '1x/week', days: [0] },
  { id: '2x', label: '2x/week', days: [0, 3] },
  { id: '3x', label: '3x/week', days: [0, 2, 4] },
]

function arraysEqual(a: WeekdayIndex[], b: WeekdayIndex[]): boolean {
  if (a.length !== b.length) return false
  return a.every((val, i) => val === b[i])
}

export function ScheduleView({
  weeklyTasks,
  todayWeekday,
  onAddWeeklyTask,
  onUpdateWeeklyTask,
  onToggleTaskDay,
  onDeleteWeeklyTask,
  onReorderWeeklyTask,
}: ScheduleViewProps) {
  const [formOpen, setFormOpen] = useState(weeklyTasks.length === 0)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [selectedDays, setSelectedDays] = useState<WeekdayIndex[]>([
    0, 1, 2, 3, 4, 5, 6,
  ])
  const [targetCount, setTargetCount] = useState(1)
  const [customCountMode, setCustomCountMode] = useState(false)
  const [overviewFilter, setOverviewFilter] = useState<WeekdayIndex | 'all'>('all')

  const dayCounts = useMemo(() => {
    const counts: Record<WeekdayIndex, number> = {
      0: 0,
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
      6: 0,
    }
    for (const task of weeklyTasks) {
      for (const d of task.days) counts[d] += 1
    }
    return counts
  }, [weeklyTasks])

  const filteredTasks = useMemo(() => {
    if (overviewFilter === 'all') return weeklyTasks
    return weeklyTasks.filter((t) => t.days.includes(overviewFilter))
  }, [weeklyTasks, overviewFilter])

  function resetForm() {
    setEditingId(null)
    setTitle('')
    setSelectedDays([0, 1, 2, 3, 4, 5, 6])
    setTargetCount(1)
    setCustomCountMode(false)
  }

  function openNewForm() {
    resetForm()
    setFormOpen(true)
  }

  function startEditing(task: WeeklyTask) {
    setEditingId(task.id)
    setTitle(task.title)
    setSelectedDays([...task.days])
    setTargetCount(task.targetCount)
    setCustomCountMode(task.targetCount > 3)
    setFormOpen(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function toggleFormDay(day: WeekdayIndex) {
    setSelectedDays((prev) => {
      if (prev.includes(day)) {
        return prev.filter((d) => d !== day)
      }
      return [...prev, day].sort((a, b) => a - b)
    })
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed || selectedDays.length === 0) return

    const safeTarget = Math.max(1, Math.min(20, targetCount))
    if (editingId) {
      onUpdateWeeklyTask(editingId, {
        title: trimmed,
        days: selectedDays,
        targetCount: safeTarget,
      })
    } else {
      onAddWeeklyTask(trimmed, selectedDays, safeTarget)
    }

    resetForm()
    setFormOpen(false)
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex items-start justify-between gap-3 pt-1">
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-stone-900 dark:text-stone-100">
            Schedule
          </h1>
          <p className="mt-0.5 text-sm font-medium text-stone-500 dark:text-stone-400">
            Daily &amp; weekly repeating routine
          </p>
        </div>

        <button
          id="btn-open-add-task"
          type="button"
          onClick={() => (formOpen && !editingId ? setFormOpen(false) : openNewForm())}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-2xl bg-emerald-700 px-3.5 py-2 text-[13px] font-semibold text-white shadow-sm transition-all hover:bg-emerald-800 active:scale-[0.98] dark:bg-emerald-600 dark:hover:bg-emerald-500"
        >
          {formOpen && !editingId ? (
            <>
              <X className="h-4 w-4" />
              <span>Close</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              <span>Add Task</span>
            </>
          )}
        </button>
      </header>

      {/* "+ Add Task" / Edit Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="animate-banner-enter space-y-4 rounded-3xl border border-stone-200 bg-white p-4 shadow-sm dark:border-[#2e322c] dark:bg-[#1a1c19]"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              {editingId ? 'Edit Scheduled Task' : 'New Repeating Task'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  resetForm()
                  setFormOpen(false)
                }}
                className="text-xs font-semibold text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200"
              >
                Cancel edit
              </button>
            )}
          </div>

          {/* Task Name */}
          <div>
            <label
              htmlFor="input-schedule-task-name"
              className="block text-xs font-semibold text-stone-600 dark:text-stone-400"
            >
              Task name
            </label>
            <input
              id="input-schedule-task-name"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Drink water, Workout, Read 20 mins"
              maxLength={120}
              className="mt-1.5 w-full rounded-2xl border border-stone-200 bg-stone-50 px-3.5 py-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-[#323630] dark:bg-[#131512] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-emerald-500"
            />
          </div>

          {/* Frequency Quick Chips + Weekday Toggle Pills */}
          <div>
            <span className="block text-xs font-semibold text-stone-600 dark:text-stone-400">
              Frequency &amp; Days
            </span>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {FREQUENCY_PRESETS.map((preset) => {
                const isSelected = arraysEqual(selectedDays, preset.days)
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedDays([...preset.days])}
                    className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'bg-emerald-700 text-white dark:bg-emerald-600'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-[#242823] dark:text-stone-300 dark:hover:bg-[#2d322b]'
                    }`}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>

            <div className="mt-2.5 grid grid-cols-7 gap-1.5">
              {ALL_WEEKDAYS.map((day) => {
                const active = selectedDays.includes(day)
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={active}
                    aria-label={WEEKDAY_LONG[day]}
                    onClick={() => toggleFormDay(day)}
                    className={`flex min-h-[44px] flex-col items-center justify-center rounded-2xl border text-xs font-semibold transition-all active:scale-95 ${
                      active
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : 'border-stone-200 bg-stone-50/70 text-stone-500 hover:border-stone-300 dark:border-[#2e322c] dark:bg-[#141613] dark:text-stone-400'
                    }`}
                  >
                    <span>{WEEKDAY_SHORT[day]}</span>
                  </button>
                )
              })}
            </div>
            {selectedDays.length === 0 && (
              <p className="mt-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                Select at least one day of the week.
              </p>
            )}
          </div>

          {/* Times per Day */}
          <div>
            <span className="block text-xs font-semibold text-stone-600 dark:text-stone-400">
              Times per day
            </span>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {[1, 2, 3].map((count) => {
                const active = !customCountMode && targetCount === count
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => {
                      setCustomCountMode(false)
                      setTargetCount(count)
                    }}
                    className={`min-h-[40px] rounded-xl px-4 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-emerald-700 text-white dark:bg-emerald-600'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-[#242823] dark:text-stone-300'
                    }`}
                  >
                    {count}x{count === 1 ? ' (default)' : '/day'}
                  </button>
                )
              })}
              <button
                type="button"
                onClick={() => {
                  setCustomCountMode(true)
                  if (targetCount < 4) setTargetCount(4)
                }}
                className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                  customCountMode
                    ? 'bg-emerald-700 text-white dark:bg-emerald-600'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-[#242823] dark:text-stone-300'
                }`}
              >
                Custom
              </button>

              {customCountMode && (
                <div className="ml-auto flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Decrease times per day"
                    onClick={() => setTargetCount((v) => Math.max(1, v - 1))}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700 dark:border-[#323630] dark:bg-[#242823] dark:text-stone-200"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-[38px] text-center text-sm font-bold tabular-nums">
                    {targetCount}x
                  </span>
                  <button
                    type="button"
                    aria-label="Increase times per day"
                    onClick={() => setTargetCount((v) => Math.min(20, v + 1))}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700 dark:border-[#323630] dark:bg-[#242823] dark:text-stone-200"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <button
            id="btn-save-schedule-task"
            type="submit"
            disabled={!title.trim() || selectedDays.length === 0}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-emerald-800 active:scale-[0.99] disabled:opacity-45 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            <Check className="h-4 w-4" strokeWidth={2.6} />
            <span>{editingId ? 'Save Changes' : 'Add to Weekly Schedule'}</span>
          </button>
        </form>
      )}

      {/* Weekly Overview */}
      <section aria-label="Weekly Overview" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
            Weekly Overview
          </h2>
          <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
            {weeklyTasks.length} repeating {weeklyTasks.length === 1 ? 'task' : 'tasks'}
          </span>
        </div>

        {/* All + Mon–Sun Tabs */}
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          <button
            type="button"
            onClick={() => setOverviewFilter('all')}
            className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-2xl px-3.5 text-xs font-semibold transition-colors ${
              overviewFilter === 'all'
                ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-[#2c302a] dark:bg-[#1a1c19] dark:text-stone-300'
            }`}
          >
            <span>All</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                overviewFilter === 'all'
                  ? 'bg-white/20 text-white dark:bg-stone-900/15 dark:text-stone-900'
                  : 'bg-stone-100 text-stone-500 dark:bg-white/10 dark:text-stone-400'
              }`}
            >
              {weeklyTasks.length}
            </span>
          </button>

          {ALL_WEEKDAYS.map((day) => {
            const active = overviewFilter === day
            const isToday = day === todayWeekday
            return (
              <button
                key={day}
                type="button"
                onClick={() => setOverviewFilter(day)}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-2xl px-3 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-emerald-700 text-white dark:bg-emerald-600'
                    : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-[#2c302a] dark:bg-[#1a1c19] dark:text-stone-300'
                }`}
              >
                <span>
                  {WEEKDAY_SHORT[day]}
                  {isToday ? '·' : ''}
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-stone-100 text-stone-500 dark:bg-white/10 dark:text-stone-400'
                  }`}
                >
                  {dayCounts[day]}
                </span>
              </button>
            )
          })}
        </div>

        {/* Task Cards List */}
        {filteredTasks.length === 0 ? (
          <div className="rounded-3xl border border-stone-200/80 bg-white px-5 py-8 text-center dark:border-[#2a2d28] dark:bg-[#1a1c19]">
            <Repeat className="mx-auto h-7 w-7 text-stone-400 dark:text-stone-500" />
            <p className="mt-3 text-sm font-semibold text-stone-800 dark:text-stone-200">
              {overviewFilter === 'all'
                ? 'No repeating tasks yet'
                : `No tasks scheduled for ${WEEKDAY_LONG[overviewFilter]}`}
            </p>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              {overviewFilter === 'all'
                ? 'Tap "Add Task" above to build your daily and weekly routine.'
                : `${WEEKDAY_LONG[overviewFilter]} is currently a rest day.`}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTasks.map((task, idx) => (
              <article
                key={task.id}
                className="rounded-3xl border border-stone-200/85 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-[#2a2d28] dark:bg-[#1a1c19]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold leading-snug text-stone-900 break-words dark:text-stone-100">
                      {task.title}
                    </h3>
                    {task.targetCount > 1 && (
                      <span className="mt-1 inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                        {task.targetCount}x per day
                      </span>
                    )}
                  </div>

                  {/* Reorder, Edit, Delete Controls */}
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onReorderWeeklyTask(task.id, 'up', overviewFilter)}
                      aria-label={`Move ${task.title} up`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800 disabled:opacity-30 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-200"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === filteredTasks.length - 1}
                      onClick={() => onReorderWeeklyTask(task.id, 'down', overviewFilter)}
                      aria-label={`Move ${task.title} down`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800 disabled:opacity-30 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-200"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditing(task)}
                      aria-label={`Edit ${task.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-stone-200"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteWeeklyTask(task.id)}
                      aria-label={`Delete ${task.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-stone-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-stone-500 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Inline Weekday Toggle Pills */}
                <div className="mt-3 grid grid-cols-7 gap-1">
                  {ALL_WEEKDAYS.map((day) => {
                    const active = task.days.includes(day)
                    const isOnlyDay = active && task.days.length === 1
                    return (
                      <button
                        key={day}
                        type="button"
                        disabled={isOnlyDay}
                        title={
                          isOnlyDay
                            ? 'Keep at least one day or delete the task'
                            : `Toggle ${WEEKDAY_LONG[day]}`
                        }
                        aria-pressed={active}
                        aria-label={`Toggle ${WEEKDAY_LONG[day]} for ${task.title}`}
                        onClick={() => onToggleTaskDay(task.id, day)}
                        className={`flex h-9 items-center justify-center rounded-xl text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-stone-950'
                            : 'bg-stone-100 text-stone-400 hover:bg-stone-200 hover:text-stone-700 dark:bg-[#232622] dark:text-stone-500 dark:hover:bg-[#2d312b] dark:hover:text-stone-300'
                        } ${isOnlyDay ? 'cursor-not-allowed opacity-90' : ''}`}
                      >
                        {WEEKDAY_LETTER[day]}
                      </button>
                    )
                  })}
                </div>
              </article>
            ))}
          </div>
        )}

        <p className="px-1 text-center text-xs text-stone-400 dark:text-stone-500">
          Schedule edits update today immediately without altering past daily snapshots.
        </p>
      </section>
    </div>
  )
}
