import Link from "next/link";

export default function Nav() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
      <nav className="mx-auto max-w-6xl px-5 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight text-ink">
          <span className="grid place-items-center w-8 h-8 rounded-lg bg-ink text-white text-[14px] font-semibold">B</span>
          <span>BriefReady</span>
        </Link>
        <div className="hidden md:flex items-center gap-7 text-[14px] text-muted">
          <Link href="/#problem" className="hover:text-ink transition">The problem</Link>
          <Link href="/#how" className="hover:text-ink transition">How it works</Link>
          <Link href="/#trust" className="hover:text-ink transition">Why trust it</Link>
          <Link href="/trust" className="hover:text-ink transition">Proof</Link>
        </div>
        <Link href="/app" className="btn !py-2 !px-4 text-[14px]">Open workspace <span aria-hidden>→</span></Link>
      </nav>
    </header>
  );
}
