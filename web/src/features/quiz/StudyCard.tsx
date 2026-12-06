import { Timer } from "../../ui/Timer";
import { Button } from "../../ui/Button";

interface Props { content: string; deadline: number; onDone: () => void }

/** Fase hafalan: materi tampil sampai waktu habis (atau ditekan "Saya sudah hafal"). */
export function StudyCard({ content, deadline, onDone }: Props) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-ink/50 bg-ink-soft/40 p-5 sm:p-7">
      <p className="text-sm font-semibold text-ink">Hafalkan ini</p>
      <p className="mt-3 whitespace-pre-line text-xl leading-relaxed font-bold sm:text-2xl">{content}</p>
      <div className="mt-6"><Timer variant="bar" deadline={deadline} onExpire={onDone} /></div>
      <Button variant="secondary" className="mt-4" onClick={onDone}>Saya sudah hafal</Button>
    </div>
  );
}
