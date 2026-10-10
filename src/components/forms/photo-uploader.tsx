"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, LoaderCircle, X } from "lucide-react";
import { MAX_PHOTOS } from "@/lib/constants";
import { useI18n } from "@/lib/i18n/client";
import { isLocalImage, photoUrl } from "@/lib/photos";

const MAX_SIDE = 1600;

// Сжатие в браузере: уменьшаем до 1600px и перекодируем в JPEG.
// Перекодирование через canvas удаляет EXIF-метаданные (включая геолокацию).
async function resize(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
  if (!blob) throw new Error("encode");
  return new File([blob], `${crypto.randomUUID()}.jpg`, { type: "image/jpeg" });
}

export function PhotoUploader({ existing, error }: { existing: string[]; error?: string }) {
  const { t } = useI18n();
  const [kept, setKept] = useState(existing);
  const [added, setAdded] = useState<Array<{ file: File; url: string }>>([]);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const hiddenInput = useRef<HTMLInputElement>(null);

  // Синхронизируем выбранные файлы со скрытым input, который уходит в Server Action
  useEffect(() => {
    if (!hiddenInput.current) return;
    const dt = new DataTransfer();
    added.forEach((a) => dt.items.add(a.file));
    hiddenInput.current.files = dt.files;
  }, [added]);

  useEffect(() => () => added.forEach((a) => URL.revokeObjectURL(a.url)), [added]);

  const total = kept.length + added.length;

  const onPick = async (list: FileList | null) => {
    if (!list?.length) return;
    setLocalError(null);
    setBusy(true);
    const next: Array<{ file: File; url: string }> = [];
    for (const file of Array.from(list).slice(0, MAX_PHOTOS - total)) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
        setLocalError(t.errors.FILE_TYPE);
        continue;
      }
      try {
        const resized = await resize(file);
        next.push({ file: resized, url: URL.createObjectURL(resized) });
      } catch {
        setLocalError(t.errors.UPLOAD_FAILED);
      }
    }
    if (list.length > MAX_PHOTOS - total) setLocalError(t.errors.TOO_MANY_PHOTOS);
    setAdded((prev) => [...prev, ...next]);
    setBusy(false);
  };

  const tile = "relative aspect-square overflow-hidden rounded-xl border border-line bg-surface-2";

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {kept.map((p) => {
          const src = photoUrl(p, 300)!;
          return (
            <div key={p} className={tile}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="size-full object-cover" loading="lazy" data-local={isLocalImage(src) || undefined} />
              <input type="hidden" name="photos_keep" value={p} />
              <RemoveButton label={t.productForm.removePhoto} onClick={() => setKept((k) => k.filter((x) => x !== p))} />
            </div>
          );
        })}
        {added.map((a) => (
          <div key={a.url} className={tile}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.url} alt="" className="size-full object-cover" />
            <RemoveButton label={t.productForm.removePhoto} onClick={() => setAdded((list) => list.filter((x) => x.url !== a.url))} />
          </div>
        ))}
        {total < MAX_PHOTOS ? (
          <label className={`${tile} grid cursor-pointer place-items-center border-dashed border-line-strong text-subtle transition hover:border-brand-400 hover:text-accent-text`}>
            <span className="flex flex-col items-center gap-1 text-xs font-semibold">
              {busy ? <LoaderCircle className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
              {t.productForm.addPhoto}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              disabled={busy}
              onChange={(e) => {
                void onPick(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        ) : null}
      </div>
      <input ref={hiddenInput} type="file" name="photos_new" multiple className="hidden" tabIndex={-1} aria-hidden />
      {localError || error ? <p className="text-xs font-medium text-red-600 dark:text-red-400">{localError ?? error}</p> : null}
      <p className="text-xs text-subtle">{t.productForm.photosHint}</p>
    </div>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-navy-950/70 text-white backdrop-blur transition hover:bg-red-600"
    >
      <X className="size-4" />
    </button>
  );
}
