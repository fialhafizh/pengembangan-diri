import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import jsQR from "jsqr";
import { Camera, QrCode, Send, Square } from "lucide-react";
import { applyBundle, collectBundle, FrameCollector, pack, toFrames, unpack } from "../../lib/transfer";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { cx } from "../../ui/cx";

const FRAME_CHARS = 500;
const FRAME_MS = 450;

/** Kirim: kode QR yang berganti-ganti berisi semua data latihan. */
function Sender() {
  const [frames, setFrames] = useState<string[] | null>(null);
  const [i, setI] = useState(0);
  const [size, setSize] = useState(0);
  useEffect(() => {
    let alive = true;
    (async () => {
      const packed = await pack(JSON.stringify(collectBundle()));
      const texts = toFrames(packed, FRAME_CHARS);
      const urls = await Promise.all(texts.map((t) => QRCode.toDataURL(t, { errorCorrectionLevel: "L", margin: 2, width: 560 })));
      if (alive) { setFrames(urls); setSize(packed.length); }
    })().catch(() => alive && setFrames([]));
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    if (!frames || frames.length < 2) return;
    const id = window.setInterval(() => setI((x) => (x + 1) % frames.length), FRAME_MS);
    return () => window.clearInterval(id);
  }, [frames]);
  if (!frames) return <p className="py-8 text-center text-sm text-graphite-2">Menyiapkan kode QR…</p>;
  if (!frames.length) return <p className="text-sm text-bad">Gagal membuat kode QR di browser ini. Pakai "Unduh cadangan".</p>;
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <img src={frames[i]} alt={`Kode QR bagian ${i + 1} dari ${frames.length}`} className="size-64 rounded-xl bg-white p-1 sm:size-72" />
      <p className="text-sm font-semibold tabular-nums">Bagian {i + 1} dari {frames.length}</p>
      <div className="flex gap-1" aria-hidden="true">
        {frames.map((_, k) => <span key={k} className={cx("h-1.5 w-4 rounded-full", k === i ? "bg-graphite" : "bg-line")} />)}
      </div>
      <p className="max-w-sm text-sm text-graphite-2">
        Di perangkat baru, buka <b>Perkembangan → Pindah perangkat → Terima</b>, lalu arahkan kamera ke kode ini sampai semua bagian terbaca.
        {frames.length > 1 ? " Kode berganti otomatis." : ""} ({Math.ceil(size / 1024)} KB)
      </p>
    </div>
  );
}

/** Terima: pindai kode QR dengan kamera sampai semua bagian terkumpul. */
function Receiver({ onDone }: { onDone: (msg: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [prog, setProg] = useState({ got: 0, total: 0 });
  const stream = useRef<MediaStream | null>(null);

  const stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setOn(false); };
  useEffect(() => stop, []);

  const start = async () => {
    setErr(null);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      stream.current = s;
      setOn(true);
      const v = video.current!;
      v.srcObject = s;
      await v.play();
      const col = new FrameCollector();
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      const tick = async () => {
        if (!stream.current) return;
        if (v.videoWidth) {
          const scale = Math.min(1, 720 / v.videoWidth);
          canvas.width = v.videoWidth * scale;
          canvas.height = v.videoHeight * scale;
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          const code = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height, { inversionAttempts: "dontInvert" });
          if (code && col.add(code.data)) setProg({ got: col.received, total: col.total });
          if (col.done) {
            stop();
            try {
              const r = applyBundle(await unpack(col.joined()));
              onDone(`Berhasil: ${r.attempts} hasil latihan, ${r.review} soal antrean ulang, dan ${r.bookmarks} favorit ditambahkan.`);
            } catch {
              setErr("Data rusak atau bukan dari aplikasi ini. Coba pindai ulang.");
            }
            return;
          }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } catch {
      stop();
      setErr("Kamera tidak bisa dibuka. Izinkan akses kamera di browser, atau pakai \"Impor cadangan\".");
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className={cx("relative aspect-square w-64 overflow-hidden rounded-2xl bg-graphite sm:w-72", !on && "hidden")}>
        <video ref={video} muted playsInline className="size-full object-cover" />
        <span className="pointer-events-none absolute inset-8 rounded-xl border-2 border-white/80" aria-hidden="true" />
      </div>
      {prog.total > 0 && (
        <div className="w-64" role="status">
          <div className="h-2 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-good transition-[width]" style={{ width: `${(prog.got / prog.total) * 100}%` }} /></div>
          <p className="mt-1 text-sm font-semibold tabular-nums">{prog.got} dari {prog.total} bagian terbaca</p>
        </div>
      )}
      {on ? <Button variant="secondary" onClick={stop}><Square className="size-4" aria-hidden="true" />Berhenti</Button>
        : <Button onClick={start}><Camera className="size-4" aria-hidden="true" />Buka kamera & pindai</Button>}
      {err && <p role="alert" className="text-sm font-semibold text-bad">{err}</p>}
      <p className="max-w-sm text-sm text-graphite-2">Data digabung dengan yang sudah ada di perangkat ini, tidak ada yang terhapus.</p>
    </div>
  );
}

/** Pindah riwayat, antrean ulang, dan favorit ke perangkat lain lewat kode QR, tanpa akun. */
export default function TransferCard({ onImported }: { onImported: () => void }) {
  const [tab, setTab] = useState<"kirim" | "terima" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <Card className="space-y-3 p-5">
      <h2 className="flex items-center gap-2 font-bold"><QrCode className="size-4" aria-hidden="true" />Pindah perangkat lewat kode QR</h2>
      <p className="text-sm text-graphite-2">Pindahkan riwayat latihan, antrean ulang, dan soal favorit dari HP ke laptop (atau sebaliknya) tanpa akun. Data tidak dikirim ke server mana pun.</p>
      <div className="flex flex-wrap gap-2">
        <Button variant={tab === "kirim" ? "ink" : "secondary"} onClick={() => { setTab(tab === "kirim" ? null : "kirim"); setMsg(null); }}><Send className="size-4" aria-hidden="true" />Kirim dari perangkat ini</Button>
        <Button variant={tab === "terima" ? "ink" : "secondary"} onClick={() => { setTab(tab === "terima" ? null : "terima"); setMsg(null); }}><Camera className="size-4" aria-hidden="true" />Terima di perangkat ini</Button>
      </div>
      {tab === "kirim" && <div className="rounded-2xl border border-line p-4"><Sender /></div>}
      {tab === "terima" && <div className="rounded-2xl border border-line p-4"><Receiver onDone={(m) => { setMsg(m); setTab(null); onImported(); }} /></div>}
      {msg && <p role="status" className="rounded-xl bg-good-soft p-3 text-sm font-semibold text-good">{msg}</p>}
    </Card>
  );
}
