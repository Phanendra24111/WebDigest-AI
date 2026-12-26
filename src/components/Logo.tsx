import Link from "next/link";

export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden className="shrink-0">
      <defs>
        <linearGradient id="wd-logo-g" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8a5cff" />
          <stop offset="1" stopColor="#ff3d94" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="32" height="32" rx="9" fill="url(#wd-logo-g)" />
      <rect x="5.5" y="13" width="21" height="6.4" rx="1.6" fill="#ffe14d" transform="rotate(-2 16 16)" />
      <path d="M7.5 8.2h17" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".5" />
      <path d="M7.5 16.3h12.5" stroke="#1b1243" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M7.5 24h9" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".5" />
    </svg>
  );
}

export default function Logo({ href = "/", size = 30 }: { href?: string; size?: number }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5">
      <span className="transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
        <LogoMark size={size} />
      </span>
      <span className="font-display text-[1.35rem] font-semibold leading-none tracking-tight">
        web<em className="font-medium text-accent">digest</em>
      </span>
    </Link>
  );
}
