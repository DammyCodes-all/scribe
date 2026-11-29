import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

interface ToastItem { id: number; message: string; kind: 'info' | 'success' | 'error'; }

const ToastContext = createContext<{ toast: (message: string, kind?: ToastItem['kind']) => void } | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

let seq = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const toast = useCallback((message: string, kind: ToastItem['kind'] = 'info') => {
    seq += 1;
    const id = seq;
    setItems((arr) => [...arr, { id, message, kind }]);
    setTimeout(() => setItems((arr) => arr.filter((t) => t.id !== id)), 4000);
  }, []);
  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex flex-col gap-2">
        {items.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-lg px-4 py-2 text-sm text-white shadow-lg ${
              t.kind === 'success' ? 'bg-teal' : t.kind === 'error' ? 'bg-red-600' : 'bg-navy'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
