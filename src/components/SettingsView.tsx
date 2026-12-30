import { useRef, useState, type ChangeEvent } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Moon,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react'
import type { AppData, ThemeMode } from '../types'
import { exportAppDataJson, validateAndNormalizeBackup } from '../utils/storage'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

interface SettingsViewProps {
  data: AppData
  todayKey: string
  isOnline: boolean
  installPrompt: BeforeInstallPromptEvent | null
  onTriggerInstall: () => Promise<void>
  onSetTheme: (theme: ThemeMode) => void
  onImportData: (nextData: AppData) => void
  onResetAllData: () => void
}

export function SettingsView({
  data,
  todayKey,
  isOnline,
  installPrompt,
  onTriggerInstall,
  onSetTheme,
  onImportData,
  onResetAllData,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [pendingImport, setPendingImport] = useState<AppData | null>(null)
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const historyDaysCount = Object.keys(data.history).length
  const weeklyCount = data.weeklyTasks.length

  function handleExport() {
    try {
      const json = exportAppDataJson(data)
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `daytick-backup-${todayKey}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      setStatusMessage({
        type: 'success',
        text: `Exported backup (${weeklyCount} tasks, ${historyDaysCount} saved days).`,
      })
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Could not create backup file on this device.',
      })
    }
  }

  function handleFileSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        const result = validateAndNormalizeBackup(parsed, todayKey)
        if (!result.ok) {
          setPendingImport(null)
          setStatusMessage({ type: 'error', text: result.error })
          return
        }
        setPendingImport(result.data)
        setStatusMessage(null)
      } catch {
        setPendingImport(null)
        setStatusMessage({
          type: 'error',
          text: 'Could not read JSON file. Please choose a valid DayTick backup.',
        })
      }
    }
    reader.readAsText(file)
  }

  function confirmImportBackup() {
    if (!pendingImport) return
    onImportData(pendingImport)
    const tasksNum = pendingImport.weeklyTasks.length
    const daysNum = Object.keys(pendingImport.history).length
    setPendingImport(null)
    setStatusMessage({
      type: 'success',
      text: `Restored ${tasksNum} weekly tasks and ${daysNum} history snapshots.`,
    })
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="pt-1">
        <h1 className="text-[28px] font-bold leading-tight tracking-tight text-stone-900 dark:text-stone-100">
          Settings
        </h1>
        <p className="mt-0.5 text-sm font-medium text-stone-500 dark:text-stone-400">
          Appearance, local backups &amp; offline PWA
        </p>
      </header>

      {/* Theme Toggle Card */}
      <section className="rounded-3xl border border-stone-200/85 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-[#2a2d28] dark:bg-[#1a1c19]">
        <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100">
          Appearance
        </h2>
        <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
          Switch between light paper and dark charcoal themes.
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            id="btn-theme-light"
            type="button"
            onClick={() => onSetTheme('light')}
            aria-pressed={data.theme === 'light'}
            className={`flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border text-sm font-semibold transition-all ${
              data.theme === 'light'
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-500/20 dark:text-emerald-300'
                : 'border-stone-200 bg-stone-50/70 text-stone-600 hover:bg-stone-100 dark:border-[#2e322c] dark:bg-[#141613] dark:text-stone-400'
            }`}
          >
            <Sun className="h-4 w-4" />
            <span>Light</span>
          </button>

          <button
            id="btn-theme-dark"
            type="button"
            onClick={() => onSetTheme('dark')}
            aria-pressed={data.theme === 'dark'}
            className={`flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border text-sm font-semibold transition-all ${
              data.theme === 'dark'
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-500/20 dark:text-emerald-300'
                : 'border-stone-200 bg-stone-50/70 text-stone-600 hover:bg-stone-100 dark:border-[#2e322c] dark:bg-[#141613] dark:text-stone-400'
            }`}
          >
            <Moon className="h-4 w-4" />
            <span>Dark</span>
          </button>
        </div>
      </section>

      {/* JSON Backup & Restore Card */}
      <section className="rounded-3xl border border-stone-200/85 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-[#2a2d28] dark:bg-[#1a1c19]">
        <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100">
          Backup &amp; Restore
        </h2>
        <p className="mt-0.5 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
          All schedules and daily history are stored locally in this browser (
          <span className="font-semibold tabular-nums text-stone-700 dark:text-stone-300">
            {weeklyCount} repeating {weeklyCount === 1 ? 'task' : 'tasks'}
          </span>
          ,{' '}
          <span className="font-semibold tabular-nums text-stone-700 dark:text-stone-300">
            {historyDaysCount} saved {historyDaysCount === 1 ? 'day' : 'days'}
          </span>
          ). Export a JSON backup anytime to move devices or keep a safe copy.
        </p>

        <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            id="btn-export-json"
            type="button"
            onClick={handleExport}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 active:scale-[0.98] dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            <Download className="h-4 w-4" />
            <span>Export JSON</span>
          </button>

          <button
            id="btn-import-json"
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm font-semibold text-stone-800 transition-colors hover:bg-stone-100 active:scale-[0.98] dark:border-[#323630] dark:bg-[#232622] dark:text-stone-200 dark:hover:bg-[#2c302a]"
          >
            <Upload className="h-4 w-4" />
            <span>Import JSON</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileSelected}
            className="hidden"
          />
        </div>

        {/* Pending Import Confirmation */}
        {pendingImport && (
          <div className="animate-banner-enter mt-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 dark:border-emerald-500/30 dark:bg-emerald-500/12">
            <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
              Backup ready to restore:{' '}
              {pendingImport.weeklyTasks.length} weekly tasks &amp;{' '}
              {Object.keys(pendingImport.history).length} history days.
            </p>
            <p className="mt-1 text-[11px] text-emerald-800/80 dark:text-emerald-200/75">
              This replaces your current schedule and history on this device.
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={confirmImportBackup}
                className="min-h-[40px] flex-1 rounded-xl bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600"
              >
                Restore Backup
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-700 dark:border-[#323630] dark:bg-[#1a1c19] dark:text-stone-300"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Feedback Banner */}
        {statusMessage && (
          <div
            role="status"
            className={`mt-3 flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-medium ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}
      </section>

      {/* Offline & Install PWA Info */}
      <section className="rounded-3xl border border-stone-200/85 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-[#2a2d28] dark:bg-[#1a1c19]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100">
            Offline &amp; Phone Install
          </h2>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              isOnline
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
            }`}
          >
            {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {isOnline ? 'Online' : 'Offline mode'}
          </span>
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
          DayTick runs 100% locally with no account or server. On Android Chrome,
          open your permanent HTTPS URL and tap{' '}
          <strong className="font-semibold text-stone-700 dark:text-stone-300">
            Menu (⋮) → Install app
          </strong>{' '}
          (or Add to Home screen) to use it offline like a native app.
        </p>

        {installPrompt && (
          <button
            type="button"
            onClick={() => void onTriggerInstall()}
            className="mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-emerald-600/40 bg-emerald-50 px-4 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
          >
            <Smartphone className="h-4 w-4" />
            <span>Install DayTick on This Device</span>
          </button>
        )}
      </section>

      {/* Reset Local Data */}
      <section className="rounded-3xl border border-stone-200/85 bg-white p-4 dark:border-[#2a2d28] dark:bg-[#1a1c19]">
        <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100">
          Reset Local Data
        </h2>
        <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
          Permanently clear all weekly tasks and saved daily snapshots on this
          browser.
        </p>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="mt-3 inline-flex min-h-[42px] items-center gap-2 rounded-2xl border border-red-200 bg-red-50/70 px-4 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100/70 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear All Data</span>
          </button>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetAllData()
                setConfirmReset(false)
                setStatusMessage({
                  type: 'success',
                  text: 'All local schedules and history were cleared.',
                })
              }}
              className="min-h-[42px] rounded-2xl bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700"
            >
              Yes, Erase Everything
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="min-h-[42px] rounded-2xl border border-stone-200 px-4 text-xs font-semibold text-stone-600 dark:border-[#323630] dark:text-stone-300"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
