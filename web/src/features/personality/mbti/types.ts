import type { LucideIcon } from "lucide-react";
import {
  Atom, Crown, Feather, Flower2, HeartHandshake, Landmark, Lightbulb, Palette, PartyPopper, ShieldCheck, Sparkles, Sun, Telescope, Users, Wrench, Zap,
} from "lucide-react";

export type Group = "analis" | "diplomat" | "penjaga" | "penjelajah";
export type TraitKey = "visi" | "empati" | "logika" | "ketelitian" | "kepemimpinan" | "kreativitas" | "spontanitas" | "sosial";

export interface MbtiFullProfile {
  type: string;
  title: string;
  summary: string;
  nickname: string;
  group: Group;
  icon: string;
  /** [terang, gelap] */
  accent: [string, string];
  population: number;
  tagline: string;
  hero: string;
  motto: string;
  superpowers: { title: string; desc: string }[];
  traits: Record<TraitKey, number>;
  functions: { code: string; name: string; desc: string }[];
  work: { style: string; ideal: string[]; avoid: string[] };
  careers: { title: string; why: string }[];
  famous: { name: string; kind: "nyata" | "fiksi" | "anime"; why: string }[];
  love: string;
  friendship: string;
  compatible: { type: string; why: string }[];
  blindspots: { title: string; tip: string }[];
  stress: string;
  growth: string[];
  funfacts: string[];
}

export interface MbtiIndexEntry { nickname: string; group: Group; icon: string; accent: [string, string]; tagline: string; population: number }
export interface MbtiIndex {
  groups: Record<Group, { label: string; desc: string }>;
  types: Record<string, MbtiIndexEntry>;
}

export const TRAIT_LABEL: Record<TraitKey, string> = {
  visi: "Visi", empati: "Empati", logika: "Logika", ketelitian: "Ketelitian", kepemimpinan: "Kepemimpinan",
  kreativitas: "Kreativitas", spontanitas: "Spontanitas", sosial: "Energi sosial",
};

export const ICONS: Record<string, LucideIcon> = {
  Telescope, Atom, Crown, Lightbulb, Feather, Flower2, Sun, Sparkles, ShieldCheck, HeartHandshake, Landmark, Users, Wrench, Palette, Zap, PartyPopper,
};

export const FUNCTION_ROLE = ["Dominan", "Pendukung", "Tersier", "Inferior"];

/** Gaya inline untuk tema aksen per tipe (lihat .mbti-theme di index.css). */
export const accentVars = (accent: [string, string]) =>
  ({ "--acc-l": accent[0], "--acc-d": accent[1] }) as React.CSSProperties;
