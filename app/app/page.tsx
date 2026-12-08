import Nav from "@/components/Nav";
import Tool from "@/components/Tool";

export const metadata = { title: "BriefReady: check a client request" };

export default function Page() {
  return (
    <>
      <Nav />
      <main id="main" className="mx-auto max-w-6xl px-4 sm:px-5 pt-6 sm:pt-8 pb-16">
        <h1 className="display text-[28px] sm:text-[36px] max-w-3xl mb-6">
          What did the client <span className="accent-serif">actually</span> say?
        </h1>
        <Tool />
      </main>
    </>
  );
}
