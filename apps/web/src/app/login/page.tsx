"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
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
          {mode === "login" ? "เข้าสู่ระบบ" : "สร้างบัญชีผู้ใช้"}
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          เพื่อบันทึกข้อมูลแพ็กเกจ ราคา และติดตามอัปเดตสถานะโครงการของคุณ
        </p>

        {error && (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5 text-xs">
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

          <div>
            <label className="mb-1 block font-medium text-slate-700">
              รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5 focus:border-[#0D8A72] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#0D8A72] py-2.5 font-semibold text-white transition-colors hover:bg-[#0A735F] disabled:opacity-50"
          >
            {loading
              ? "กำลังดำเนินการ..."
              : mode === "login"
                ? "เข้าสู่ระบบ"
                : "สมัครสมาชิก"}
          </button>
        </form>
      </div>
    </div>
  );
}
