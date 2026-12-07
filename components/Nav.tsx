import Link from "next/link";

export default function Nav({ dark = false }: { dark?: boolean }) {
  return (
    <header className="px-5 pt-4 sticky top-0 z-30">
      <nav className="mx-auto max-w-6xl flex items-center justify-between rounded-full bg-cream/80 backdrop-blur pl-5 pr-2 py-2">
        <Link href="/" className="flex items-center gap-2 font-medium tracking-tight">
          <span className="grid place-items-center w-7 h-7 rounded-lg bg-ink text-paper text-[13px]">B</span>
          BriefReady
        </Link>
        <div className="hidden md:flex items-center gap-7 text-[14px] text-muted">
          <Link href="/#problem" className="hover:text-ink">The problem</Link>
          <Link href="/#how" className="hover:text-ink">How it works</Link>
          <Link href="/#trust" className="hover:text-ink">Why trust it</Link>
          <Link href="/trust" className="hover:text-ink">Proof</Link>
        </div>
        <Link href="/app" className="btn !py-2 !px-5 text-[14px]">Try it <span aria-hidden>→</span></Link>
      </nav>
    </header>
  );
}
