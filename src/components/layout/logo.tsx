import Link from "next/link";
import { cn } from "@/lib/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9", className)} aria-hidden>
      <defs>
        <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#32d583" />
          <stop offset="1" stopColor="#039855" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill="url(#logo-g)" />
      {/* Сердце из двух ладоней-листьев */}
      <path
        d="M20 30.5c-.4 0-.8-.1-1.1-.4C14.2 26.2 10 22.6 10 17.9 10 14.6 12.5 12 15.6 12c1.8 0 3.4.9 4.4 2.3 1-1.4 2.6-2.3 4.4-2.3 3.1 0 5.6 2.6 5.6 5.9 0 4.7-4.2 8.3-8.9 12.2-.3.3-.7.4-1.1.4Z"
        fill="#fff"
      />
      <path d="M20 26.4c0-4.6 1.9-8 5.6-10.3" stroke="#039855" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <path d="M21.2 20.6c1.6.2 2.9-.2 4-1.3" stroke="#039855" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function Logo({ name, tagline, className }: { name: string; tagline: string; className?: string }) {
  return (
    <Link href="/" className={cn("group flex items-center gap-2.5", className)} aria-label={name}>
      <LogoMark className="transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[0.95rem] font-extrabold tracking-tight text-fg sm:text-[1.05rem]">{name}</span>
        <span className="mt-1 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-accent-text sm:text-[0.68rem] sm:tracking-[0.14em]">{tagline}</span>
      </span>
    </Link>
  );
}
