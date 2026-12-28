"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, X, Search, LogOut, Sun } from "lucide-react";
import { authClient } from "@/lib/auth-client";

const navItems = [
  { href: "/", label: "ภาพรวม" },
  { href: "/feed", label: "ฟีดประสบการณ์" },
  { href: "/vendors", label: "ผู้รับเหมา" },
  { href: "/submit", label: "แชร์ข้อมูล" },
  { href: "/my-submissions", label: "รายการของฉัน" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");

  async function handleLogout() {
    await authClient.signOut();
    router.refresh();
  }

  function handleQuickSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = quickQuery.trim();
    router.push(q ? `/vendors?search=${encodeURIComponent(q)}` : "/vendors");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E9E7E0] bg-[#FAF9F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-bold tracking-tight text-[#14171A]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0D8A72] text-white">
              <Sun className="h-4 w-4" />
            </span>
            <span>SolarTracker</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[#ECEAE2] text-[#14171A]"
                      : "text-slate-600 hover:bg-[#F2F0E8] hover:text-[#14171A]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <form onSubmit={handleQuickSearch} className="relative">
            <input
              type="text"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="ค้นหาชื่อบริษัท หรือเลขทะเบียน..."
              className="w-56 rounded-full border border-[#E2DFD5] bg-white py-1.5 pr-8 pl-3.5 text-xs text-[#14171A] placeholder:text-slate-400 focus:border-[#0D8A72] focus:outline-none lg:w-64"
            />
            <button
              type="submit"
              aria-label="ค้นหา"
              className="absolute top-1.5 right-2.5 text-slate-400 hover:text-[#0D8A72]"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {isPending ? (
            <span className="text-xs text-slate-400">...</span>
          ) : session?.user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/profile"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0D8A72] text-xs font-bold text-white"
                title={`โปรไฟล์: ${session.user.name}`}
              >
                {session.user.name.slice(0, 1).toUpperCase()}
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-full border border-[#E2DFD5] bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                ออก
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="rounded-full bg-[#0D8A72] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0A735F]"
            >
              เข้าสู่ระบบ
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-full p-2 text-slate-600 hover:bg-[#ECEAE2] md:hidden"
          aria-label="เปิดเมนู"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E9E7E0] bg-[#FAF9F5] px-4 py-3 md:hidden">
          <form onSubmit={handleQuickSearch} className="relative mb-3">
            <input
              type="text"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="ค้นหาชื่อบริษัท / เลขทะเบียน..."
              className="w-full rounded-full border border-[#E2DFD5] bg-white py-2 pr-9 pl-4 text-xs"
            />
            <button
              type="submit"
              className="absolute top-2.5 right-3 text-slate-400"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-xl px-3 py-2 text-xs font-medium ${
                    active
                      ? "bg-[#ECEAE2] text-[#14171A]"
                      : "text-slate-600 hover:bg-[#F2F0E8]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-3 border-t border-[#E9E7E0] pt-3">
            {session?.user ? (
              <div className="flex items-center justify-between">
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="text-xs font-semibold text-[#14171A] underline"
                >
                  {session.user.name} (โปรไฟล์)
                </Link>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    handleLogout();
                  }}
                  className="rounded-full border border-[#E2DFD5] bg-white px-3 py-1 text-xs text-slate-600"
                >
                  ออกจากระบบ
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="block w-full rounded-full bg-[#0D8A72] px-4 py-2 text-center text-xs font-semibold text-white"
              >
                เข้าสู่ระบบ / สมัครสมาชิก
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
