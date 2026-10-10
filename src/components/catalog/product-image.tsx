import Image from "next/image";
import { ImageOff } from "lucide-react";
import { isLocalImage, photoUrl } from "@/lib/photos";
import { cn } from "@/lib/cn";

export function ProductImage({
  path,
  alt,
  sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
  className,
  preload = false,
  width = 800,
}: {
  path: string | null | undefined;
  alt: string;
  sizes?: string;
  className?: string;
  preload?: boolean;
  width?: number;
}) {
  const src = photoUrl(path, width);
  if (!src) {
    return (
      <div className={cn("grid size-full place-items-center bg-surface-2 text-subtle", className)}>
        <ImageOff className="size-8" aria-hidden />
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      preload={preload}
      unoptimized={isLocalImage(src)}
      className={cn("object-cover", className)}
    />
  );
}
