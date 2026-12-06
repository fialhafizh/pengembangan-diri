import { Route, Routes } from "react-router-dom";
import { AppShell } from "./layout/AppShell";
import { Home } from "./features/home/Home";
import { ComingSoon } from "./features/common/ComingSoon";
import { QuizPage } from "./features/quiz/QuizPage";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Home />} />
        <Route path="latihan/:kategori" element={<QuizPage mode="category" />} />
        <Route path="iq" element={<QuizPage mode="iq" />} />
        <Route path="cpns/*" element={<ComingSoon title="Latihan CPNS" />} />
        <Route path="kepribadian" element={<ComingSoon title="Tes kepribadian" />} />
        <Route path="disc" element={<ComingSoon title="Tes DISC" />} />
        <Route path="mbti" element={<ComingSoon title="Tes MBTI" />} />
        <Route path="*" element={<ComingSoon title="Halaman tidak ditemukan" />} />
      </Route>
    </Routes>
  );
}
