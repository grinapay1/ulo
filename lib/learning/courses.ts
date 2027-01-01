/**
 * Learning & Development Centre — course content as data.
 *
 * Courses and lessons live here, in code, so a new lesson is a data entry,
 * not a new page. Only learner progress is stored in the database
 * (LessonProgress). Keep the language simple and warm: many learners are
 * non-native English speakers, and the French course teaches beginners.
 */

import type { Locale } from "@/lib/i18n/dictionaries";

export type PhraseItem = {
  term: string;
  meaning: string;
  /** Simple "how it sounds" respelling, for language lessons. */
  sound?: string;
  note?: string;
};

export type DialogueLine = {
  speaker: string;
  text: string;
  translation?: string;
};

export type DialogueScene = {
  title?: string;
  lines: DialogueLine[];
};

export type LessonSection =
  | { kind: "text"; heading: string; paragraphs?: string[]; bullets?: string[] }
  | { kind: "callout"; heading: string; text: string }
  | { kind: "phrases"; heading: string; intro?: string; items: PhraseItem[] }
  | { kind: "dialogue"; heading: string; intro?: string; scenes: DialogueScene[] }
  | { kind: "steps"; heading: string; intro?: string; steps: { title: string; text: string }[] }
  | { kind: "words"; heading: string; intro?: string; use: string[]; avoid: string[] }
  | { kind: "examples"; heading: string; intro?: string; posts: { label: string; text: string }[] }
  | { kind: "practice"; heading: string; text: string };

export type QuizQuestion = {
  question: string;
  options: string[];
  /** Index into options. */
  answer: number;
  why?: string;
};

export type Lesson = {
  slug: string;
  title: string;
  /** French display title for the lesson list / page header. Body stays as authored. */
  titleFr: string;
  intro: string;
  sections: LessonSection[];
  quiz?: QuizQuestion[];
};

export type UpcomingLesson = {
  title: string;
  titleFr: string;
  note?: string;
};

export type Course = {
  slug: string;
  title: string;
  /** French display fields for the catalogue (cards, course page header). */
  titleFr: string;
  tagline: string;
  taglineFr: string;
  description: string;
  descriptionFr: string;
  category: string;
  categoryFr: string;
  level?: string;
  levelFr?: string;
  bonus?: boolean;
  lessons: Lesson[];
  upcomingLessons: UpcomingLesson[];
};

