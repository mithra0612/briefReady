import Link from "next/link";

export default function Nav() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-cream/95 backdrop-blur">
      <nav aria-label="Main" className="mx-auto max-w-6xl px-4 sm:px-5 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight text-ink min-h-[44px]">
          <span aria-hidden className="grid place-items-center w-8 h-8 rounded-lg bg-ink text-flame text-[14px] font-semibold">B</span>
          <span>BriefReady</span>
        </Link>
        <div className="hidden md:flex items-center gap-7 text-[14px] text-muted">
          <Link href="/#problem" className="hover:text-ink transition">The problem</Link>
          <Link href="/#how" className="hover:text-ink transition">How it works</Link>
          <Link href="/#trust" className="hover:text-ink transition">Why trust it</Link>
          <Link href="/trust" className="hover:text-ink transition">Proof</Link>
        </div>
        <div className="flex items-center gap-1 sm:gap-3">
          <Link href="/trust" className="md:hidden text-[14px] text-muted hover:text-ink px-2 min-h-[44px] inline-flex items-center">Proof</Link>
          <Link href="/app" className="btn !px-4 text-[14px]">Open tool <span aria-hidden>→</span></Link>
        </div>
      </nav>
    </header>
  );
}
