alter table tm.sesi
  -- 'llm' atau 'cadangan' menurut model yang membaca brief. Kosong berarti sesi ini tanpa AI.
  add column mode_ai text check (mode_ai in ('llm', 'cadangan')),
  -- Usulan bobot dan radius dari AI. Baru dipakai setelah dipangkas kode.
  add column usulan jsonb;
