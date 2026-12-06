import { Route, Routes } from "react-router-dom";
import { AppShell } from "./layout/AppShell";
import { Home } from "./features/home/Home";
import { ComingSoon } from "./features/common/ComingSoon";
import { QuizPage } from "./features/quiz/QuizPage";
import { CpnsHome } from "./features/cpns/CpnsHome";
import { TopicPicker } from "./features/cpns/TopicPicker";
import { ExamPlayer } from "./features/cpns/ExamPlayer";
import { Result } from "./features/cpns/Result";
import { Materi } from "./features/cpns/Materi";
import { PersonalityHub } from "./features/personality/PersonalityHub";
import { DiscPage } from "./features/personality/DiscPage";
import { MbtiPage } from "./features/personality/MbtiPage";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Home />} />
        <Route path="latihan/:kategori" element={<QuizPage mode="category" />} />
        <Route path="iq" element={<QuizPage mode="iq" />} />
        <Route path="cpns" element={<CpnsHome />} />
        <Route path="cpns/topik" element={<TopicPicker />} />
        <Route path="cpns/ujian" element={<ExamPlayer />} />
        <Route path="cpns/hasil" element={<Result />} />
        <Route path="cpns/materi" element={<Materi />} />
        <Route path="cpns/*" element={<ComingSoon title="Halaman tidak ditemukan" />} />
        <Route path="kepribadian" element={<PersonalityHub />} />
        <Route path="disc" element={<DiscPage />} />
        <Route path="mbti" element={<MbtiPage />} />
        <Route path="*" element={<ComingSoon title="Halaman tidak ditemukan" />} />
      </Route>
    </Routes>
  );
}
