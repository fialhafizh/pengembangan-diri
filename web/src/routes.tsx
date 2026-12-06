import { Route, Routes } from "react-router-dom";
import { AppShell } from "./layout/AppShell";
import { Home } from "./features/home/Home";
import { ComingSoon } from "./features/common/ComingSoon";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Home />} />
        <Route path="latihan/:kategori" element={<ComingSoon title="Latihan" />} />
        <Route path="iq" element={<ComingSoon title="Tes IQ" />} />
        <Route path="cpns/*" element={<ComingSoon title="Latihan CPNS" />} />
        <Route path="kepribadian" element={<ComingSoon title="Tes kepribadian" />} />
        <Route path="disc" element={<ComingSoon title="Tes DISC" />} />
        <Route path="mbti" element={<ComingSoon title="Tes MBTI" />} />
        <Route path="*" element={<ComingSoon title="Halaman tidak ditemukan" />} />
      </Route>
    </Routes>
  );
}
