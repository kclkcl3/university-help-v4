import React, { createContext, useContext, useState, useCallback } from 'react';

interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  confirmClass?: string;
  cancelLabel?: string;
}

interface ConfirmContextValue {
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

interface ConfirmState extends ConfirmOptions {
  resolve: (val: boolean) => void;
}

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ConfirmState | null>(null);

  const confirm = useCallback((opts: ConfirmOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      setState({ ...opts, resolve });
    });
  }, []);

  const handle = (val: boolean) => {
    state?.resolve(val);
    setState(null);
  };

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      {state && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9998] p-4">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-sm w-full">
            {state.title && (
              <h3 className="font-semibold text-gray-900 text-lg mb-2">{state.title}</h3>
            )}
            <p className="text-gray-600 text-sm mb-5">{state.message}</p>
            <div className="flex gap-3">
              <button
                onClick={() => handle(true)}
                className={state.confirmClass ?? 'btn-danger flex-1'}
              >
                {state.confirmLabel ?? 'Подтвердить'}
              </button>
              <button onClick={() => handle(false)} className="btn-secondary flex-1">
                {state.cancelLabel ?? 'Отмена'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmContextValue {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within ConfirmProvider');
  return ctx;
}
