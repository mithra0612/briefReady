import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/instrument-serif/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "BriefReady: from a vague request to a brief you can trust",
  description: "Paste a client request. See what is confirmed, unclear and missing, with the client's own words as proof, and what to ask first.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        {/* Navy + gold is the default. ?theme=classic switches to the old palette (persisted), ?theme=default resets. */}
        <script dangerouslySetInnerHTML={{ __html: `try{var q=new URLSearchParams(location.search).get("theme");if(q==="classic")localStorage.setItem("br-theme","classic");else if(q)localStorage.removeItem("br-theme");if(localStorage.getItem("br-theme")==="classic")document.documentElement.setAttribute("data-theme","classic")}catch(e){}` }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
