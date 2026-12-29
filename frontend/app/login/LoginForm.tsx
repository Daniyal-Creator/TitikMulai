"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Lock, UserRound } from "lucide-react";
import { GalatApi, masuk } from "@/lib/api";
import { simpanAkun } from "@/lib/penyimpanan";

type FieldErrors = {
  email?: string;
  password?: string;
};

function validateEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Email wajib diisi.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return "Masukkan alamat email yang valid.";
  }
  return undefined;
}

function validatePassword(value: string): string | undefined {
  if (!value.trim()) return "Kata sandi wajib diisi.";
  if (value.length < 6) return "Kata sandi minimal 6 karakter.";
  return undefined;
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [mengirim, setMengirim] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatusMessage(null);

    const nextErrors: FieldErrors = {
      email: validateEmail(email),
      password: validatePassword(password),
    };
    setErrors(nextErrors);

    const isValid = !nextErrors.email && !nextErrors.password;
    if (!isValid) return;

    setMengirim(true);
    try {
      simpanAkun(await masuk(email, password));
      router.push("/dashboard");
    } catch (galat) {
      setStatusMessage(
        galat instanceof GalatApi ? galat.message : "Belum bisa masuk.",
      );
      setMengirim(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* Email */}
      <div className="mb-4">
        <label
          htmlFor="email"
          className="mb-1.5 block text-[13px] font-medium text-[#2C353E]"
        >
          Email
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#4B6176]">
            <UserRound size={18} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="nama@email.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) {
                setErrors((prev) => ({ ...prev, email: undefined }));
              }
            }}
            aria-invalid={errors.email ? "true" : "false"}
            aria-describedby={errors.email ? "email-error" : undefined}
            className="w-full rounded-[10px] border border-[#1D4B6B]/25 bg-[#E9F1F9] py-3 pl-10 pr-3 text-[15px] text-[#0D1B26] placeholder:text-[#52606C] outline-none transition-all focus:border-[#153E5C] focus:bg-[#E1ECF6] focus:ring-2 focus:ring-[#153E5C]/20"
          />
        </div>
        {errors.email ? (
          <p
            id="email-error"
            role="alert"
            className="mt-1.5 text-[13px] font-medium leading-5 text-[#B84636]"
          >
            {errors.email}
          </p>
        ) : null}
      </div>

      {/* Password */}
      <div className="mb-6">
        <label
          htmlFor="password"
          className="mb-1.5 block text-[13px] font-medium text-[#2C353E]"
        >
          Kata sandi
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#4B6176]">
            <Lock size={18} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Minimal 6 karakter"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) {
                setErrors((prev) => ({ ...prev, password: undefined }));
              }
            }}
            aria-invalid={errors.password ? "true" : "false"}
            aria-describedby={errors.password ? "password-error" : undefined}
            className="w-full rounded-[10px] border border-[#1D4B6B]/25 bg-[#E9F1F9] py-3 pl-10 pr-10 text-[15px] text-[#0D1B26] placeholder:text-[#52606C] outline-none transition-all focus:border-[#153E5C] focus:bg-[#E1ECF6] focus:ring-2 focus:ring-[#153E5C]/20"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#4B6176] transition-colors hover:text-[#1E3F5B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3F5B]"
            aria-label={
              showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
            }
            aria-pressed={showPassword}
          >
            {showPassword ? (
              <EyeOff size={18} strokeWidth={1.7} aria-hidden="true" />
            ) : (
              <Eye size={18} strokeWidth={1.7} aria-hidden="true" />
            )}
          </button>
        </div>
        {errors.password ? (
          <p
            id="password-error"
            role="alert"
            className="mt-1.5 text-[13px] font-medium leading-5 text-[#B84636]"
          >
            {errors.password}
          </p>
        ) : null}
      </div>

      <div className="space-y-2.5">
        <button
          type="submit"
          disabled={mengirim}
          className="inline-flex w-full items-center justify-center rounded-full bg-[#153E5C] px-6 py-3.5 text-[15px] font-semibold text-white shadow-[0_6px_16px_rgba(21,62,92,0.28)] transition hover:bg-[#0E2C42] active:scale-[0.985] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#153E5C]"
        >
          {mengirim ? "Memeriksa..." : "Masuk"}
        </button>

        <Link
          href="/dashboard"
          className="inline-flex w-full items-center justify-center rounded-full border-[1.5px] border-[#1D4B6B]/55 bg-[#EBF2F8] px-6 py-3 text-[15px] font-semibold text-[#153E5C] transition hover:border-[#153E5C] hover:bg-[#DCE9F4] active:scale-[0.985] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#153E5C]"
        >
          Coba tanpa masuk
        </Link>
      </div>

      {statusMessage ? (
        <div
          role="alert"
          className="mt-4 rounded-[14px] border border-[#B84636]/25 bg-[#FBF2F0] px-4 py-3 text-[13px] font-medium leading-6 text-[#7A2D22]"
        >
          <p>{statusMessage}</p>
        </div>
      ) : null}

      <p className="mt-5 text-center text-[13px] leading-5 text-[#47525C]">
        Akun demo bersifat opsional. Semua fitur bisa langsung dicoba tanpa
        masuk.
      </p>
    </form>
  );
}
