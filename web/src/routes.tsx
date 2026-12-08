import { lazy, Suspense, type ComponentType, type ReactNode } from "react";
import { Route, Routes } from "react-router-dom";
import { AppShell } from "./layout/AppShell";
import { Home } from "./features/home/Home";
import { ComingSoon } from "./features/common/ComingSoon";
import { Loading } from "./ui/States";
import { PageBoundary } from "./ui/PageBoundary";
import { Gerbang, KhususTamu } from "./features/akun/Gerbang";
import { Masuk } from "./features/akun/Masuk";

// Halaman selain beranda dimuat saat dibuka, supaya tampilan pertama cepat di HP.
const named = <K extends string>(load: () => Promise<Record<K, ComponentType<never>>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] as ComponentType })));

const QuizPage = lazy(() => import("./features/quiz/QuizPage").then((m) => ({ default: m.QuizPage })));
const CpnsHome = named(() => import("./features/cpns/CpnsHome"), "CpnsHome");
const TopicPicker = named(() => import("./features/cpns/TopicPicker"), "TopicPicker");
const ExamPlayer = named(() => import("./features/cpns/ExamPlayer"), "ExamPlayer");
const Result = named(() => import("./features/cpns/Result"), "Result");
const Materi = named(() => import("./features/cpns/Materi"), "Materi");
const Favorit = named(() => import("./features/cpns/Favorit"), "Favorit");
const ProgressPage = named(() => import("./features/progress/ProgressPage"), "ProgressPage");
const PersonalityHub = named(() => import("./features/personality/PersonalityHub"), "PersonalityHub");
const DiscPage = named(() => import("./features/personality/DiscPage"), "DiscPage");
const MbtiPage = named(() => import("./features/personality/MbtiPage"), "MbtiPage");
const MbtiTypePage = named(() => import("./features/personality/MbtiTypePage"), "MbtiTypePage");
const MbtiCompatPage = named(() => import("./features/personality/MbtiCompatPage"), "MbtiCompatPage");

const Daftar = named(() => import("./features/akun/Daftar"), "Daftar");
const Lupa = named(() => import("./features/akun/Lupa"), "Lupa");
const AkunPage = named(() => import("./features/akun/AkunPage"), "AkunPage");
const KodePemulihan = named(() => import("./features/akun/KodePemulihan"), "KodePemulihan");
const GantiSandi = named(() => import("./features/akun/GantiSandi"), "GantiSandi");
const AdminPage = named(() => import("./features/akun/AdminPage"), "AdminPage");
const RaporPage = named(() => import("./features/akun/RaporPage"), "RaporPage");

const page = (el: ReactNode) => <PageBoundary><Suspense fallback={<Loading />}>{el}</Suspense></PageBoundary>;

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route element={<KhususTamu />}>
          <Route path="akun/masuk" element={<Masuk />} />
          <Route path="akun/daftar" element={page(<Daftar />)} />
          <Route path="akun/lupa" element={page(<Lupa />)} />
        </Route>
        <Route element={<Gerbang />}>
          <Route index element={<Home />} />
          <Route path="latihan/:kategori" element={page(<QuizPage mode="category" />)} />
          <Route path="iq" element={page(<QuizPage mode="iq" />)} />
          <Route path="cpns" element={page(<CpnsHome />)} />
          <Route path="cpns/topik" element={page(<TopicPicker />)} />
          <Route path="cpns/ujian" element={page(<ExamPlayer />)} />
          <Route path="cpns/hasil" element={page(<Result />)} />
          <Route path="cpns/materi" element={page(<Materi />)} />
          <Route path="cpns/favorit" element={page(<Favorit />)} />
          <Route path="perkembangan" element={page(<ProgressPage />)} />
          <Route path="akun/rapor" element={page(<RaporPage />)} />
          <Route path="kepribadian" element={page(<PersonalityHub />)} />
          <Route path="disc" element={page(<DiscPage />)} />
          <Route path="mbti" element={page(<MbtiPage />)} />
          <Route path="mbti/tipe" element={page(<MbtiTypePage />)} />
          <Route path="mbti/cocok" element={page(<MbtiCompatPage />)} />
          <Route path="mbti/tipe/:type" element={page(<MbtiTypePage />)} />
          <Route path="akun" element={page(<AkunPage />)} />
          <Route path="akun/kode" element={page(<KodePemulihan />)} />
          <Route path="akun/ganti-sandi" element={page(<GantiSandi />)} />
          <Route path="akun/admin" element={page(<AdminPage />)} />
        </Route>
        <Route path="*" element={<ComingSoon title="Halaman tidak ditemukan" />} />
      </Route>
    </Routes>
  );
}
