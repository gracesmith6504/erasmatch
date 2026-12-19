// Words for the public /groups page (signed-out visitors), shared by the React
// page and scripts/prerender.mjs so the static HTML and the live page match.

import { SITE_URL } from "@/lib/citySeo";

export const GROUPS_PATH = "/groups";
export const GROUPS_UPDATED = "2026-12-19";

export const GROUPS = {
  title: "Erasmus Group Chats for Every City and Uni | ErasMatch",
  description:
    "Join the Erasmus group chat for your city and your host university before you arrive. Ask questions, plan welcome week and message anyone one-to-one. Free.",
  eyebrow: "Group chats",
  h1: "Erasmus group chats for your city and your uni",
  sub: "Every city and host university on ErasMatch has its own group chat. Join yours, ask questions and get to know people before you land.",
  cta: "Join your group chats",
  free: "Free. Takes about a minute.",
  chatsTitle: "Two chats, set up for you",
  chats: [
    {
      name: "Your city chat",
      body: "Everyone on ErasMatch going to your city, from every uni. Good for flat tips, welcome week plans and finding people to explore with.",
    },
    {
      name: "Your uni chat",
      body: "Everyone going to your host university. Good for courses, campus questions and meeting people in your classes.",
    },
  ],
  howTitle: "How it works",
  how: [
    ["Sign up", "Add your host city, your uni and your dates."],
    ["You're in", "You can open your city chat and your uni chat straight away."],
    ["Say hi", "Post in the group, or message anyone one-to-one from their profile."],
  ] as [string, string][],
  whyTitle: "Why not just a WhatsApp group?",
  why: [
    "Big semester WhatsApp groups are useful for events, but it's hard to tell who anyone is. On ErasMatch everyone has a profile with their uni, home uni and arrival dates.",
    "You can see who's arriving the same week as you, or who's also looking for a flat, and message them directly.",
    "Your phone number stays private. People only see your profile.",
  ],
  citiesTitle: "Find your city",
  citiesSub: "Each city page shows what Erasmus there is like and who you could meet.",
  faqTitle: "Questions about the group chats",
  faqs: [
    {
      question: "Is there an Erasmus group chat for my city?",
      answer:
        "Yes. Every city on ErasMatch has a group chat for the students going there, and every host university has one too. Sign up, add your city and uni, and you can open both straight away.",
    },
    {
      question: "Are the group chats free?",
      answer: "Yes. ErasMatch is free, including the group chats and one-to-one messages.",
    },
    {
      question: "Who can see what I post?",
      answer:
        "Messages in a city chat are visible to everyone in that city's chat, and messages in a uni chat to everyone in that uni's chat. One-to-one messages are only visible to you and the other person.",
    },
    {
      question: "Do I need my phone number?",
      answer: "No. You sign up with an email address or Google, and other students never see your email or phone number.",
    },
    {
      question: "Can I message someone privately?",
      answer: "Yes. Open anyone's profile and send them a message. Only the two of you can see it.",
    },
  ],
  finalTitle: "Your group chats are waiting",
  finalSub: "Free, made by an Erasmus student, and you can delete your account any time.",
};

export function groupsJsonLd(): Record<string, unknown>[] {
  const url = `${SITE_URL}${GROUPS_PATH}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: GROUPS.h1,
      description: GROUPS.description,
      url,
      inLanguage: "en",
      dateModified: GROUPS_UPDATED,
      isPartOf: { "@id": `${SITE_URL}/#website` },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      inLanguage: "en",
      mainEntity: GROUPS.faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "ErasMatch", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Group chats", item: url },
      ],
    },
  ];
}
