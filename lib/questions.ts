import { Lang, Param, Question } from "./types";
import { BANK_NATIVE, HEAD_NATIVE, OPTIONS_NATIVE, TAIL_NATIVE, type Script } from "./questions-native";

// Roman-script languages live in BANK below; Tamil and Hindi script come from lib/questions-native.ts.
type RomanLang = "en" | "ta" | "hi" | "mr";
type T = Record<RomanLang, string>;
const SCRIPT: Partial<Record<Lang, Script>> = { tamil: "taScript", hindi: "hiScript" };
interface Bank { missing: T; unclear?: T }

// Hand-written wording in English, Tanglish (ta) and Hinglish (hi) and Marathi in Roman script (mr). {q} is the client's own vague phrase.
export const BANK: Record<Param, Bank> = {
  deliverables: {
    missing: { en: "What exactly should I deliver (for example website, logo, source files)?", ta: "Enna enna deliver pannanum? (website, logo, source files maadiri)", hi: "Mujhe exactly kya deliver karna hai? (jaise website, logo, source files)", mr: "Mala nemke kay deliver karaych aahe? (udaharnarth website, logo, source files)" },
  },
  scope: {
    missing: { en: "How many pages or sections do you need (for example Home, Shop, About, Contact)?", ta: "Evlo pages or sections venum? (Home, Shop, About, Contact maadiri)", hi: "Kitne pages ya sections chahiye? (jaise Home, Shop, About, Contact)", mr: "Kiti pages kinva sections pahijet? (udaharnarth Home, Shop, About, Contact)" },
    unclear: { en: "By “{q}”, which features or pages should be included in the first version?", ta: "“{q}” na, first version la enna enna features or pages venum?", hi: "“{q}” se kya matlab hai, pehle version me kaun se features ya pages chahiye?", mr: "“{q}” mhanje nakki kay, pahilya version madhe konte features kinva pages pahijet?" },
  },
  style: {
    missing: { en: "Are there any examples, colours or styles you like?", ta: "Pidichcha examples, colours or style edhavadhu iruka?", hi: "Koi examples, colours ya style pasand hai?", mr: "Tumhala aavadlele kahi examples, colours kinva style aahet ka?" },
    unclear: { en: "By “{q}”, can you share 2 or 3 examples you like?", ta: "“{q}” na enna? Pidichcha 2-3 examples share panna mudiyuma?", hi: "“{q}” se kya matlab hai? 2-3 examples bhej sakte hain jo pasand hain?", mr: "“{q}” mhanje nakki kay? Tumhala aavadlele 2-3 examples pathvu shakta ka?" },
  },
  timeline: {
    missing: { en: "By when do you need this ready?", ta: "Evlo naal la ready aaganum?", hi: "Ye kab tak ready chahiye?", mr: "He kevha paryant ready pahije?" },
    unclear: { en: "By “{q}”, what date do you need it live?", ta: "“{q}” na, endha date ku live aaganum?", hi: "“{q}” se kya matlab hai, kaunsi date tak live chahiye?", mr: "“{q}” mhanje nakki kontya tarkhela live pahije?" },
  },
  budget: {
    missing: { en: "What budget range are you comfortable with?", ta: "Budget evlo range la irukku nu sollunga?", hi: "Aapka budget kitna hai, koi range bata sakte hain?", mr: "Tumcha budget kiti aahe, kahi range sangu shakta ka?" },
  },
  content: {
    missing: { en: "Will you provide the text, photos and logo, or should I create them?", ta: "Text, photos, logo neenga tharuveengala, illa naan create pannanuma?", hi: "Text, photos aur logo aap denge ya mujhe banane honge?", mr: "Text, photos ani logo tumhi dyal ka, ki mala banvayche aahet?" },
  },
  done: {
    missing: { en: "How will we know the project is finished (what must work on launch day)?", ta: "Project mudinjuchu nu epdi theriyum? (launch anrikku enna work aaganum?)", hi: "Kaam khatam kaise maanenge? (launch ke din kya chalna chahiye?)", mr: "Kaam purna jhale he kasa olkhaych? (launch chya divshi kay chalaila pahije?)" },
    unclear: { en: "You said “{q}”. What exactly should be possible on launch day?", ta: "“{q}” nu sonninga. Launch anrikku exact ah enna panna mudiyanum?", hi: "Aapne “{q}” kaha. Launch ke din exactly kya hona chahiye?", mr: "Tumhi “{q}” mhanlat. Launch chya divshi nakki kay karta yayla pahije?" },
  },
  revisions: {
    missing: { en: "How many rounds of changes should be included?", ta: "Evlo round changes allowed?", hi: "Kitne round ke changes included honge?", mr: "Kiti veli badal (changes) included aahet?" },
  },
};

