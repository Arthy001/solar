"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { authClient } from "@/lib/auth-client";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      setError("ลิงก์ไม่ถูกต้องหรือหมดอายุแล้ว");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.resetPassword({
        newPassword,
        token,
      });
      if (res.error) {
        setError(res.error.message || "ไม่สามารถตั้งรหัสผ่านใหม่ได้");
        return;
      }
      setDone(true);
      setTimeout(() => {
        router.push("/login");
      }, 1500);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl border border-[#E9E7E0] bg-white p-7">
        <h1 className="text-xl font-bold text-[#14171A]">ตั้งรหัสผ่านใหม่</h1>
        <p className="mt-1 text-xs text-slate-500">
          กรอกรหัสผ่านใหม่ของคุณอย่างน้อย 6 ตัวอักษร
        </p>

        {error && (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        {done ? (
          <div className="mt-5 space-y-3 text-xs">
            <div className="rounded-2xl border border-emerald-200 bg-[#EAF8F2] px-3.5 py-3 text-[#0D8A72]">
              ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว กำลังพาไปหน้าเข้าสู่ระบบ...
            </div>
            <Link
              href="/login"
              className="inline-block font-semibold text-[#0D8A72] underline"
            >
              ไปหน้าเข้าสู่ระบบทันที →
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5 text-xs">
            <div>
              <label className="mb-1 block font-medium text-slate-700">
                รหัสผ่านใหม่
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5 focus:border-[#0D8A72] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#0D8A72] py-2.5 font-semibold text-white hover:bg-[#0A735F] disabled:opacity-50"
            >
              {loading ? "กำลังบันทึก..." : "บันทึกรหัสผ่านใหม่"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md p-8 text-xs text-slate-500">
          กำลังโหลด...
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
