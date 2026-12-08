// Client requests of the kind a freelancer could realistically receive.
// Drafted with Claude Code (AI) for Mouleeswaran P, modelled on typical small-business chat messages.
// They are NOT copied from real client chats and contain no real names, phone numbers or emails.
export interface RealInput { id: string; lang: string; text: string }

export const REAL_INPUTS: RealInput[] = [
  {
    id: "en-1", lang: "English",
    text: "Hi, I run a small bakery and need a website. Around 4 pages: Home, Menu, About, Contact. Budget is Rs 15,000 and I need it by 20th January. I will provide the photos and menu text.",
  },
  {
    id: "en-2", lang: "English",
    text: "Hey, can you make a logo for my cafe? Something modern and catchy. Need it soon. How much will it cost?",
  },
  {
    id: "en-3", lang: "English",
    text: "We need a mobile app for our gym. Members should be able to book classes and pay online. Admin panel for the trainers too. Launch is next week but budget is flexible. Unlimited revisions please.",
  },
  {
    id: "tg-1", lang: "Tanglish",
    text: "Anna, en saree kadai ku oru website venum. Simple ah irukanum, Nalli madhiri but small. Romba urgent. Budget pesalam.",
  },
  {
    id: "tg-2", lang: "Tanglish",
    text: "Bro tuition centre ku app venum. Students should be able to see marks. 3 weeks la mudikanum. 25k budget. Photos naan tharen.",
  },
  {
    id: "hg-1", lang: "Hinglish",
    text: "Bhai mere kirana store ke liye online store banana hai. Thoda simple sa chahiye, jaldi chahiye. Kitna lagega?",
  },
  {
    id: "hg-2", lang: "Hinglish",
    text: "Hello ji, coaching class ke liye website chahiye, 6 pages. Professional look hona chahiye. Budget ₹20,000 max, 2 weeks mein chahiye. 2 rounds of changes theek hai.",
  },
  {
    id: "ta-1", lang: "Tamil (Tamil script)",
    text: "வணக்கம், என் துணிக்கடைக்கு ஒரு இணையதளம் வேண்டும். எளிமையாக இருக்க வேண்டும். சீக்கிரம் வேண்டும். விலை எவ்வளவு?",
  },
  {
    id: "ta-2", lang: "Tamil (Tamil script)",
    text: "எங்கள் உணவகத்திற்கு ஒரு லோகோ வேண்டும். பட்ஜெட் 5000 ரூபாய். அடுத்த வாரத்திற்குள் வேண்டும்.",
  },
  {
    id: "hi-1", lang: "Hindi (Devanagari)",
    text: "नमस्ते, मुझे अपनी दुकान के लिए एक वेबसाइट चाहिए। सादा और सुंदर होनी चाहिए। जल्दी चाहिए। कितना खर्चा आएगा?",
  },
  {
    id: "hi-2", lang: "Hindi (Devanagari)",
    text: "हमारे स्कूल के लिए एक ऐप बनवाना है। बच्चे होमवर्क देख सकें और फीस ऑनलाइन भर सकें। बजट 40000 रुपये है।",
  },
  {
    id: "mx-1", lang: "Mixed (Tanglish + Tamil script)",
    text: "Hi sir, beauty parlour ku website venum. அழகா இருக்கணும். Instagram madhiri photos podanum. Next week ku ready aaganum.",
  },
  {
    id: "mx-2", lang: "Mixed (Hinglish + Devanagari)",
    text: "Sir mujhe ek landing page chahiye apne yoga classes ke liye. डिज़ाइन premium होना चाहिए। Budget 10k, by Friday.",
  },
  {
    id: "mx-3", lang: "Mixed (English + Hinglish, contradictory)",
    text: "Need an e-commerce store with 50 products, payments and login. Budget only 5k and needed in 3 days. Simple sa, nothing fancy.",
  },
];