// The question template for a parameter. unclear = the client used a vague phrase, inserted as {q}.
export function template(param: Param, lang: Lang, unclear: boolean): string {
  const s = SCRIPT[lang];
  if (s) {
    const n = BANK_NATIVE[s][param];
    return unclear && n.unclear ? n.unclear : n.missing;
  }
  const b = BANK[param];
  return unclear && b.unclear ? b.unclear[lang as RomanLang] : b.missing[lang as RomanLang];
}

export function questionText(q: Question, lang: Lang): string {
  return template(q.param, lang, !!q.unclearQuote).replace("{q}", q.unclearQuote ?? "");
}

// Tap options shown to the client, in their language. Same order in every language.
export function optionsFor(param: Param, lang: Lang): string[] {
  const s = SCRIPT[lang];
  return s ? OPTIONS_NATIVE[s][param] : OPTIONS[param];
}

const HEAD: T = { en: "Hi, thanks for the details. A few quick questions before I start:", ta: "Hi, details ku nandri. Start panra munnadi konjam questions:", hi: "Hi, details ke liye shukriya. Shuru karne se pehle kuch sawal:", mr: "Namaskar, mahitibaddal dhanyawad. Suru karnyapurvi kahi lahan prashna:" };
const TAIL: T = { en: "Thanks, this will help me give you an accurate plan.", ta: "Nandri, idhu naan correct plan tara help pannum.", hi: "Shukriya, isse main sahi plan de paunga.", mr: "Dhanyawad, yamule mala yogya plan deta yeil." };

// Joins the questions the user chose (by default the Must Confirm ones) into one numbered message.
export function clientMessage(questions: Question[], lang: Lang): string {
  const lines = questions.map((q, i) => `${i + 1}. ${questionText(q, lang)}`);
  const s = SCRIPT[lang];
  const head = s ? HEAD_NATIVE[s] : HEAD[lang as RomanLang];
  const tail = s ? TAIL_NATIVE[s] : TAIL[lang as RomanLang];
  return [head, "", ...lines, "", tail].join("\n");
}

// Tap options for the client page. They are choices for the client to make, not facts about the project.
export const OPTIONS: Record<Param, string[]> = {
  deliverables: ["Website", "Mobile app", "Logo and brand identity", "Something else, I will explain"],
  scope: ["1 to 3 pages", "4 to 8 pages", "9 or more pages", "Not sure, please suggest"],
  style: ["Clean and minimal", "Bold and colourful", "Luxury and elegant", "I will send examples"],
  timeline: ["Within 1 week", "Within 2 weeks", "Within 1 month", "Flexible"],
  budget: ["Under ₹10,000", "₹10,000 to ₹25,000", "₹25,000 to ₹50,000", "Above ₹50,000", "Let us discuss"],
  content: ["I will provide everything", "I will provide some", "Please create it", "Not sure"],
  done: ["Visitors can contact me", "Customers can order and pay", "Users can sign up and log in", "I will explain"],
  revisions: ["1 round", "2 rounds", "3 rounds", "Not sure"],
};
