import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

type ToastTone = 'ok' | 'info' | 'warn'
interface ToastItem {
  id: number
  title: string
  body?: string
  tone: ToastTone
}

interface ToastApi {
  push: (title: string, body?: string, tone?: ToastTone) => void
}

const ToastContext = createContext<ToastApi | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const push = useCallback((title: string, body?: string, tone: ToastTone = 'ok') => {
    const id = Date.now() + Math.random()
    setItems((prev) => [...prev.slice(-2), { id, title, body, tone }])
    window.setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id))
    }, 4600)
  }, [])

  const api = useMemo(() => ({ push }), [push])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div aria-live="polite" aria-atomic="true" className="pointer-events-none fixed bottom-4 right-4 z-[90] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
        <AnimatePresence>
          {items.map((item) => {
            const Icon = item.tone === 'warn' ? TriangleAlert : item.tone === 'info' ? Info : CheckCircle2
            const color = item.tone === 'warn' ? '#ffd166' : item.tone === 'info' ? '#3db7ff' : '#5dffb2'
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                role="status"
                className="pointer-events-auto panel flex items-start gap-3 p-3.5"
              >
                <span
                  className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg"
                  style={{ background: `${color}18`, border: `1px solid ${color}33`, color }}
                >
                  <Icon size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[0.78rem] font-bold text-[#e6f1ff]">{item.title}</div>
                  {item.body && <div className="mt-0.5 text-[0.7rem] leading-relaxed text-[#8297b6]">{item.body}</div>}
                </div>
                <button
                  type="button"
                  className="text-[#7e93b5] transition-colors hover:text-[#d6e5f8]"
                  onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                  aria-label="Dismiss"
                >
                  <X size={14} />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const value = useContext(ToastContext)
  if (!value) throw new Error('useToast must be used inside ToastProvider')
  return value
}
