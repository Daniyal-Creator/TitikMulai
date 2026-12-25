"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Lock, Mail, UserRound } from "lucide-react";

type FieldErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

function validateName(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Nama wajib diisi.";
  if (trimmed.length < 2) return "Nama minimal 2 karakter.";
  return undefined;
}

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

function validateConfirmPassword(
  value: string,
  password: string,
): string | undefined {
  if (!value.trim()) return "Konfirmasi kata sandi wajib diisi.";
  if (value !== password) return "Konfirmasi kata sandi tidak sama.";
  return undefined;
}

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatusMessage(null);

    const nextErrors: FieldErrors = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password),
      confirmPassword: validateConfirmPassword(confirmPassword, password),
    };
    setErrors(nextErrors);

    const hasError = Object.values(nextErrors).some(Boolean);
    if (hasError) return;

    // UI saja: belum ada autentikasi backend.
    setStatusMessage("Mengarahkan ke dashboard...");
    router.push("/dashboard");
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* Nama */}
      <div className="mb-6">
        <label htmlFor="name" className="sr-only">
          Nama
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-muted">
            <UserRound size={18} strokeWidth={1.6} aria-hidden="true" />
          </span>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Nama lengkap"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name)
                setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            aria-invalid={errors.name ? "true" : "false"}
            aria-describedby={errors.name ? "name-error" : undefined}
            className="w-full border-0 border-b border-black/15 bg-transparent py-3 pl-8 pr-2 text-[15px] text-black placeholder:text-muted/70 outline-none transition-colors focus:border-black focus-visible:shadow-[0_1px_0_0_#010101]"
          />
        </div>
        {errors.name ? (
          <p
            id="name-error"
            role="alert"
            className="mt-2 text-[13px] leading-5 text-[#C45C4C]"
          >
            {errors.name}
          </p>
        ) : null}
      </div>

      {/* Email */}
      <div className="mb-6">
        <label htmlFor="email" className="sr-only">
          Email
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-muted">
            <Mail size={18} strokeWidth={1.6} aria-hidden="true" />
          </span>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="Email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email)
                setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            aria-invalid={errors.email ? "true" : "false"}
            aria-describedby={errors.email ? "email-error" : undefined}
            className="w-full border-0 border-b border-black/15 bg-transparent py-3 pl-8 pr-2 text-[15px] text-black placeholder:text-muted/70 outline-none transition-colors focus:border-black focus-visible:shadow-[0_1px_0_0_#010101]"
          />
        </div>
        {errors.email ? (
          <p
            id="email-error"
            role="alert"
            className="mt-2 text-[13px] leading-5 text-[#C45C4C]"
          >
            {errors.email}
          </p>
        ) : null}
      </div>

      {/* Password */}
      <div className="mb-6">
        <label htmlFor="password" className="sr-only">
          Kata sandi
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-muted">
            <Lock size={18} strokeWidth={1.6} aria-hidden="true" />
          </span>
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Kata sandi"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password)
                setErrors((prev) => ({ ...prev, password: undefined }));
            }}
            aria-invalid={errors.password ? "true" : "false"}
            aria-describedby={errors.password ? "password-error" : undefined}
            className="w-full border-0 border-b border-black/15 bg-transparent py-3 pl-8 pr-10 text-[15px] text-black placeholder:text-muted/70 outline-none transition-colors focus:border-black focus-visible:shadow-[0_1px_0_0_#010101]"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-0 top-1/2 -translate-y-1/2 rounded p-1 text-muted transition-colors hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            aria-label={
              showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
            }
            aria-pressed={showPassword}
          >
            {showPassword ? (
              <EyeOff size={18} strokeWidth={1.6} aria-hidden="true" />
            ) : (
              <Eye size={18} strokeWidth={1.6} aria-hidden="true" />
            )}
          </button>
        </div>
        {errors.password ? (
          <p
            id="password-error"
            role="alert"
            className="mt-2 text-[13px] leading-5 text-[#C45C4C]"
          >
            {errors.password}
          </p>
        ) : null}
      </div>

      {/* Konfirmasi password */}
      <div className="mb-8">
        <label htmlFor="confirmPassword" className="sr-only">
          Konfirmasi kata sandi
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-muted">
            <Lock size={18} strokeWidth={1.6} aria-hidden="true" />
          </span>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Konfirmasi kata sandi"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errors.confirmPassword)
                setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
            }}
            aria-invalid={errors.confirmPassword ? "true" : "false"}
            aria-describedby={
              errors.confirmPassword ? "confirm-password-error" : undefined
            }
            className="w-full border-0 border-b border-black/15 bg-transparent py-3 pl-8 pr-10 text-[15px] text-black placeholder:text-muted/70 outline-none transition-colors focus:border-black focus-visible:shadow-[0_1px_0_0_#010101]"
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword((v) => !v)}
            className="absolute right-0 top-1/2 -translate-y-1/2 rounded p-1 text-muted transition-colors hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            aria-label={
              showConfirmPassword
                ? "Sembunyikan konfirmasi kata sandi"
                : "Tampilkan konfirmasi kata sandi"
            }
            aria-pressed={showConfirmPassword}
          >
            {showConfirmPassword ? (
              <EyeOff size={18} strokeWidth={1.6} aria-hidden="true" />
            ) : (
              <Eye size={18} strokeWidth={1.6} aria-hidden="true" />
            )}
          </button>
        </div>
        {errors.confirmPassword ? (
          <p
            id="confirm-password-error"
            role="alert"
            className="mt-2 text-[13px] leading-5 text-[#C45C4C]"
          >
            {errors.confirmPassword}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        className="inline-flex w-full items-center justify-center rounded-full bg-black px-6 py-3.5 text-[15px] font-medium text-white transition hover:bg-black/85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
      >
        Daftar
      </button>

      {statusMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-5 rounded-[14px] border border-black/8 bg-cream px-4 py-3 text-[13px] leading-6 text-black/75"
        >
          <p>{statusMessage}</p>
          <Link
            href="/"
            className="mt-1 inline-flex font-medium text-blue-start underline decoration-blue-start/40 underline-offset-2 hover:decoration-blue-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            Lanjut sebagai tamu
          </Link>
        </div>
      ) : null}

      <div className="mt-5 space-y-2 text-center">
        <p className="text-[14px] text-muted">
          Sudah punya akun?{" "}
          <Link
            href="/login"
            className="font-medium text-black underline decoration-black/20 underline-offset-4 transition-colors hover:decoration-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
          >
            Masuk
          </Link>
        </p>
      </div>
    </form>
  );
}
