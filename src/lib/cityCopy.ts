import type { CityLandingInfo } from "@/data/cityLandingData";
import type { CityGuide } from "@/data/cityGuides";

/**
 * Words for the /erasmus/:city pages, in English and Spanish. Shared by the
 * React page and scripts/prerender.mjs so the static HTML and the live page
 * say the same thing.
 */

export type CityLang = "en" | "es";

export interface CityFaq {
  question: string;
  answer: string;
}

/** The city's own text in this language (Spanish falls back to English). */
export function local(city: CityLandingInfo, lang: CityLang) {
  const es = lang === "es" ? city.es : undefined;
  return {
    tagline: es?.tagline ?? city.tagline,
    description: es?.description ?? city.description,
    arrivals: es?.arrivals ?? city.arrivals,
    tip: es?.tip ?? city.tip,
    name: (lang === "es" && city.nameEs) || city.name,
    country: (lang === "es" && city.countryEs) || city.country,
  };
}

/** "€650–662" or "about €500" (Spanish: "650–662 €", "unos 500 €"). */
export function roomRange(city: CityLandingInfo, lang: CityLang = "en"): string | null {
  const r = city.room;
  if (!r) return null;
  const n = (x: number) => x.toLocaleString(lang === "es" ? "es-ES" : "en-IE");
  if (r.min === r.max) return lang === "es" ? `unos ${n(r.min)} €` : `about €${n(r.min)}`;
  return lang === "es" ? `${n(r.min)}–${n(r.max)} €` : `€${n(r.min)}–${n(r.max)}`;
}

/** The room price's source, e.g. "idealista and HousingAnywhere, Nov 2026". */
export function roomSource(city: CityLandingInfo, lang: CityLang = "en"): string | null {
  const r = city.room;
  if (!r) return null;
  return lang === "es" ? `${r.sourceEs ?? r.source}, ${r.dateEs ?? r.date}` : `${r.source}, ${r.date}`;
}

/** Every FAQ on a city page: the city guide's questions first, then the common ones, then any extras. */
export function allCityFaqs(city: CityLandingInfo, lang: CityLang, year: number, cityGuide?: CityGuide): CityFaq[] {
  const guide = cityGuide?.faqs.map((f) => ({ question: f.q[lang], answer: f.a[lang] })) ?? [];
  return [...guide, ...cityFaqs(city, lang, year), ...(lang === "es" ? city.es?.faqs ?? [] : city.faqs)];
}

