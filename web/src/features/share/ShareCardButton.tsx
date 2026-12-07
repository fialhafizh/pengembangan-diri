import { useEffect, useRef, useState } from "react";
import { Download, Image as ImageIcon, Share2 } from "lucide-react";
import { drawCard, type CardInput } from "../../lib/shareCard";
import { Button } from "../../ui/Button";
import { Sheet } from "../../ui/Sheet";

/** Tombol "Buat kartu hasil": gambar siap unggah ke Story / status WhatsApp. */
export function ShareCardButton({ card, fileName }: { card: CardInput; fileName: string }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const blob = useRef<Blob | null>(null);
  const key = JSON.stringify(card); // objek kartu baru tiap render: bandingkan isinya

  useEffect(() => {
    if (!open) return;
    let alive = true;
    let made: string | null = null;
    (async () => {
      await document.fonts?.ready;
      const canvas = document.createElement("canvas");
      if (!drawCard(canvas, card)) { setFailed(true); return; }
      canvas.toBlob((b) => {
        if (!alive || !b) { if (alive) setFailed(true); return; }
        blob.current = b;
        made = URL.createObjectURL(b);
        setUrl(made);
      }, "image/png");
    })();
    return () => { alive = false; if (made) URL.revokeObjectURL(made); setUrl(null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, key]);

  const file = () => new File([blob.current!], `${fileName}.png`, { type: "image/png" });
  const canShareFile = () => !!blob.current && !!navigator.canShare?.({ files: [file()] });
  const share = async () => {
    try { await navigator.share({ files: [file()], title: card.title }); } catch { /* dibatalkan */ }
  };
  const download = () => {
    const a = document.createElement("a");
    a.href = url!;
    a.download = `${fileName}.png`;
    a.click();
  };

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}><ImageIcon className="size-4" aria-hidden="true" />Kartu hasil</Button>
      <Sheet open={open} title="Kartu hasil untuk dibagikan" onClose={() => setOpen(false)}>
        {failed ? <p className="text-sm text-bad">Browser ini tidak bisa membuat gambar. Coba browser lain.</p> : !url ? (
          <p className="py-10 text-center text-sm text-graphite-2">Membuat gambar…</p>
        ) : (
          <div className="space-y-3">
            <img src={url} alt={`Kartu hasil ${card.big} ${card.title}`} className="mx-auto w-full max-w-xs rounded-2xl border border-line shadow-paper" />
            <p className="text-center text-sm text-graphite-2">Ukuran 1080×1350, pas untuk Instagram, Story, dan status WhatsApp.</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {canShareFile() && <Button onClick={share}><Share2 className="size-4" aria-hidden="true" />Bagikan</Button>}
              <Button variant={canShareFile() ? "secondary" : "primary"} onClick={download}><Download className="size-4" aria-hidden="true" />Unduh gambar</Button>
            </div>
          </div>
        )}
      </Sheet>
    </>
  );
}
