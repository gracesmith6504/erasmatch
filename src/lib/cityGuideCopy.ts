import type { CityLang } from "@/lib/cityCopy";

/** Headings for the city guide, shared by the page and scripts/prerender.mjs. */
export const GUIDE_UI = {
  en: {
    title: (city: string) => `Moving to ${city}: the practical bits`,
    unis: "The main universities",
    areas: "Where exchange students live",
    housing: "Finding a room",
    transport: "Getting around",
    paperwork: "Your first weeks: paperwork",
    budget: "Monthly budget",
    sources: "Sources",
    checked: (d: string) => `Facts checked ${d}. Prices and rules change, so confirm with your host university.`,
    more: "website",
    newTab: "(opens in a new tab)",
  },
  es: {
    title: (city: string) => `Mudarte a ${city}: lo práctico`,
    unis: "Las universidades principales",
    areas: "Dónde viven los estudiantes de intercambio",
    housing: "Encontrar habitación",
    transport: "Moverte por la ciudad",
    paperwork: "Tus primeras semanas: papeleo",
    budget: "Presupuesto al mes",
    sources: "Fuentes",
    checked: (d: string) => `Datos revisados en ${d}. Los precios y las normas cambian, así que confírmalo con tu universidad de destino.`,
    more: "web",
    newTab: "(se abre en una pestaña nueva)",
  },
};

/** "2026-12" → "December 2026" / "diciembre de 2026". */
export function checkedLabel(checked: string, lang: CityLang): string {
  const [y, m] = checked.split("-").map(Number);
  const month = new Date(Date.UTC(y, (m || 1) - 1, 1)).toLocaleString(lang === "es" ? "es-ES" : "en-GB", { month: "long", timeZone: "UTC" });
  return lang === "es" ? `${month} de ${y}` : `${month} ${y}`;
}
