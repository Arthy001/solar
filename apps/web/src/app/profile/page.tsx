"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function ProfilePage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [name, setName] = useState("");
  const [nameMsg, setNameMsg] = useState<string | null>(null);
  const [nameErr, setNameErr] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (session?.user?.name) {
      setName(session.user.name);
    }
  }, [session?.user?.name]);

  async function handleUpdateName(e: React.FormEvent) {
    e.preventDefault();
    setNameMsg(null);
    setNameErr(null);
    setSavingName(true);
    try {
      const res = await authClient.updateUser({ name: name.trim() });
      if (res.error) {
        setNameErr(res.error.message || "ไม่สามารถอัปเดตชื่อได้");
        return;
      }
      setNameMsg("บันทึกชื่อใหม่เรียบร้อยแล้ว");
      router.refresh();
    } finally {
      setSavingName(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    setPwErr(null);
    setSavingPw(true);
    try {
      const res = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      });
      if (res.error) {
        setPwErr(
          res.error.message ||
            "ไม่สามารถเปลี่ยนรหัสผ่านได้ (บัญชีที่ล็อกอินด้วย Google จะไม่มีรหัสผ่านเดิม)"
        );
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setPwMsg("เปลี่ยนรหัสผ่านเรียบร้อยแล้ว");
    } finally {
      setSavingPw(false);
    }
  }

  async function handleDeleteAccount() {
    if (
      !window.confirm(
        "ยืนยันการลบบัญชีผู้ใช้ถาวร? ข้อมูลโครงการและรีวิวทั้งหมดของคุณจะถูกลบและไม่สามารถกู้คืนได้"
      )
    ) {
      return;
    }
    setDeleting(true);
    try {
      const res = await authClient.deleteUser();
      if (!res.error) {
        router.push("/");
        router.refresh();
      }
    } finally {
      setDeleting(false);
    }
  }

  if (isPending) {
    return (
      <div className="mx-auto max-w-2xl p-8 text-xs text-slate-500">
        กำลังโหลดข้อมูลโปรไฟล์...
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12">
        <div className="rounded-3xl border border-[#E9E7E0] bg-white p-8 text-center">
          <h1 className="text-lg font-bold text-[#14171A]">
            กรุณาเข้าสู่ระบบเพื่อจัดการโปรไฟล์
          </h1>
          <Link
            href="/login"
            className="mt-5 inline-block rounded-full bg-[#0D8A72] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#0A735F]"
          >
            เข้าสู่ระบบ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-8">
      <div className="border-b border-[#E9E7E0] pb-4">
        <h1 className="text-2xl font-bold text-[#14171A]">ตั้งค่าโปรไฟล์</h1>
        <p className="mt-1 text-xs text-slate-500">
          อีเมล: <span className="font-medium text-[#14171A]">{session.user.email}</span>
        </p>
      </div>

      {/* Update Display Name */}
      <section className="rounded-3xl border border-[#E9E7E0] bg-white p-6">
        <h2 className="text-sm font-bold text-[#14171A]">แก้ไขชื่อที่แสดงผล</h2>
        <p className="mt-1 text-xs text-slate-500">
          ชื่อนี้จะถูก Mask บางส่วน (เช่น ส***ย) เมื่อแสดงในหน้ารีวิวสาธารณะ
        </p>

        {nameMsg && (
          <div className="mt-3 rounded-xl bg-[#EAF8F2] px-3 py-2 text-xs text-[#0D8A72]">
            {nameMsg}
          </div>
        )}
        {nameErr && (
          <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {nameErr}
          </div>
        )}

        <form onSubmit={handleUpdateName} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="flex-1 rounded-xl border border-[#E2DFD5] px-3.5 py-2 text-xs focus:border-[#0D8A72] focus:outline-none"
          />
          <button
            type="submit"
            disabled={savingName}
            className="rounded-full bg-[#0D8A72] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0A735F] disabled:opacity-50"
          >
            {savingName ? "กำลังบันทึก..." : "บันทึกชื่อ"}
          </button>
        </form>
      </section>

      {/* Change Password */}
      <section className="rounded-3xl border border-[#E9E7E0] bg-white p-6">
        <h2 className="text-sm font-bold text-[#14171A]">เปลี่ยนรหัสผ่าน</h2>
        <p className="mt-1 text-xs text-slate-500">
          สำหรับบัญชีที่สมัครด้วยอีเมลและรหัสผ่าน
        </p>

        {pwMsg && (
          <div className="mt-3 rounded-xl bg-[#EAF8F2] px-3 py-2 text-xs text-[#0D8A72]">
            {pwMsg}
          </div>
        )}
        {pwErr && (
          <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {pwErr}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="mt-4 space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-medium text-slate-700">
              รหัสผ่านปัจจุบัน
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2 focus:border-[#0D8A72] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium text-slate-700">
              รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2 focus:border-[#0D8A72] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={savingPw}
            className="rounded-full bg-[#14171A] px-5 py-2 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {savingPw ? "กำลังเปลี่ยน..." : "เปลี่ยนรหัสผ่าน"}
          </button>
        </form>
      </section>

      {/* Delete Account (PDPA) */}
      <section className="rounded-3xl border border-rose-200 bg-rose-50/50 p-6">
        <h2 className="text-sm font-bold text-rose-700">ลบบัญชีผู้ใช้ (PDPA)</h2>
        <p className="mt-1 text-xs text-slate-600">
          การลบบัญชีจะลบข้อมูลส่วนตัว รายการโครงการ และรีวิวทั้งหมดของคุณออกจากระบบอย่างถาวร
        </p>
        <button
          type="button"
          disabled={deleting}
          onClick={handleDeleteAccount}
          className="mt-4 rounded-full border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-600 hover:text-white disabled:opacity-50"
        >
          {deleting ? "กำลังลบบัญชี..." : "ลบบัญชีของฉันถาวร"}
        </button>
      </section>
    </div>
  );
}
