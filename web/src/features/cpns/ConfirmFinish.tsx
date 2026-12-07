import { useEffect, useState } from "react";
import type { ExamSession } from "../../lib/buildCpns";
import { Button } from "../../ui/Button";
import { Sheet } from "../../ui/Sheet";

interface Props { s: ExamSession; open: boolean; onClose: () => void; onConfirm: () => void; onJump?: (i: number) => void }

function fmtLeft(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(t / 60)} menit ${t % 60} detik`;
}

/** Ringkasan sebelum menyelesaikan ujian. */
export function ConfirmFinish({ s, open, onClose, onConfirm, onJump }: Props) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!open) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [open]);
  const answered = s.answers.filter((a) => a != null).length;
  const empty = s.questions.length - answered;
  const ragu = s.ragu.filter(Boolean).length;
  const stats: [string, number, string][] = [
    ["Dijawab", answered, "text-graphite"],
    ["Kosong", empty, empty ? "text-bad" : "text-graphite"],
    ["Ragu-ragu", ragu, ragu ? "text-doubt" : "text-graphite"],
  ];
  return (
    <Sheet open={open} title="Selesaikan ujian?" onClose={onClose}>
      <dl className="grid grid-cols-3 gap-2 text-center">
        {stats.map(([label, n, color]) => (
          <div key={label} className="rounded-xl bg-surface-2 p-3">
            <dt className="text-xs font-semibold text-graphite-2">{label}</dt><dd className={`text-2xl font-extrabold tabular-nums ${color}`}>{n}</dd>
          </div>
        ))}
      </dl>
      {onJump && (empty > 0 || ragu > 0) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {empty > 0 && <Button variant="secondary" onClick={() => onJump(s.answers.findIndex((a) => a == null))}>Ke soal kosong pertama</Button>}
          {ragu > 0 && <Button variant="secondary" onClick={() => onJump(s.ragu.findIndex(Boolean))}>Ke soal ragu pertama</Button>}
        </div>
      )}
      {s.deadline && <p className="mt-4 text-sm text-graphite-2">Sisa waktu: {fmtLeft(s.deadline - now)}</p>}
      <p className="mt-2 text-sm leading-relaxed text-graphite-2">
        {empty ? "Soal kosong dihitung 0. " : ""}Setelah selesai, jawaban tidak bisa diubah lagi.
      </p>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <Button variant="secondary" onClick={onClose}>Kembali ke soal</Button>
        <Button variant="ink" onClick={onConfirm}>Ya, selesaikan</Button>
      </div>
    </Sheet>
  );
}