export const courses: Course[] = [
  {
    slug: "french-a1-communication",
    title: "Basic Communication in French",
    titleFr: "Communication de base en français",
    tagline: "Speak your first real French at work.",
    taglineFr: "Dites vos premiers vrais mots de français au travail.",
    description:
      "A bonus course for every member of staff. Greet people, introduce yourself, be polite, and handle simple everyday moments — a little at a time. Taught in English, made for complete beginners.",
    descriptionFr:
      "Un cours bonus pour chaque membre du personnel. Saluez les gens, présentez-vous, soyez poli et gérez les petits moments du quotidien — petit à petit. Enseigné en anglais, conçu pour les débutants complets.",
    category: "Language learning",
    categoryFr: "Apprentissage des langues",
    level: "A1 · Beginner",
    levelFr: "A1 · Débutant",
    bonus: true,
    lessons: [
      {
        slug: "greetings-and-introductions",
        title: "Bonjour ! Greetings & Introductions",
        titleFr: "Bonjour ! Salutations et présentations",
        intro:
          "Your first French lesson: how to say hello properly, introduce yourself, and be polite — the words you will use every single day in France.",
        sections: [
          {
            kind: "text",
            heading: "Why French at Grina",
            paragraphs: [
              "Grina works in France and with French-speaking partners and friends. A warm « Bonjour » opens doors: it says you respect people and you are happy to meet them. You do not need perfect French — a few kind words, said with a smile, already change the whole conversation.",
            ],
          },
          {
            kind: "callout",
            heading: "The golden rule",
            text: "In France, you always greet before you ask for anything. Bonjour first, always — then your question. Skipping the greeting can feel rude, even if you did not mean it.",
          },
          {
            kind: "phrases",
            heading: "Core greetings",
            intro: "Learn these first. The small text under each phrase shows how it sounds.",
            items: [
              { term: "Bonjour", meaning: "Hello / Good day", sound: "bon-ZHOOR", note: "Use all day, with everyone. The safest word in French." },
              { term: "Bonsoir", meaning: "Good evening", sound: "bon-SWAHR", note: "From late afternoon and in the evening." },
              { term: "Salut", meaning: "Hi", sound: "sah-LÜ", note: "Friends and close colleagues only." },
              { term: "Au revoir", meaning: "Goodbye", sound: "oh ruh-VWAHR" },
              { term: "Bonne journée", meaning: "Have a good day", sound: "bon zhoor-NAY", note: "Say it when you leave during the day." },
              { term: "À bientôt", meaning: "See you soon", sound: "ah bee-EN-toh" },
              { term: "Merci", meaning: "Thank you", sound: "mair-SEE" },
              { term: "Merci beaucoup", meaning: "Thank you very much", sound: "mair-SEE boh-KOO" },
              { term: "S'il vous plaît", meaning: "Please", sound: "seel voo PLEH", note: "Formal — the one to use with vous." },
              { term: "S'il te plaît", meaning: "Please", sound: "seel tuh PLEH", note: "Informal — the one to use with tu." },
              { term: "Excusez-moi", meaning: "Excuse me", sound: "ex-kew-ZAY mwah", note: "Formal. Use it to get attention politely." },
              { term: "Pardon", meaning: "Sorry / excuse me", sound: "par-DON" },
              { term: "Oui", meaning: "Yes", sound: "wee" },
              { term: "Non", meaning: "No", sound: "noh" },
              { term: "Comment allez-vous ?", meaning: "How are you?", sound: "koh-MAHN tah-lay VOO", note: "Formal." },
              { term: "Ça va ?", meaning: "How are you?", sound: "sah VAH", note: "Informal." },
              { term: "Ça va bien, merci", meaning: "I'm well, thank you", sound: "sah vah bee-EN, mair-SEE" },
              { term: "Et vous ?", meaning: "And you?", sound: "ay VOO", note: "The formal way to ask back." },
            ],
          },
          {
            kind: "text",
            heading: "Tu or Vous?",
            paragraphs: [
              "French has two words for “you”, and choosing well is a sign of respect:",
            ],
            bullets: [
              "Vous — the respectful one. Use it with managers, clients, older people, and anyone you meet for the first time.",
              "Tu — the friendly one. Use it with close colleagues and friends.",
              "When in doubt, use Vous. Nobody is ever offended by too much respect — and if someone prefers tu, they will tell you.",
            ],
          },
          {
            kind: "phrases",
            heading: "Introduce yourself",
            intro: "Four little sentences that carry you through any first meeting.",
            items: [
              { term: "Je m'appelle …", meaning: "My name is …", sound: "zhuh mah-PELL" },
              { term: "Je travaille chez Grina", meaning: "I work at Grina", sound: "zhuh trah-VYE shay GREE-nah" },
              { term: "Je suis …", meaning: "I am a/an … (your job)", sound: "zhuh SWEE" },
              { term: "Enchanté", meaning: "Nice to meet you", sound: "ahn-shahn-TAY", note: "If a man is speaking." },
              { term: "Enchantée", meaning: "Nice to meet you", sound: "ahn-shahn-TAY", note: "If a woman is speaking — it sounds exactly the same." },
            ],
          },
          {
            kind: "dialogue",
            heading: "Say it together",
            intro: "Read this little meeting out loud, twice. That is how the words become yours.",
            scenes: [
              {
                title: "A first meeting",
                lines: [
                  { speaker: "David", text: "Bonjour, je m'appelle David.", translation: "Hello, my name is David." },
                  { speaker: "Emmanuel", text: "Enchanté, je suis Emmanuel. Comment allez-vous ?", translation: "Nice to meet you, I am Emmanuel. How are you?" },
                  { speaker: "David", text: "Ça va bien, merci, et vous ?", translation: "I'm well, thank you, and you?" },
                ],
              },
            ],
          },
          {
            kind: "dialogue",
            heading: "Try it — mini dialogues",
            intro: "Two everyday scenes at work. Notice when people use tu and when they use vous.",
            scenes: [
              {
                title: "Arriving at the office in the morning",
                lines: [
                  { speaker: "Awa", text: "Bonjour, Emmanuel !", translation: "Hello, Emmanuel!" },
                  { speaker: "Emmanuel", text: "Bonjour Awa ! Ça va ?", translation: "Hello Awa! How are you?" },
                  { speaker: "Awa", text: "Ça va bien, merci. Et toi ?", translation: "I'm well, thanks. And you?" },
                  { speaker: "Emmanuel", text: "Très bien, merci. Bonne journée !", translation: "Very well, thanks. Have a good day!" },
                ],
              },
              {
                title: "Meeting a partner for the first time",
                lines: [
                  { speaker: "David", text: "Bonjour, je m'appelle David. Je travaille chez Grina.", translation: "Hello, my name is David. I work at Grina." },
                  { speaker: "Mme Martin", text: "Enchantée, David. Comment allez-vous ?", translation: "Nice to meet you, David. How are you?" },
                  { speaker: "David", text: "Ça va bien, merci. Et vous ?", translation: "I'm well, thank you. And you?" },
                  { speaker: "Mme Martin", text: "Très bien, merci.", translation: "Very well, thank you." },
                ],
              },
            ],
          },
          {
            kind: "practice",
            heading: "Your turn",
            text: "Record or write your own 3-line introduction: a greeting, your name, and where you work. For example: « Bonjour, je m'appelle …, je travaille chez Grina. » Bring it to your next team call and say it out loud — that is how it becomes yours.",
          },
        ],
        quiz: [
          {
            question: "You meet a client for the first time at 10am. You say…",
            options: ["Salut !", "Bonjour", "Au revoir", "Bonne journée"],
            answer: 1,
            why: "Bonjour is the greeting for everyone, all day — and always with someone you meet for the first time.",
          },
          {
            question: "“Je m'appelle” means…",
            options: ["I work here", "My name is", "Thank you", "See you soon"],
            answer: 1,
            why: "Je m'appelle … is how you give your name.",
          },
          {
            question: "To a senior manager, “How are you?” is…",
            options: ["Ça va ?", "Salut, ça va ?", "Comment allez-vous ?", "Et vous ?"],
            answer: 2,
            why: "With a senior manager you use the respectful vous form: Comment allez-vous ?",
          },
          {
            question: "“Merci beaucoup” means…",
            options: ["Please", "Excuse me", "Thank you very much", "Good evening"],
            answer: 2,
            why: "Merci is thank you — beaucoup makes it thank you very much.",
          },
          {
            question: "Before asking a stranger a question in France, you first say…",
            options: ["Au revoir", "Bonjour / Excusez-moi", "Merci", "Oui"],
            answer: 1,
            why: "The golden rule: greet first — Bonjour, or Excusez-moi — then ask.",
          },
        ],
      },
    ],
    upcomingLessons: [
      { title: "Numbers, days & time", titleFr: "Les nombres, les jours et l'heure", note: "Lesson 2 · coming next" },
      { title: "At the café & small talk", titleFr: "Au café et conversations légères", note: "Lesson 3 · coming next" },
      { title: "Polite requests & emails", titleFr: "Demandes polies et e-mails", note: "Lesson 4 · coming next" },
    ],
  },
  {
    slug: "intro-to-grina-platforms",
    title: "Introduction to the Grina Platforms",
    titleFr: "Introduction aux plateformes Grina",
    tagline: "Know the story. Tell it well.",
    taglineFr: "Connaissez notre histoire. Racontez-la bien.",
    description:
      "How Grina, GrinaPay, Grina AI and Ulo work — and how to tell our story on social media, the Grina way. For every member of staff.",
    descriptionFr:
      "Comment Grina, GrinaPay, Grina AI et Ulo fonctionnent — et comment raconter notre histoire sur les réseaux sociaux, à la manière Grina. Pour chaque membre du personnel.",
    category: "Company know-how",
    categoryFr: "Connaissance de l'entreprise",
    lessons: [
      {
        slug: "the-grina-story",
        title: "The Grina Story",
        titleFr: "L'histoire de Grina",
        intro: "Who we are, what we are building, and the heart behind all of it.",
        sections: [
          {
            kind: "text",
            heading: "One group, building for families",
            paragraphs: [
              "Grina is a technology group building tools for finance and energy. We are registered and working across several countries, and our teams work together across borders every day.",
            ],
          },
          {
            kind: "text",
            heading: "The Grina family",
            bullets: [
              "Grina (grina.org) — the holding company: the home that holds everything together.",
              "GrinaPay — our finance platform: diaspora guarantors standing behind loans from African banks.",
              "Grina AI — our energy platform: monitoring for meters, inverters and batteries.",
              "Ulo — our team home: where we check in, work, chat and learn. Ulo means “home” in Igbo.",
              "GrinaHomes — in research & development: energy-efficient homes, including homes for workers close to factories. No prices, no promises — it is still being designed.",
            ],
          },
          {
            kind: "callout",
            heading: "The heart of the story",
            text: "Family and trust across borders. People abroad standing by the people they love at home. Clear, honest tools. Dignity. If a post or a message does not sound like that, it is not Grina.",
          },
        ],
      },
      {
        slug: "grinapay-guarantors-and-african-banks",
        title: "GrinaPay: Guarantors & African Banks",
        titleFr: "GrinaPay : garants et banques africaines",
        intro: "What GrinaPay is, how it works in three simple steps, and what we never say in public.",
        sections: [
          {
            kind: "text",
            heading: "What it is",
            paragraphs: [
              "GrinaPay is a platform where people in the diaspora — the USA, Canada, the UK and Europe — formally guarantee loans that their family and dependants take from African banks. Because a trusted guarantor stands behind the loan, the bank can lend with peace of mind.",
            ],
          },
          {
            kind: "steps",
            heading: "How it works — the simple version",
            intro: "This is the public-safe way to explain it. Three steps, nothing more.",
            steps: [
              { title: "A guarantor signs up and gets verified", text: "They join GrinaPay and complete verification." },
              { title: "Their dependant applies for a loan", text: "With a partner African bank." },
              { title: "If a payment is ever missed, the guarantor covers it", text: "In their own currency. The bank is protected, and the family gets the chance." },
            ],
          },
          {
            kind: "text",
            heading: "Grina+",
            paragraphs: [
              "Grina+ is the guarantor's membership — $50 a year — that keeps their guarantee active.",
            ],
          },
          {
            kind: "callout",
            heading: "The one link to share",
            text: "Every public post that invites people to join uses the same link: https://app.grinapay.eu/signup — in the post, or in the bio, every time.",
          },
          {
            kind: "callout",
            heading: "What we never say publicly",
            text: "No fundraising talk. No internal mechanics. And never “Nigerian banks” — always “African banks”. If you are not sure a detail is public, leave it out.",
          },
        ],
      },
      {
        slug: "grina-ai-and-ulo",
        title: "Grina AI & Ulo",
        titleFr: "Grina AI et Ulo",
        intro: "Our energy platform, and the team home you are standing in right now.",
        sections: [
          {
            kind: "text",
            heading: "Grina AI — energy, made visible",
            paragraphs: [
              "Grina AI is our energy-monitoring platform. It gives read-only dashboards for meters, inverters and batteries, so homes, businesses and meter companies can see their usage, spot faults early and avoid surprises — like a prepaid meter quietly running out.",
              "A live pilot is running in France, Egypt and Nigeria. Grina AI is still growing — research & development alongside GrinaPay. See it at https://energy.grina.org",
            ],
          },
          {
            kind: "text",
            heading: "Ulo — our team home",
            paragraphs: [
              "Ulo is where Grina staff check in, see their tasks, chat, read announcements and learn — this very course lives here. Ulo means “home” in Igbo. Soon, other companies will be able to use Ulo for their own teams too.",
            ],
          },
          {
            kind: "callout",
            heading: "Two platforms, one story",
            text: "GrinaPay moves trust in finance. Grina AI brings clarity in energy. Ulo keeps the team at home. That is the whole map — everything we post fits somewhere on it.",
          },
        ],
      },
      {
        slug: "telling-the-story-on-social-media",
        title: "Telling the Story on Social Media",
        titleFr: "Raconter notre histoire sur les réseaux sociaux",
        intro: "How Grina sounds in public: warm, clear, and always ending with a next step.",
        sections: [
          {
            kind: "text",
            heading: "Our voice",
            paragraphs: [
              "Warm, clear, proud — and simple words. Short sentences. Real people and real family stories (always with permission) beat technical talk, every time.",
            ],
          },
          {
            kind: "steps",
            heading: "The shape of a good post",
            steps: [
              { title: "A human moment or problem", text: "Start with the person, not the product." },
              { title: "What Grina does about it, in one line", text: "One line. Not five." },
              { title: "A clear call to action", text: "Sign up, learn more, or chat with us. Every post ends with a next step." },
            ],
          },
          {
            kind: "words",
            heading: "Words we use, words we avoid",
            use: ["African banks", "Guarantor", "Dependants & family", "Verified", "Peace of mind", "Energy monitoring"],
            avoid: [
              "Raise or investment talk",
              "“Nigerian banks”",
              "Internal details and numbers that are not public",
              "Promises we can't prove",
            ],
          },
          {
            kind: "examples",
            heading: "Two posts that sound like Grina",
            intro: "Read the shape: human moment first, one line on what Grina does, then the call to action.",
            posts: [
              {
                label: "GrinaPay — model post",
                text: "When a mother needed a loan for her small shop, her son in London stood as her guarantor — and the bank could say yes with peace of mind. Family, standing by family. That's GrinaPay. Get verified today: https://app.grinapay.eu/signup",
              },
              {
                label: "Grina AI — model post",
                text: "The worst bill is the one you didn't see coming. Grina AI watches meters, inverters and batteries in one clear dashboard, so homes and businesses spot problems early. Energy, made visible: https://energy.grina.org",
              },
            ],
          },
          {
            kind: "practice",
            heading: "Your turn",
            text: "Draft one post about GrinaPay or Grina AI using the 3-part shape: a human moment, one line on what Grina does, and a clear call to action. Share it with your manager in Ulo chat for a quick review before posting.",
          },
        ],
        quiz: [
          {
            question: "Which wording do we always use in public posts?",
            options: ["Nigerian banks", "African banks", "Local banks only", "Foreign banks"],
            answer: 1,
            why: "Always “African banks” — that is the dream, and the correct public wording.",
          },
          {
            question:
              "Spot the problem: “GrinaPay helps diaspora guarantors stand by their families with African banks. We build tools for finance and energy.” What's missing?",
            options: ["A call to action", "The word “guarantor”", "A hashtag", "Nothing — it's perfect"],
            answer: 0,
            why: "Every public post ends with a clear call to action — sign up, learn more, or chat with us.",
          },
          {
            question: "What must NEVER go in a public Grina post?",
            options: [
              "A family story (with permission)",
              "Fundraising or raise talk",
              "A sign-up link",
              "Simple, warm words",
            ],
            answer: 1,
            why: "Fundraising stays out of public posts, always.",
          },
          {
            question: "Match the platform: which one is Grina's energy monitoring platform?",
            options: ["GrinaPay", "Ulo", "Grina AI", "GrinaHomes"],
            answer: 2,
            why: "Grina AI is energy monitoring. GrinaPay is finance, Ulo is our team home, GrinaHomes is in research & development.",
          },
          {
            question: "What's the best first line for a Grina post?",
            options: [
              "Our internal metrics this quarter show strong synergy across verticals…",
              "When your mother's meter runs out at night, someone should have seen it coming.",
              "We leverage cutting-edge infrastructure solutions for stakeholders.",
              "Dear Sir/Madam, we are pleased to announce the following…",
            ],
            answer: 1,
            why: "Human moment first — a real person, a real moment. Then what Grina does about it.",
          },
        ],
      },
    ],
    upcomingLessons: [],
  },
];

