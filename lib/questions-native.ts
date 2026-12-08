import { Param } from "./types";

// Client questions in Tamil script (taScript) and Hindi in Devanagari (hiScript).
// Same shape as BANK, HEAD, TAIL and OPTIONS in lib/questions.ts. {q} is the client's own vague phrase.
// Written to be plain and polite for a small-business client, not word-for-word translations.
// Everyday English words clients already use (website, logo, pages, budget, login) are kept in English.
// Hindi first-person wording avoids gendered verb forms, since the sender and client can be anyone.
// Not wired into the UI yet. Draft wording: Tamil to be reviewed by Mouleeswaran P, then by Madhumithra M.

export type Script = "taScript" | "hiScript";
export interface NativeBank { missing: string; unclear?: string }

export const BANK_NATIVE: Record<Script, Record<Param, NativeBank>> = {
  taScript: {
    deliverables: {
      missing: "நான் சரியாக என்ன செய்து தர வேண்டும்? (உதாரணமாக website, logo, source files)",
    },
    scope: {
      missing: "எத்தனை pages அல்லது பகுதிகள் வேண்டும்? (உதாரணமாக Home, Shop, About, Contact)",
      unclear: "“{q}” என்று சொன்னீர்கள். முதல் version-ல் எந்தெந்த features அல்லது pages இருக்க வேண்டும்?",
    },
    style: {
      missing: "உங்களுக்குப் பிடித்த examples, நிறங்கள் அல்லது style ஏதாவது இருக்கிறதா?",
      unclear: "“{q}” என்றால் எப்படி இருக்க வேண்டும்? உங்களுக்குப் பிடித்த 2 அல்லது 3 examples அனுப்ப முடியுமா?",
    },
    timeline: {
      missing: "இது எப்போதுக்குள் தயாராக வேண்டும்?",
      unclear: "“{q}” என்றால், எந்தத் தேதிக்குள் live ஆக வேண்டும்?",
    },
    budget: {
      missing: "உங்கள் budget சுமார் எவ்வளவு? ஒரு range சொன்னால் போதும்.",
    },
    content: {
      missing: "Text, photos, logo எல்லாம் நீங்கள் தருவீர்களா, அல்லது நான் தயார் செய்ய வேண்டுமா?",
    },
    done: {
      missing: "வேலை முடிந்தது என்று எப்படி முடிவு செய்வோம்? (launch அன்று என்னென்ன வேலை செய்ய வேண்டும்?)",
      unclear: "“{q}” என்று சொன்னீர்கள். Launch அன்று சரியாக என்னென்ன செய்ய முடிய வேண்டும்?",
    },
    revisions: {
      missing: "எத்தனை முறை மாற்றங்கள் (changes) செய்து தர வேண்டும்?",
    },
  },
  hiScript: {
    deliverables: {
      missing: "मुझे ठीक-ठीक क्या बनाकर देना है? (जैसे website, logo, source files)",
    },
    scope: {
      missing: "कितने pages या sections चाहिए? (जैसे Home, Shop, About, Contact)",
      unclear: "आपने “{q}” कहा। पहले version में कौन-कौन से features या pages होने चाहिए?",
    },
    style: {
      missing: "क्या कोई examples, रंग या style है जो आपको पसंद है?",
      unclear: "“{q}” से आपका क्या मतलब है? आपको पसंद आने वाले 2-3 examples भेज सकते हैं?",
    },
    timeline: {
      missing: "यह कब तक तैयार चाहिए?",
      unclear: "“{q}” से आपका मतलब है किस तारीख तक live होना चाहिए?",
    },
    budget: {
      missing: "आपका budget लगभग कितना है? एक range बता दें तो काफ़ी है।",
    },
    content: {
      missing: "Text, photos और logo आप देंगे, या ये मुझे बनाने होंगे?",
    },
    done: {
      missing: "काम पूरा हुआ, यह कैसे तय करेंगे? (launch के दिन क्या-क्या चलना चाहिए?)",
      unclear: "आपने “{q}” कहा। Launch के दिन ठीक-ठीक क्या हो पाना चाहिए?",
    },
    revisions: {
      missing: "कितनी बार बदलाव (changes) शामिल होने चाहिए?",
    },
  },
};

