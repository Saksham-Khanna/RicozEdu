"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { Button, Modal } from "@/components/ui";

type Toast = { id: number; kind: "success" | "error" | "info"; message: string };
type ConfirmOpts = { title: string; message: ReactNode; confirmLabel?: string; danger?: boolean };

type Ctx = {
  toast: { success: (m: string) => void; error: (m: string) => void; info: (m: string) => void };
  confirm: (o: ConfirmOpts) => Promise<boolean>;
};
const FeedbackCtx = createContext<Ctx | null>(null);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [dialog, setDialog] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const idRef = useRef(0);

  const push = useCallback((kind: Toast["kind"], message: string) => {
    const id = ++idRef.current;
    setToasts((t) => [...t, { id, kind, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const confirm = useCallback(
    (o: ConfirmOpts) => new Promise<boolean>((resolve) => setDialog({ ...o, resolve })),
    [],
  );
  const close = (v: boolean) => {
    dialog?.resolve(v);
    setDialog(null);
  };

  const value: Ctx = {
    toast: { success: (m) => push("success", m), error: (m) => push("error", m), info: (m) => push("info", m) },
    confirm,
  };
  const icon = { success: CheckCircle2, error: XCircle, info: Info };
  const tone = { success: "text-emerald-600", error: "text-red-600", info: "text-zinc-500" };

  return (
    <FeedbackCtx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2">
        {toasts.map((t) => {
          const Icon = icon[t.kind];
          return (
            <div key={t.id} role="status" className="animate-in pointer-events-auto flex items-start gap-3 rounded-lg border border-zinc-200 bg-white p-3 text-sm shadow-lg">
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${tone[t.kind]}`} />
              <p className="flex-1 text-zinc-700">{t.message}</p>
              <button aria-label="Dismiss" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} className="text-zinc-400 hover:text-zinc-600">
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
      <Modal open={!!dialog} onClose={() => close(false)} title={dialog?.title ?? ""} size="sm">
        <div className="flex gap-3">
          <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${dialog?.danger ? "bg-red-50 text-red-600" : "bg-brand-50 text-brand-700"}`}>
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div className="text-sm text-zinc-600">{dialog?.message}</div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => close(false)}>Cancel</Button>
          <Button variant={dialog?.danger ? "danger" : "primary"} onClick={() => close(true)}>
            {dialog?.confirmLabel ?? "Confirm"}
          </Button>
        </div>
      </Modal>
    </FeedbackCtx.Provider>
  );
}

export function useFeedback() {
  const c = useContext(FeedbackCtx);
  if (!c) throw new Error("FeedbackProvider missing");
  return c;
}
export const useToast = () => useFeedback().toast;
export const useConfirm = () => useFeedback().confirm;
