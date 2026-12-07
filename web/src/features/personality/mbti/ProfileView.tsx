import { useState } from "react";
import { Link } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { Check, Share2 } from "lucide-react";
import type { MbtiData, MbtiResult } from "../../../lib/mbti";
import { Button } from "../../../ui/Button";
import { Hero } from "./Hero";
import { RadarSection } from "./Radars";
import { Famous, FunFacts, Functions, Growth, Relations, Superpowers, Work } from "./Sections";
import { TypeGrid } from "./TypeGrid";
import { accentVars, type MbtiFullProfile, type MbtiIndex } from "./types";

const NAV = [["kekuatan", "Kekuatan"], ["radar", "Radar"], ["fungsi", "Cara berpikir"], ["karier", "Karier"], ["tokoh", "Tokoh"], ["relasi", "Relasi"], ["tumbuh", "Tumbuh"]] as const;

function ShareButton({ p }: { p: MbtiFullProfile }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = `${location.origin}${location.pathname}#/mbti/tipe/${p.type}`;
    const text = `Tipe kepribadianku ${p.type}, ${p.nickname}: "${p.tagline}"`;
    try {
      if (navigator.share) await navigator.share({ title: `${p.type} · ${p.nickname}`, text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch { /* dibatalkan pengguna */ }
  };
  return (
    <Button variant="secondary" onClick={share}>
      {copied ? <Check className="size-4" aria-hidden="true" /> : <Share2 className="size-4" aria-hidden="true" />}
      <span role="status">{copied ? "Tautan disalin" : "Bagikan"}</span>
    </Button>
  );
}

/** Profil lengkap satu tipe MBTI. Dengan `user`, ditambah radar & rincian jawaban tes. */
export function ProfileView({ p, index, user }: { p: MbtiFullProfile; index?: MbtiIndex | null; user?: { result: MbtiResult; data: MbtiData } }) {
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  return (
    <MotionConfig reducedMotion="user">
      <div className="mbti-theme space-y-10" style={accentVars(p.accent)}>
        <Hero p={p} index={index} mine={!!user} />

        <nav aria-label="Bagian profil" className="sticky top-14 z-30 -mx-4 border-b border-line bg-paper/90 px-4 py-2 backdrop-blur-md sm:top-16 sm:mx-0 sm:rounded-full sm:border sm:px-2">
          <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none]">
            {NAV.map(([id, label]) => (
              <button key={id} type="button" onClick={() => go(id)}
                className="shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold text-graphite-2 transition-colors hover:bg-[var(--acc-soft)] hover:text-[var(--acc)]">
                {label}
              </button>
            ))}
            <span className="ml-auto hidden shrink-0 sm:block"><ShareButton p={p} /></span>
          </div>
        </nav>

        <Superpowers p={p} />
        <RadarSection p={p} index={index} user={user} />
        <Functions p={p} />
        <Work p={p} disclaimer={user?.result.career_disclaimer} />
        <Famous p={p} disclaimer={user?.result.famous_examples_disclaimer} />
        <Relations p={p} index={index} />
        <Growth p={p} />
        <FunFacts p={p} />

        <div className="flex flex-wrap gap-2 sm:hidden"><ShareButton p={p} /></div>

        {user && <p className="rounded-xl border border-dashed border-line p-4 text-sm leading-relaxed text-graphite-2">{user.result.note}</p>}

        {index && (
          <section aria-labelledby="jelajah-h" className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 id="jelajah-h" className="text-xl font-extrabold">Jelajahi 15 tipe lainnya</h2>
              <Link to="/mbti/tipe" className="text-sm font-semibold text-[var(--acc)] hover:underline">Lihat semua</Link>
            </div>
            <TypeGrid index={index} current={p.type} compact />
          </section>
        )}
      </div>
    </MotionConfig>
  );
}
