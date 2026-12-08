import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Home, Landmark, LineChart, Sparkles, UserRound } from "lucide-react";
import { useEffect } from "react";
import { ThemeToggle } from "../ui/ThemeToggle";
import { cx } from "../ui/cx";
import { useAkun } from "../akun/useAkun";
import { useSinkronOtomatis } from "../akun/otomatis";

const NAV = [
  { to: "/", label: "Beranda", icon: Home, end: true },
  { to: "/cpns", label: "CPNS", icon: Landmark, end: false },
  { to: "/perkembangan", label: "Perkembangan", icon: LineChart, end: false },
  { to: "/kepribadian", label: "Kepribadian", icon: Sparkles, end: false },
];

function Logo() {
  return (
    <NavLink to="/" className="flex items-center gap-2.5 font-extrabold tracking-tight" aria-label="Pengembangan Diri, ke beranda">
      <span className="bubble size-8! text-xs" data-filled="true" aria-hidden="true"><span>PD</span></span>
      <span className="text-[1.05rem]">Pengembangan Diri</span>
    </NavLink>
  );
}

/** Kerangka: bilah atas (semua layar), menu di bilah atas (laptop) atau bilah bawah (HP). */
export function AppShell() {
  const { pathname } = useLocation();
  const inExam = pathname.startsWith("/cpns/ujian") || pathname.startsWith("/latihan/") || pathname === "/iq";
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const { token, username } = useAkun();
  useSinkronOtomatis(inExam, token);
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Menu utama">
            {NAV.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end}
                className={({ isActive }) => cx("rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                  isActive ? "bg-ink-soft text-ink" : "text-graphite-2 hover:bg-surface-2")}>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            {token && (
              <NavLink to="/akun" aria-label={`Akun @${username ?? ""}`} title={`Akun @${username ?? ""}`}
                className={({ isActive }) => cx("flex size-10 items-center justify-center rounded-full transition-colors", isActive ? "bg-ink-soft text-ink" : "text-graphite-2 hover:bg-surface-2")}>
                <UserRound className="size-5" aria-hidden="true" />
              </NavLink>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className={cx("mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-8", inExam ? "pb-10" : "pb-28 md:pb-16")}>
        <Outlet />
      </main>
      {!inExam && (
        <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
          <div className="mx-auto grid max-w-md grid-cols-4">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end}
                className={({ isActive }) => cx("flex flex-col items-center gap-0.5 py-2.5 text-[0.72rem] font-semibold",
                  isActive ? "text-ink" : "text-muted")}>
                <Icon className="size-5" aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
