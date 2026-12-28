"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      if (mode === "forgot") {
        const res = await authClient.requestPasswordReset({
          email,
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (res.error) {
          setError(res.error.message || "ไม่สามารถส่งอีเมลรีเซ็ตรหัสผ่านได้");
          return;
        }
        setInfo("ส่งลิงก์รีเซ็ตรหัสผ่านไปที่อีเมลของคุณแล้ว (กรุณาเช็ก Inbox หรือ Spam)");
        return;
      }
      if (mode === "login") {
        const res = await authClient.signIn.email({ email, password });
        if (res.error) {
          setError(res.error.message || "อีเมลหรือรหัสผ่านไม่ถูกต้อง");
          return;
        }
      } else {
        const res = await authClient.signUp.email({ email, password, name });
        if (res.error) {
          setError(res.error.message || "ไม่สามารถสมัครสมาชิกได้");
          return;
        }
      }
      router.push("/my-submissions");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL: `${window.location.origin}/my-submissions`,
      });
      if (res?.error) {
        setError(res.error.message || "ยังไม่ได้ตั้งค่า Google Login");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl border border-[#E9E7E0] bg-white p-7">
        <div className="flex rounded-full border border-[#E9E7E0] bg-[#F3F2EC] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`flex-1 rounded-full py-2 transition-colors ${
              mode === "login"
                ? "bg-white text-[#14171A] shadow-2xs"
                : "text-slate-600"
            }`}
          >
            เข้าสู่ระบบ
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`flex-1 rounded-full py-2 transition-colors ${
              mode === "register"
                ? "bg-white text-[#14171A] shadow-2xs"
                : "text-slate-600"
            }`}
          >
            สมัครสมาชิกใหม่
          </button>
        </div>

        <h1 className="mt-5 text-xl font-bold text-[#14171A]">
          {mode === "login"
            ? "เข้าสู่ระบบ"
            : mode === "register"
              ? "สร้างบัญชีผู้ใช้"
              : "ลืมรหัสผ่าน"}
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          {mode === "forgot"
            ? "กรอกอีเมลที่สมัครไว้ เพื่อรับลิงก์ตั้งรหัสผ่านใหม่"
            : "เพื่อบันทึกข้อมูลแพ็กเกจ ราคา และติดตามอัปเดตสถานะโครงการของคุณ"}
        </p>

        {error && (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {error}
          </div>
        )}
        {info && (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-[#EAF8F2] px-3.5 py-2.5 text-xs text-[#0D8A72]">
            {info}
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleLogin}
          className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-full border border-[#E2DFD5] bg-white py-2.5 text-xs font-semibold text-[#14171A] transition-colors hover:bg-[#FAF9F5] disabled:opacity-50"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          เข้าสู่ระบบด้วย Google
        </button>

        <div className="my-4 flex items-center gap-3 text-[11px] text-slate-400">
          <span className="h-px flex-1 bg-[#EAE7DE]" />
          <span>หรือใช้อีเมล</span>
          <span className="h-px flex-1 bg-[#EAE7DE]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {mode === "register" && (
            <div>
              <label className="mb-1 block font-medium text-slate-700">
                ชื่อที่แสดง (จะถูก Mask เช่น ก***ข ในหน้าสาธารณะ)
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="เช่น สมชาย"
                className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5 focus:border-[#0D8A72] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block font-medium text-slate-700">อีเมล</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5 focus:border-[#0D8A72] focus:outline-none"
            />
          </div>

          {mode !== "forgot" && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="font-medium text-slate-700">
                  รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)
                </label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setError(null);
                      setInfo(null);
                    }}
                    className="text-[11px] font-medium text-[#0D8A72] hover:underline"
                  >
                    ลืมรหัสผ่าน?
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5 focus:border-[#0D8A72] focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#0D8A72] py-2.5 font-semibold text-white transition-colors hover:bg-[#0A735F] disabled:opacity-50"
          >
            {loading
              ? "กำลังดำเนินการ..."
              : mode === "login"
                ? "เข้าสู่ระบบ"
                : mode === "register"
                  ? "สมัครสมาชิก"
                  : "ส่งลิงก์รีเซ็ตรหัสผ่าน"}
          </button>
        </form>
      </div>
    </div>
  );
}
