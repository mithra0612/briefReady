import Nav from "@/components/Nav";
import Tool from "@/components/Tool";

export const metadata = { title: "Try BriefReady" };

export default function Page() {
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-6xl px-5 pt-8 pb-24">
        <div className="mb-8">
          <p className="eyebrow mb-2">BriefReady Workspace</p>
          <h1 className="display text-[32px] md:text-[44px] max-w-3xl">Turn a client message into a <span className="accent-serif">verified</span> brief.</h1>
        </div>
        <Tool />
      </main>
    </>
  );
}
