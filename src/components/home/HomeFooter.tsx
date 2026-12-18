import { Link } from "react-router-dom";
import { openCookieSettings } from "@/components/CookieConsent";
import { LogoMark } from "@/components/layout/navbar/AccountMenu";

const TOP_CITIES = [
  { slug: "barcelona", name: "Barcelona", flag: "🇪🇸" },
  { slug: "lisbon", name: "Lisbon", flag: "🇵🇹" },
  { slug: "milan", name: "Milan", flag: "🇮🇹" },
  { slug: "prague", name: "Prague", flag: "🇨🇿" },
  { slug: "budapest", name: "Budapest", flag: "🇭🇺" },
  { slug: "amsterdam", name: "Amsterdam", flag: "🇳🇱" },
  { slug: "madrid", name: "Madrid", flag: "🇪🇸" },
  { slug: "rome", name: "Rome", flag: "🇮🇹" },
  { slug: "paris", name: "Paris", flag: "🇫🇷" },
  { slug: "berlin", name: "Berlin", flag: "🇩🇪" },
];

const LINK = "text-white/75 transition-colors hover:text-white";

/** Site-wide footer (homepage and every page that uses Layout). */
export const HomeFooter = () => {
  return (
    <footer className="relative w-full max-w-full overflow-hidden bg-[#19202C] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -right-24 h-64 w-64 rounded-full bg-[#2F5AE3]" />
      <div className="relative mx-auto max-w-7xl px-5 pb-[calc(7.5rem+env(safe-area-inset-bottom))] pt-12 sm:px-6 md:pb-12 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 font-display text-2xl font-extrabold tracking-[-0.02em] text-white">
              <LogoMark className="h-9 w-9" />
              ErasMatch
            </Link>
            <p className="mt-3 max-w-xs font-display text-[1.7rem] font-extrabold leading-[1.1] tracking-[-0.03em] text-white">
              Meet the people going to your city.
            </p>
            <p className="mt-3 text-sm text-white/70">Free for Erasmus and exchange students.</p>
          </div>
          <nav aria-label="Footer">
            <h2 className="text-sm font-bold text-[#F6C945]">Explore</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/students" className={LINK}>Find students</Link></li>
              <li><Link to="/flatmates" className={LINK}>Find a flatmate</Link></li>
              <li><Link to="/groups" className={LINK}>Group chats</Link></li>
              <li><Link to="/about" className={LINK}>About</Link></li>
              <li><a href="mailto:erasmatchbusiness@gmail.com" className={LINK}>Contact</a></li>
              <li><Link to="/privacy-policy" className={LINK}>Privacy</Link></li>
              <li><Link to="/terms" className={LINK}>Terms</Link></li>
              <li>
                <button type="button" onClick={openCookieSettings} className={LINK}>
                  Cookie settings
                </button>
              </li>
            </ul>
          </nav>
          <div>
            <h2 className="text-sm font-bold text-[#F6C945]">Erasmus cities</h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              {TOP_CITIES.map((city) => (
                <li key={city.slug}>
                  <Link to={`/erasmus/${city.slug}`} className={LINK}>
                    <span aria-hidden="true">{city.flag}</span> {city.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-12 border-t border-white/15 pt-6 text-center">
          <p className="text-xs text-white/60">© {new Date().getFullYear()} ErasMatch. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};