export function cityFaqs(city: CityLandingInfo, lang: CityLang, year: number): CityFaq[] {
  const l = local(city, lang);
  const room = roomRange(city, lang);
  const esn = city.esn?.length ? city.esn.join(", ") : null;
  const faqs: CityFaq[] = [];

  if (lang === "es") {
    faqs.push({
      question: `¿Cómo conozco a otros estudiantes Erasmus que van a ${l.name} antes de llegar?`,
      answer: `En ErasMatch ves quién más va a ${l.name}, a qué universidad y cuándo llega, y puedes escribirles directamente o unirte al chat de grupo de ${l.name}. Es gratis.${esn ? ` Cuando llegues, la sección local de ESN (${esn}) organiza las actividades de bienvenida.` : ""}`,
    });
    faqs.push({
      question: `¿Hay un grupo de WhatsApp de Erasmus ${l.name} ${year}?`,
      answer: `Las secciones de ESN abren grupos cada semestre, pero acaban siendo enormes y cuesta encontrar a quien va a tu universidad o llega en tus mismas fechas. En ErasMatch puedes filtrar por universidad y fecha de llegada y escribir directamente a quien quieras conocer. También hay un chat de grupo de ${l.name}.`,
    });
    if (room) {
      faqs.push({
        question: `¿Cuánto cuesta una habitación en ${l.name}?`,
        answer: city.room!.kind === "budget"
          ? `${roomSource(city, lang)} calcula ${room} al mes para el alojamiento de estudiantes. Nunca pagues una fianza antes de ver el piso (en persona o por videollamada en directo) y firmar un contrato.`
          : `Una habitación en piso compartido cuesta de media ${room} al mes (${roomSource(city, lang)}). Nunca pagues una fianza antes de ver el piso (en persona o por videollamada en directo) y firmar un contrato.`,
      });
    }
    if (l.arrivals) {
      faqs.push({ question: `¿Cuándo llegan los estudiantes Erasmus a ${l.name}?`, answer: l.arrivals });
    }
    faqs.push({
      question: `¿Cómo encuentro compañero de piso en ${l.name}?`,
      answer: `Con la búsqueda de compañeros de piso de ErasMatch indicas tus fechas, tu presupuesto y cómo vives, y ves a otros estudiantes que buscan piso en ${l.name}, ordenados por afinidad. Podéis buscar piso juntos o, si ya tienes una habitación libre, encontrar a alguien para ella.`,
    });
    return faqs;
  }

  faqs.push({
    question: `How do I meet other Erasmus students going to ${l.name} before I arrive?`,
    answer: `On ErasMatch you can see who else is going to ${l.name}, which university they're at and when they arrive, then message them or join the ${l.name} group chat. It's free.${esn ? ` Once you're there, the local ESN section (${esn}) runs the welcome events.` : ""}`,
  });
  faqs.push({
    question: `Is there a WhatsApp group for Erasmus ${l.name} ${year}?`,
    answer: `ESN sections usually open group chats each semester, but they get huge and it's hard to find the people at your university or arriving on your dates. On ErasMatch you can filter students by university and arrival date and message the ones you want to meet directly. There's a ${l.name} group chat too.`,
  });
  if (room) {
    faqs.push({
      question: `How much is a room in ${l.name}?`,
      answer: city.room!.kind === "budget"
        ? `${roomSource(city, lang)} estimates ${room} a month for student housing. Never pay a deposit before you've seen the place, in person or on a live video call, and signed a contract.`
        : `A room in a shared flat averages ${room} a month (${roomSource(city, lang)}). Never pay a deposit before you've seen the place, in person or on a live video call, and signed a contract.`,
    });
  }
  if (l.arrivals) {
    faqs.push({ question: `When do Erasmus students arrive in ${l.name}?`, answer: l.arrivals });
  }
  faqs.push({
    question: `How do I find a flatmate in ${l.name}?`,
    answer: `ErasMatch's flatmate search lets you add your dates, budget and how you live, then shows other students looking in ${l.name}, best fit first. Team up to look for a place together, or find someone for a spare room.`,
  });
  return faqs;
}

