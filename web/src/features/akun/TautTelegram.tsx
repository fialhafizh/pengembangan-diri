import { useState } from "react";
import { Send } from "lucide-react";
import { GalatAkun, panggil } from "../../akun/klien";
import { Button } from "../../ui/Button";
import { PesanGalat } from "./ui";

/** Tombol menautkan Telegram (opsional): membuka bot dengan tautan sekali pakai. */
export function TautTelegram({ onSelesai }: { onSelesai?: () => void }) {
  const [galat, setGalat] = useState<string | null>(null);
  const [dibuka, setDibuka] = useState(false);
  async function tautkan() {
    setGalat(null);
    // Jendela dibuka dulu (sinkron dengan klik) supaya tidak diblokir browser HP.
    const w = window.open("", "_blank");
    try {
      const { url } = await panggil<{ url: string }>("/akun/telegram/tautan", {});
      if (w) w.location.href = url;
      else location.href = url;
      setDibuka(true);
    } catch (e) {
      w?.close();
      setGalat(e instanceof GalatAkun ? e.message : "Gagal membuat tautan");
    }
  }
  return (
    <div className="space-y-2">
      <Button variant="secondary" onClick={tautkan}><Send className="size-4" aria-hidden="true" /> Tautkan Telegram</Button>
      {dibuka && (
        <p className="text-xs text-graphite-2">
          Tekan <b>Start</b> di Telegram, lalu{" "}
          <button type="button" className="font-semibold text-blue underline" onClick={onSelesai}>periksa lagi</button>.
          Tautan berlaku 10 menit.
        </p>
      )}
      <PesanGalat pesan={galat} />
    </div>
  );
}
