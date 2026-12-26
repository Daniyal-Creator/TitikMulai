"use client";

import { useState } from "react";
import { ArrowUp } from "lucide-react";

type Props = {
  /** Mengembalikan true bila brief diterima. Bila tidak, isinya tetap bisa disunting. */
  onSubmit: (brief: string) => Promise<boolean>;
  disabled?: boolean;
  contoh: string;
};

export function FormBrief({ onSubmit, disabled, contoh }: Props) {
  const [value, setValue] = useState("");

  const submit = async () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    if (await onSubmit(trimmed)) setValue("");
  };

  return (
    <div className="border-t border-[#ECECEA] bg-white px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4 sm:pb-5">
      <div className="rounded-[14px] border border-[#ECECEA] bg-[#FCFCFB] p-3">
        <label htmlFor="brief-usaha" className="sr-only">
          Brief usaha
        </label>
        <textarea
          id="brief-usaha"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void submit();
            }
          }}
          placeholder="Ceritakan rencana usahamu..."
          rows={3}
          maxLength={500}
          className="w-full resize-none bg-transparent text-[13px] leading-6 text-[#1A1A1A] placeholder:text-[#8C8C88] outline-none"
          disabled={disabled}
        />
        <div className="mt-2 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setValue(contoh)}
            className="text-left text-[11px] text-[#8C8C88] underline decoration-[#D0D0CD] underline-offset-2 hover:text-[#1A1A1A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            Contoh: {contoh}
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={disabled || !value.trim()}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F5821F] text-white transition hover:bg-[#E47518] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            aria-label="Kirim brief"
          >
            <ArrowUp size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      <p className="mt-2 text-[11px] text-[#8C8C88]">
        Pilih titik di peta dulu, lalu kirim brief. Jangan tulis data pribadi.
      </p>
    </div>
  );
}
