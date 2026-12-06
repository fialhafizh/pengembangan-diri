import type { ReactNode } from "react";
import { Button } from "./Button";

export function ErrorState({ message, onRetry }: { message?: string; onRetry: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-md rounded-2xl border border-bad/40 bg-bad-soft p-6 text-center">
      <p className="text-lg font-bold text-graphite">Data soal belum termuat</p>
      <p className="mt-1 text-sm text-graphite-2">{message ?? "Periksa koneksi internet, lalu muat ulang."}</p>
      <Button className="mt-4" onClick={onRetry}>Coba lagi</Button>
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-dashed border-line p-8 text-center">
      <p className="text-lg font-bold">{title}</p>
      {body && <p className="mt-1 text-sm text-graphite-2">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Loading({ label = "Memuat soal…" }: { label?: string }) {
  return (
    <div className="grid min-h-[40vh] place-items-center" role="status" aria-live="polite">
      <div className="flex items-center gap-3 text-graphite-2">
        <span className="bubble animate-pulse" data-filled="true" aria-hidden="true"><span /></span>
        {label}
      </div>
    </div>
  );
}
