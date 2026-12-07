import Nav from "@/components/Nav";
import Tool from "@/components/Tool";

export const metadata = { title: "Try BriefReady" };

export default function Page() {
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-6xl px-5 pt-10 pb-24">
        <p className="eyebrow mb-4">Try it</p>
        <h1 className="display text-[44px] md:text-[64px] max-w-3xl">Paste a request. See what the client <span className="accent-serif">really</span> said.</h1>
        <div className="mt-10"><Tool /></div>
      </main>
    </>
  );
}
