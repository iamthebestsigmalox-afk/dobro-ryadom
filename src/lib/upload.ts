import "server-only";
import { MAX_PHOTO_BYTES } from "@/lib/constants";

const SIGNATURES: Array<{ type: string; ext: string; test: (b: Uint8Array) => boolean }> = [
  { type: "image/jpeg", ext: "jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { type: "image/png", ext: "png", test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  {
    type: "image/webp",
    ext: "webp",
    test: (b) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
  },
];

export type CheckedImage = { bytes: Uint8Array; type: string; ext: string };

// Проверка файла по сигнатуре (а не по расширению или заявленному типу)
export async function checkImage(file: File): Promise<CheckedImage | "FILE_TOO_LARGE" | "FILE_TYPE"> {
  if (file.size > MAX_PHOTO_BYTES) return "FILE_TOO_LARGE";
  const bytes = new Uint8Array(await file.arrayBuffer());
  const sig = SIGNATURES.find((s) => s.test(bytes));
  if (!sig) return "FILE_TYPE";
  return { bytes, type: sig.type, ext: sig.ext };
}