/** Locale-aware catalogue display helpers — lesson BODY content is never localized. */
export function courseTitle(course: Course, locale: Locale): string {
  return locale === "fr" ? course.titleFr : course.title;
}

export function courseTagline(course: Course, locale: Locale): string {
  return locale === "fr" ? course.taglineFr : course.tagline;
}

export function courseDescription(course: Course, locale: Locale): string {
  return locale === "fr" ? course.descriptionFr : course.description;
}

export function courseCategory(course: Course, locale: Locale): string {
  return locale === "fr" ? course.categoryFr : course.category;
}

export function courseLevel(course: Course, locale: Locale): string | undefined {
  return locale === "fr" ? (course.levelFr ?? course.level) : course.level;
}

export function lessonTitle(lesson: Lesson, locale: Locale): string {
  return locale === "fr" ? lesson.titleFr : lesson.title;
}

export function upcomingTitle(upcoming: UpcomingLesson, locale: Locale): string {
  return locale === "fr" ? upcoming.titleFr : upcoming.title;
}

export function getCourse(courseSlug: string): Course | undefined {
  return courses.find((course) => course.slug === courseSlug);
}

export function getLesson(course: Course, lessonSlug: string): Lesson | undefined {
  return course.lessons.find((lesson) => lesson.slug === lessonSlug);
}

/** Key used in the completed-lessons set: "courseSlug/lessonSlug". */
export function lessonKey(courseSlug: string, lessonSlug: string): string {
  return `${courseSlug}/${lessonSlug}`;
}

export function countCompleted(course: Course, completed: ReadonlySet<string>): number {
  return course.lessons.filter((lesson) => completed.has(lessonKey(course.slug, lesson.slug))).length;
}