export const HEAD_NATIVE: Record<Script, string> = {
  taScript: "வணக்கம், விவரங்களுக்கு நன்றி. வேலையைத் தொடங்கும் முன் சில சிறிய கேள்விகள்:",
  hiScript: "नमस्ते, जानकारी के लिए धन्यवाद। काम शुरू करने से पहले कुछ छोटे सवाल:",
};

export const TAIL_NATIVE: Record<Script, string> = {
  taScript: "நன்றி, இது உங்களுக்குச் சரியான plan தர எனக்கு உதவும்.",
  hiScript: "धन्यवाद, इससे आपको सही plan देने में मदद मिलेगी।",
};

// Tap options for the client page, in the same order as OPTIONS in lib/questions.ts.
export const OPTIONS_NATIVE: Record<Script, Record<Param, string[]>> = {
  taScript: {
    deliverables: ["Website", "Mobile app", "Logo மற்றும் brand identity", "வேறு ஏதாவது, நான் விளக்குகிறேன்"],
    scope: ["1 முதல் 3 pages", "4 முதல் 8 pages", "9 அல்லது அதற்கு மேல் pages", "தெரியவில்லை, நீங்களே பரிந்துரையுங்கள்"],
    style: ["எளிமையாகவும் சுத்தமாகவும்", "பளிச்சென்ற நிறங்களுடன்", "ஆடம்பரமாகவும் நேர்த்தியாகவும்", "நான் examples அனுப்புகிறேன்"],
    timeline: ["1 வாரத்துக்குள்", "2 வாரத்துக்குள்", "1 மாதத்துக்குள்", "அவசரம் இல்லை"],
    budget: ["₹10,000-க்குள்", "₹10,000 முதல் ₹25,000 வரை", "₹25,000 முதல் ₹50,000 வரை", "₹50,000-க்கு மேல்", "பேசி முடிவு செய்யலாம்"],
    content: ["எல்லாவற்றையும் நானே தருகிறேன்", "சிலவற்றை நான் தருகிறேன்", "நீங்களே தயார் செய்யுங்கள்", "தெரியவில்லை"],
    done: ["Website பார்ப்பவர்கள் என்னைத் தொடர்பு கொள்ளலாம்", "வாடிக்கையாளர்கள் order செய்து பணம் செலுத்தலாம்", "Users sign up செய்து login செய்யலாம்", "நான் விளக்குகிறேன்"],
    revisions: ["1 முறை", "2 முறை", "3 முறை", "தெரியவில்லை"],
  },
  hiScript: {
    deliverables: ["Website", "Mobile app", "Logo और brand identity", "कुछ और, विवरण अलग से भेजेंगे"],
    scope: ["1 से 3 pages", "4 से 8 pages", "9 या उससे ज़्यादा pages", "पक्का नहीं, आप सुझाव दें"],
    style: ["साफ़ और सादा", "चटकीले रंगों वाला", "Luxury और शानदार", "Examples अलग से भेजेंगे"],
    timeline: ["1 हफ़्ते के अंदर", "2 हफ़्ते के अंदर", "1 महीने के अंदर", "कोई जल्दी नहीं"],
    budget: ["₹10,000 से कम", "₹10,000 से ₹25,000", "₹25,000 से ₹50,000", "₹50,000 से ज़्यादा", "बात करके तय करें"],
    content: ["सब कुछ हमारी तरफ़ से", "कुछ चीज़ें हमारी तरफ़ से", "आप ही बना दें", "पक्का नहीं"],
    done: ["लोग मुझसे संपर्क कर सकें", "ग्राहक order करके पेमेंट कर सकें", "Users sign up और login कर सकें", "विस्तार से अलग बताएँगे"],
    revisions: ["1 बार", "2 बार", "3 बार", "पक्का नहीं"],
  },
};
