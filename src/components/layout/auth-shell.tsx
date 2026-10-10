import Image from "next/image";
import type { ReactNode } from "react";

// Каркас страниц входа/регистрации: форма + фото
export function AuthShell({ title, subtitle, children, wide = false }: { title: string; subtitle?: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className="container-page grid flex-1 items-start gap-10 py-10 sm:py-16 lg:grid-cols-[1fr_0.8fr]">
      <div className={wide ? "mx-auto w-full max-w-3xl lg:mx-0" : "mx-auto w-full max-w-md lg:mx-0"}>
        <h1 className="text-3xl font-extrabold text-fg sm:text-4xl">{title}</h1>
        {subtitle ? <p className="mt-2 text-muted">{subtitle}</p> : null}
        <div className="mt-8">{children}</div>
      </div>
      <div className="relative hidden h-[560px] overflow-hidden rounded-[2rem] shadow-lift lg:sticky lg:top-24 lg:block">
        <Image
          src="https://images.unsplash.com/photo-1593113646773-028c64a8f1b8?w=1000&q=75&auto=format&fit=crop"
          alt=""
          fill
          sizes="40vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/70 via-navy-950/10 to-transparent" />
      </div>
    </div>
  );
}