/** Fixed UI words. */
export const CITY_UI = {
  en: {
    eyebrow: (name: string, year: number) => `City guide · ${year}`,
    h1a: "Erasmus in",
    sub: (name: string) =>
      `See the Erasmus students heading to ${name}, who's at your uni and on your dates, and say hi before you land.`,
    ctaJoin: "Find your people",
    ctaSee: (name: string) => `See students in ${name}`,
    free: "Free · made by an Erasmus student",
    heading: (_n: number, name: string) => `Students heading to ${name}`,
    seeWho: "See who's going",
    example: "Example",
    sameUni: "Same uni",
    sameWeek: "Same week",
    flatmate: "Wants a flatmate",
    howTitle: "How it works",
    how: [
      ["Add your city, uni and dates", "Takes a minute. You can keep your profile as short as you like."],
      ["See who's going", "Filter by university and dates, and see who's looking for a flatmate."],
      ["Say hi before you land", "Message anyone directly from their profile. There's a city group chat too."],
    ],
    flatTitle: (name: string) => `Looking for a flatmate in ${name}?`,
    flatBody: (name: string) =>
      `Add your dates, budget and how you live, and see other students looking in ${name}, best fit first. Team up and look for a place together.`,
    flatRoom: (range: string, budget: boolean) =>
      budget ? `Student housing costs ${range} a month, by the university's estimate.` : `Rooms in shared flats average ${range} a month.`,
    flatCta: "Find a flatmate",
    flatCardFrom: "From 2 Feb · 5 months",
    flatCardBudget: "Up to €650/month",
    flatReasons: ["Same move-in week", "Similar budget", "Both night owls"],
    flatMessage: "Message",
    factsTitle: (name: string) => `Erasmus in ${name}: the essentials`,
    factRoom: "Average room in a shared flat",
    factBudget: "Student housing (university's estimate)",
    factRoomPer: "per month",
    factArrivals: "When students arrive",
    factEsn: "ESN section",
    factTip: "Good to know",
    source: "Source",
    faqTitle: (name: string) => `Erasmus in ${name}: questions students ask`,
    unisTitle: (name: string) => `Universities in ${name} on ErasMatch`,
    unisSub: "See the students at each one.",
    unisAll: (n: number) => `Show all ${n}`,
    unisFewer: "Show fewer",
    othersTitle: "Other Erasmus cities",
    finalTitle: (name: string) => `Going to ${name}? Meet them before you go.`,
    finalSub: "Free, takes a minute, and you can delete your account any time.",
    langSwitch: "Leer en español",
    breadcrumb: (name: string) => `Erasmus in ${name}`,
  },
  es: {
    eyebrow: (name: string, year: number) => `Guía de ciudad · ${year}`,
    h1a: "Erasmus en",
    sub: (name: string) =>
      `Mira qué estudiantes Erasmus van a ${name}, quién va a tu uni y llega en tus fechas, y escríbeles antes de ir.`,
    ctaJoin: "Encuentra a tu gente",
    ctaSee: (name: string) => `Ver estudiantes en ${name}`,
    free: "Gratis · hecho por una estudiante Erasmus",
    heading: (_n: number, name: string) => `Estudiantes que van a ${name}`,
    seeWho: "Ver quién va",
    example: "Ejemplo",
    sameUni: "Misma uni",
    sameWeek: "Misma semana",
    flatmate: "Busca compi de piso",
    howTitle: "Cómo funciona",
    how: [
      ["Pon tu ciudad, universidad y fechas", "Un minuto. Tu perfil puede ser tan corto como quieras."],
      ["Mira quién va", "Filtra por universidad y fechas, y mira quién busca compañero de piso."],
      ["Saluda antes de llegar", "Escribe a quien quieras desde su perfil. También hay un chat de grupo de la ciudad."],
    ],
    flatTitle: (name: string) => `¿Buscas compañero de piso en ${name}?`,
    flatBody: (name: string) =>
      `Pon tus fechas, tu presupuesto y cómo vives, y verás a otros estudiantes que buscan en ${name}, los más afines primero. Buscad piso juntos.`,
    flatRoom: (range: string, budget: boolean) =>
      budget ? `El alojamiento de estudiantes cuesta ${range} al mes, según la universidad.` : `Una habitación en piso compartido cuesta de media ${range} al mes.`,
    flatCta: "Buscar compañero de piso",
    flatCardFrom: "Desde el 2 feb · 5 meses",
    flatCardBudget: "Hasta 650 €/mes",
    flatReasons: ["Misma semana de entrada", "Presupuesto parecido", "Los dos noctámbulos"],
    flatMessage: "Escribir",
    factsTitle: (name: string) => `Erasmus en ${name}: lo esencial`,
    factRoom: "Habitación media en piso compartido",
    factBudget: "Alojamiento de estudiantes (estimación de la universidad)",
    factRoomPer: "al mes",
    factArrivals: "Cuándo llegan los estudiantes",
    factEsn: "Sección de ESN",
    factTip: "Un consejo",
    source: "Fuente",
    faqTitle: (name: string) => `Erasmus en ${name}: preguntas frecuentes`,
    unisTitle: (name: string) => `Universidades de ${name} en ErasMatch`,
    unisSub: "Mira quién va a cada una.",
    unisAll: (n: number) => `Ver todas (${n})`,
    unisFewer: "Ver menos",
    othersTitle: "Otras ciudades Erasmus",
    finalTitle: (name: string) => `¿Vas a ${name}? Conócelos antes de ir.`,
    finalSub: "Gratis, en un minuto, y puedes borrar tu cuenta cuando quieras.",
    langSwitch: "Read in English",
    breadcrumb: (name: string) => `Erasmus en ${name}`,
  },
} as const;
