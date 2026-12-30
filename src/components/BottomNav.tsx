import { CalendarDays, CheckCircle2, ListTodo, Settings } from 'lucide-react'
import type { TabId } from '../types'

interface BottomNavProps {
  activeTab: TabId
  onChange: (tab: TabId) => void
}

const NAV_ITEMS: Array<{
  id: TabId
  label: string
  icon: typeof CheckCircle2
}> = [
  { id: 'today', label: 'Today', icon: CheckCircle2 },
  { id: 'schedule', label: 'Schedule', icon: ListTodo },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200/90 bg-white/92 backdrop-blur-md dark:border-[#2a2d28] dark:bg-[#161815]/92 safe-bottom"
    >
      <div className="mx-auto grid max-w-[460px] grid-cols-4 px-2 py-1.5">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id
          return (
            <button
              key={id}
              id={`nav-tab-${id}`}
              type="button"
              onClick={() => onChange(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl px-2 py-1.5 transition-colors ${
                isActive
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
              }`}
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                  isActive
                    ? 'bg-emerald-100/90 dark:bg-emerald-500/20'
                    : 'bg-transparent group-hover:bg-stone-100 dark:group-hover:bg-white/5'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.4 : 1.9} />
              </span>
              <span
                className={`text-[11px] leading-none tracking-tight ${
                  isActive ? 'font-semibold' : 'font-medium'
                }`}
              >
                {label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
