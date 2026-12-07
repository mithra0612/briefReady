import { Evidence } from "./types";

export interface Sample { id: string; label: string; lang: string; text: string; evidence: Evidence[] }

// Written by the team for the demo. Hand-labelled, so these always work even if the model is slow or offline.
export const SAMPLES: Sample[] = [
  {
    id: "s1", label: "Five words", lang: "English",
    text: "Build a modern website quickly.",
    evidence: [
      { param: "deliverables", status: "confirmed", quote: "website" },
      { param: "style", status: "unclear", quote: "modern" },
      { param: "timeline", status: "unclear", quote: "quickly" },
      { param: "scope", status: "missing" }, { param: "budget", status: "missing" }, { param: "content", status: "missing" },
      { param: "done", status: "missing" }, { param: "revisions", status: "missing" },
    ],
  },
  {
    id: "s2", label: "Boutique site", lang: "Tanglish",
    text: "Hi anna, boutique ku website venum. Simple ah irukanum, Myntra madhiri but cheaper look. ASAP pls. Budget pesalam.",
    evidence: [
      { param: "deliverables", status: "confirmed", quote: "boutique ku website" },
      { param: "style", status: "unclear", quote: "Simple ah" },
      { param: "style", status: "unclear", quote: "Myntra madhiri but cheaper look" },
      { param: "timeline", status: "unclear", quote: "ASAP" },
      { param: "budget", status: "missing", quote: "Budget pesalam" },
      { param: "scope", status: "missing" }, { param: "content", status: "missing" }, { param: "done", status: "missing" }, { param: "revisions", status: "missing" },
    ],
  },
  {
    id: "s3", label: "Delivery app", lang: "Hinglish",
    text: "Bhai delivery ka app banana hai, bas simple sa. Jaldi chahiye. Payment bhi hona chahiye aur admin panel bhi. Kitna lagega?",
    evidence: [
      { param: "deliverables", status: "confirmed", quote: "delivery ka app" },
      { param: "deliverables", status: "confirmed", quote: "Payment bhi hona chahiye aur admin panel bhi" },
      { param: "style", status: "unclear", quote: "simple sa" },
      { param: "timeline", status: "unclear", quote: "Jaldi" },
      { param: "budget", status: "missing", quote: "Kitna lagega?" },
      { param: "scope", status: "missing" }, { param: "content", status: "missing" }, { param: "done", status: "missing" }, { param: "revisions", status: "missing" },
    ],
  },
  {
    id: "s4", label: "Logo and brand", lang: "English",
    text: "Need a logo and brand identity for my startup, something fresh and premium. Will share details later. Need it before launch.",
    evidence: [
      { param: "deliverables", status: "confirmed", quote: "a logo and brand identity" },
      { param: "style", status: "unclear", quote: "fresh and premium" },
      { param: "content", status: "missing", quote: "Will share details later" },
      { param: "timeline", status: "unclear", quote: "before launch" },
      { param: "scope", status: "missing" }, { param: "budget", status: "missing" }, { param: "done", status: "missing" }, { param: "revisions", status: "missing" },
    ],
  },
  {
    id: "s5", label: "Chat in pieces", lang: "English, 5 messages",
    text: "need website\nfor my coaching class\nstudents should be able to join\nlike Unacademy but small\nthis month end",
    evidence: [
      { param: "deliverables", status: "confirmed", quote: "website" },
      { param: "deliverables", status: "confirmed", quote: "students should be able to join" },
      { param: "scope", status: "unclear", quote: "like Unacademy but small" },
      { param: "timeline", status: "unclear", quote: "this month end" },
      { param: "style", status: "missing" }, { param: "budget", status: "missing" }, { param: "content", status: "missing" },
      { param: "done", status: "missing" }, { param: "revisions", status: "missing" },
    ],
  },
  {
    id: "s6", label: "Ganeshotsav site", lang: "Marathi (English letters)",
    text: "Namaskar dada, aamchya Ganeshotsav mandal sathi website pahije. Sadha pan jhakkas disla pahije, Dagdusheth sarkha. Lavkar pahije, Ganpati aadhi. Online donation pan pahije. Budget kiti lagel?",
    evidence: [
      { param: "deliverables", status: "confirmed", quote: "mandal sathi website" },
      { param: "deliverables", status: "confirmed", quote: "Online donation pan pahije" },
      { param: "style", status: "unclear", quote: "Sadha pan jhakkas" },
      { param: "style", status: "unclear", quote: "Dagdusheth sarkha" },
      { param: "timeline", status: "unclear", quote: "Lavkar" },
      { param: "timeline", status: "unclear", quote: "Ganpati aadhi" },
      { param: "budget", status: "missing", quote: "Budget kiti lagel?" },
      { param: "scope", status: "missing" }, { param: "content", status: "missing" }, { param: "done", status: "missing" }, { param: "revisions", status: "missing" },
    ],
  },
];
