import { useCallback, useEffect, useState } from 'react'
import { BottomNav } from './components/BottomNav'
import { CalendarView } from './components/CalendarView'
import { ScheduleView } from './components/ScheduleView'
import { SettingsView } from './components/SettingsView'
import { TodayView } from './components/TodayView'
import type { AppData, DayRecord, TabId, ThemeMode, WeekdayIndex } from './types'
import { getTodayKey, getWeekdayFromKey, msUntilNextLocalMidnight } from './utils/dates'
import {
  createId,
  createInitialAppData,
  createSnapshotForDate,
  loadAppData,
  reconcileDateRollover,
  saveAppData,
  sortWeeklyTasks,
  syncTodayWithSchedule,
} from './utils/storage'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData())
  const [todayKey, setTodayKey] = useState<string>(() => getTodayKey())
  const [activeTab, setActiveTab] = useState<TabId>('today')
  const [calendarFocusDate, setCalendarFocusDate] = useState<string | null>(null)
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  )
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null)

  // Persist every state change immediately to localStorage
  useEffect(() => {
    saveAppData(data)
  }, [data])

  // Sync light/dark theme class on <html> and mobile status-bar theme-color
  useEffect(() => {
    const isDark = data.theme === 'dark'
    document.documentElement.classList.toggle('dark', isDark)
    const meta = document.getElementById('theme-color-meta')
    if (meta) {
      meta.setAttribute('content', isDark ? '#111210' : '#f7f7f4')
    }
  }, [data.theme])

  // Check for local-midnight rollover on mount, exact midnight timer, visibility resume, and interval
  const checkDateRollover = useCallback(() => {
    const currentKey = getTodayKey()
    setTodayKey((prev) => (prev === currentKey ? prev : currentKey))
    setData((prev) => reconcileDateRollover(prev, currentKey))
  }, [])

  useEffect(() => {
    let midnightTimer: number | undefined

    const scheduleNextMidnightCheck = () => {
      window.clearTimeout(midnightTimer)
      midnightTimer = window.setTimeout(() => {
        checkDateRollover()
        scheduleNextMidnightCheck()
      }, msUntilNextLocalMidnight())
    }

    scheduleNextMidnightCheck()
    const heartbeat = window.setInterval(checkDateRollover, 60_000)

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        checkDateRollover()
        scheduleNextMidnightCheck()
      }
    }

    window.addEventListener('focus', handleVisibilityOrFocus)
    document.addEventListener('visibilitychange', handleVisibilityOrFocus)

    return () => {
      window.clearTimeout(midnightTimer)
      window.clearInterval(heartbeat)
      window.removeEventListener('focus', handleVisibilityOrFocus)
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus)
    }
  }, [checkDateRollover])

  // Track online/offline state and Android Chrome PWA install prompt
  useEffect(() => {
    const onOnline = () => setIsOnline(true)
    const onOffline = () => setIsOnline(false)
    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => setInstallPrompt(null)

    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)

    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const todayRecord: DayRecord =
    data.history[todayKey] ?? createSnapshotForDate(todayKey, data.weeklyTasks)
  const todayWeekday = getWeekdayFromKey(todayKey)

  // Helper to update ONLY today's snapshot cleanly
  const updateTodayRecord = useCallback(
    (updater: (record: DayRecord) => DayRecord) => {
      const currentKey = getTodayKey()
      setTodayKey(currentKey)
      setData((prev) => {
        const reconciled = reconcileDateRollover(prev, currentKey)
        const baseRecord =
          reconciled.history[currentKey] ??
          createSnapshotForDate(currentKey, reconciled.weeklyTasks)
        const updatedRecord = updater(baseRecord)
        return {
          ...reconciled,
          history: {
            ...reconciled.history,
            [currentKey]: {
              ...updatedRecord,
              updatedAt: new Date().toISOString(),
            },
          },
        }
      })
    },
    []
  )

  // Helper to update weekly schedule & sync ONLY today (never past history)
  const updateWeeklySchedule = useCallback(
    (updater: (tasks: AppData['weeklyTasks']) => AppData['weeklyTasks']) => {
      const currentKey = getTodayKey()
      setTodayKey(currentKey)
      setData((prev) => {
        const reconciled = reconcileDateRollover(prev, currentKey)
        const nextWeekly = sortWeeklyTasks(updater(reconciled.weeklyTasks)).map(
          (t, i) => ({ ...t, order: i })
        )
        const currentToday =
          reconciled.history[currentKey] ??
          createSnapshotForDate(currentKey, nextWeekly)
        const syncedToday = syncTodayWithSchedule(currentToday, nextWeekly)

        return {
          ...reconciled,
          weeklyTasks: nextWeekly,
          history: {
            ...reconciled.history,
            [currentKey]: syncedToday,
          },
        }
      })
    },
    []
  )

  // --- Today Actions ---
  const handleToggleSingleTask = useCallback(
    (taskId: string) => {
      updateTodayRecord((rec) => ({
        ...rec,
        tasks: rec.tasks.map((task) => {
          if (task.id !== taskId) return task
          const isDone = task.completedCount >= task.targetCount
          return {
            ...task,
            completedCount: isDone ? 0 : task.targetCount,
          }
        }),
      }))
    },
    [updateTodayRecord]
  )

  const handleIncrementTask = useCallback(
    (taskId: string) => {
      updateTodayRecord((rec) => ({
        ...rec,
        tasks: rec.tasks.map((task) => {
          if (task.id !== taskId) return task
          if (task.completedCount >= task.targetCount) return task
          return {
            ...task,
            completedCount: Math.min(task.targetCount, task.completedCount + 1),
          }
        }),
      }))
    },
    [updateTodayRecord]
  )

  const handleDecrementTask = useCallback(
    (taskId: string) => {
      updateTodayRecord((rec) => ({
        ...rec,
        tasks: rec.tasks.map((task) => {
          if (task.id !== taskId) return task
          return {
            ...task,
            completedCount: Math.max(0, task.completedCount - 1),
          }
        }),
      }))
    },
    [updateTodayRecord]
  )

  const handleAddOneOffTask = useCallback(
    (title: string, targetCount: number) => {
      updateTodayRecord((rec) => ({
        ...rec,
        isRestDayDone: false,
        tasks: [
          ...rec.tasks,
          {
            id: createId('once'),
            title,
            targetCount: Math.max(1, targetCount),
            completedCount: 0,
            isOneOff: true,
            order: rec.tasks.length,
          },
        ],
      }))
    },
    [updateTodayRecord]
  )

  const handleDeleteOneOffTask = useCallback(
    (taskId: string) => {
      updateTodayRecord((rec) => ({
        ...rec,
        tasks: rec.tasks.filter((t) => t.id !== taskId),
      }))
    },
    [updateTodayRecord]
  )

  const handleToggleRestDayDone = useCallback(() => {
    updateTodayRecord((rec) => ({
      ...rec,
      isRestDayDone: !rec.isRestDayDone,
    }))
  }, [updateTodayRecord])

  // --- Schedule Builder Actions ---
  const handleAddWeeklyTask = useCallback(
    (title: string, days: WeekdayIndex[], targetCount: number) => {
      updateWeeklySchedule((prev) => [
        ...prev,
        {
          id: createId('task'),
          title,
          days: [...days].sort((a, b) => a - b),
          targetCount,
          order: prev.length,
          createdAt: new Date().toISOString(),
        },
      ])
    },
    [updateWeeklySchedule]
  )

  const handleUpdateWeeklyTask = useCallback(
    (
      id: string,
      updates: { title: string; days: WeekdayIndex[]; targetCount: number }
    ) => {
      updateWeeklySchedule((prev) =>
        prev.map((task) =>
          task.id === id
            ? {
                ...task,
                title: updates.title,
                days: [...updates.days].sort((a, b) => a - b),
                targetCount: updates.targetCount,
              }
            : task
        )
      )
    },
    [updateWeeklySchedule]
  )

  const handleToggleTaskDay = useCallback(
    (id: string, day: WeekdayIndex) => {
      updateWeeklySchedule((prev) =>
        prev.map((task) => {
          if (task.id !== id) return task
          const hasDay = task.days.includes(day)
          if (hasDay && task.days.length <= 1) return task
          const nextDays = hasDay
            ? task.days.filter((d) => d !== day)
            : ([...task.days, day].sort((a, b) => a - b) as WeekdayIndex[])
          return { ...task, days: nextDays }
        })
      )
    },
    [updateWeeklySchedule]
  )

  const handleDeleteWeeklyTask = useCallback(
    (id: string) => {
      updateWeeklySchedule((prev) => prev.filter((task) => task.id !== id))
    },
    [updateWeeklySchedule]
  )

  const handleReorderWeeklyTask = useCallback(
    (id: string, direction: 'up' | 'down', filterDay: WeekdayIndex | 'all') => {
      updateWeeklySchedule((prev) => {
        const list = sortWeeklyTasks(prev)
        const visibleIndices: number[] = []
        list.forEach((item, idx) => {
          if (filterDay === 'all' || item.days.includes(filterDay)) {
            visibleIndices.push(idx)
          }
        })

        const posInVisible = visibleIndices.findIndex((i) => list[i].id === id)
        if (posInVisible === -1) return list
        const swapPosInVisible =
          direction === 'up' ? posInVisible - 1 : posInVisible + 1
        if (swapPosInVisible < 0 || swapPosInVisible >= visibleIndices.length) {
          return list
        }

        const idxA = visibleIndices[posInVisible]
        const idxB = visibleIndices[swapPosInVisible]
        const next = [...list]
        const temp = next[idxA]
        next[idxA] = next[idxB]
        next[idxB] = temp
        return next.map((item, idx) => ({ ...item, order: idx }))
      })
    },
    [updateWeeklySchedule]
  )

  // --- Settings & Navigation Actions ---
  const handleSetTheme = useCallback((theme: ThemeMode) => {
    setData((prev) => ({ ...prev, theme }))
  }, [])

  const handleImportData = useCallback((nextData: AppData) => {
    const currentKey = getTodayKey()
    setTodayKey(currentKey)
    setData(reconcileDateRollover(nextData, currentKey))
  }, [])

  const handleResetAllData = useCallback(() => {
    const currentKey = getTodayKey()
    setTodayKey(currentKey)
    setData((prev) => ({
      ...createInitialAppData(currentKey),
      theme: prev.theme,
    }))
  }, [])

  const handleTriggerInstall = useCallback(async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null)
    }
  }, [installPrompt])

  const handleInspectDate = useCallback((dateKey: string) => {
    setCalendarFocusDate(dateKey)
    setActiveTab('calendar')
  }, [])

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--ink-primary)] safe-top">
      <main className="mx-auto w-full max-w-[460px] px-4 pt-5 pb-28">
        {activeTab === 'today' && (
          <TodayView
            todayKey={todayKey}
            todayRecord={todayRecord}
            history={data.history}
            hasWeeklySchedule={data.weeklyTasks.length > 0}
            onToggleSingleTask={handleToggleSingleTask}
            onIncrementTask={handleIncrementTask}
            onDecrementTask={handleDecrementTask}
            onAddOneOffTask={handleAddOneOffTask}
            onDeleteOneOffTask={handleDeleteOneOffTask}
            onToggleRestDayDone={handleToggleRestDayDone}
            onOpenSchedule={() => setActiveTab('schedule')}
            onInspectDate={handleInspectDate}
          />
        )}

        {activeTab === 'schedule' && (
          <ScheduleView
            weeklyTasks={data.weeklyTasks}
            todayWeekday={todayWeekday}
            onAddWeeklyTask={handleAddWeeklyTask}
            onUpdateWeeklyTask={handleUpdateWeeklyTask}
            onToggleTaskDay={handleToggleTaskDay}
            onDeleteWeeklyTask={handleDeleteWeeklyTask}
            onReorderWeeklyTask={handleReorderWeeklyTask}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarView
            key={calendarFocusDate ?? 'calendar-default'}
            todayKey={todayKey}
            history={data.history}
            initialSelectedDate={calendarFocusDate}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            data={data}
            todayKey={todayKey}
            isOnline={isOnline}
            installPrompt={installPrompt}
            onTriggerInstall={handleTriggerInstall}
            onSetTheme={handleSetTheme}
            onImportData={handleImportData}
            onResetAllData={handleResetAllData}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onChange={(tab) => {
          if (tab !== 'calendar') setCalendarFocusDate(null)
          setActiveTab(tab)
        }}
      />
    </div>
  )
}
