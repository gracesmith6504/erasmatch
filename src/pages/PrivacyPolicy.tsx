
import { useEffect } from "react";
import { SEO } from "@/components/SEO";

const PrivacyPolicy = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="bg-background px-4 py-10 md:px-8 md:py-14">
      <SEO
        title="Privacy Policy | ErasMatch"
        description="How ErasMatch collects, uses and protects your data, who can see it, and how to download or delete it."
        path="/privacy-policy"
      />
      <div className="mx-auto max-w-3xl rounded-[28px] bg-card p-6 ring-1 ring-border/70 md:p-10">

        <h1 className="mb-8 font-display text-[2.2rem] font-extrabold leading-tight tracking-[-0.03em] text-foreground md:text-5xl">Privacy Policy</h1>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Summary</h2>
          <p className="text-base text-foreground/80 mb-4">ErasMatch helps Erasmus and exchange students find each other before they arrive. We use your profile to show you to other students and to suggest people to meet. We don't sell your data and we don't show ads based on it. Analytics only run if you say yes. You can download or delete your data at any time from your profile.</p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Who runs ErasMatch</h2>
          <p className="text-base text-foreground/80 mb-4">ErasMatch is run by Grace Smith, a student based in Ireland, who is the data controller for your personal data. You can contact us about anything in this policy at <a href="mailto:erasmatchbusiness@gmail.com" className="font-semibold text-[#2F5AE3] underline underline-offset-2 dark:text-[#8AA6FF]">erasmatchbusiness@gmail.com</a>.</p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">What we collect</h2>
          <ul className="list-disc pl-5 text-base text-foreground/80 space-y-2 mb-4">
            <li><strong>Account:</strong> your email address and a password (or your Google account if you sign in with Google), and when you agreed to this policy.</li>
            <li><strong>Profile:</strong> your name, photo, home university, host university and city, course, semester, arrival and leaving dates, a short bio, interests and what you're looking for. You choose what to add.</li>
            <li><strong>Flatmate search (if you use it):</strong> your move-in and leaving dates, rent budget, living habits, an optional note, and, only if you choose to give them, your gender and whether you'd like to live with women, men or anyone.</li>
            <li><strong>Messages:</strong> direct messages, group and city chat messages, and reactions.</li>
            <li><strong>Activity:</strong> when you were last active, who viewed your profile (shown to you), notifications, people you've blocked, and which emails we've sent you.</li>
            <li><strong>Reports:</strong> if you report someone, we keep your report, the reason, any details you add, their name and email, and up to their last 10 messages to you as evidence.</li>
            <li><strong>Partner link clicks:</strong> when you click a partner link (for example an eSIM provider), we record the partner, where the link was on the page and the city it was about.</li>
            <li><strong>Analytics (only if you accept):</strong> pages you visit, buttons you use, errors, and masked session recordings (see Cookies and analytics below).</li>
            <li><strong>Technical data:</strong> our hosting provider logs IP addresses and browser details to keep the site secure and working, and counts page visits without cookies (Vercel Web Analytics), which doesn't identify you by name.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Why we use it, and our legal basis</h2>
          <ul className="list-disc pl-5 text-base text-foreground/80 space-y-2 mb-4">
            <li><strong>To run ErasMatch for you (contract):</strong> your account, your profile, showing you to other students and them to you, messages, the flatmate search, and emails about your account and new messages.</li>
            <li><strong>With your consent:</strong> analytics cookies and session recordings, and your gender and who you'd like to live with in the flatmate search (which are never shown to anyone; they only decide who sees your search). You can withdraw consent at any time.</li>
            <li><strong>Our legitimate interests:</strong> keeping ErasMatch safe (moderation, blocking and reports, preventing misuse), securing the service, a reminder if you have unread messages, a tips email about a week before your arrival date, measuring partner link clicks, and showing photos (without names) of members on public pages so visitors can see real students use ErasMatch. You can object to any of these (see Your rights).</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Who can see your information</h2>
          <ul className="list-disc pl-5 text-base text-foreground/80 space-y-2 mb-4">
            <li><strong>Signed-in students</strong> can see your profile (not your email address) and message you. Direct messages are only visible to you and the other person. Group and city chats are visible to all members of that group or city.</li>
            <li><strong>Anyone on the internet</strong> can see: profile photos without names on our homepage and city pages, and the first name and photo of the person who shared an invite link with them. Full profiles are never public.</li>
            <li><strong>Administrators</strong> may look at messages and profiles only when there is a reason, such as a report, a safety concern or a suspected breach of our Terms.</li>
            <li>If you don't want your photo to appear on our public pages, email us and we'll remove it.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Service providers we use</h2>
          <p className="text-base text-foreground/80 mb-4">These companies process data for us under data processing agreements and only on our instructions:</p>
          <ul className="list-disc pl-5 text-base text-foreground/80 space-y-2 mb-4">
            <li><strong>Supabase</strong>: database, sign-in and photo storage.</li>
            <li><strong>Vercel</strong>: website hosting and cookieless page statistics.</li>
            <li><strong>Resend</strong>: sending emails.</li>
            <li><strong>PostHog</strong> (EU servers): analytics, only if you accept.</li>
            <li><strong>Google</strong>: only if you choose to sign in with Google.</li>
          </ul>
          <p className="text-base text-foreground/80 mb-4">Partner sites such as our eSIM partner Airalo (through Impact.com) only receive information if you click a partner link and visit them, under their own privacy policies (see <a href="https://impact.com/privacy-policy/" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#2F5AE3] underline underline-offset-2 dark:text-[#8AA6FF]">Impact.com's privacy policy</a>). We earn a small commission on some of these links, at no extra cost to you.</p>
          <p className="text-base text-foreground/80 mb-4">We may also share information if the law requires it. If ErasMatch is sold or merged with another company, your data may be transferred to the new owner so the service can continue. They will have to keep to this policy, and we'll tell you before it happens so you can delete your account if you prefer.</p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Transfers outside the EU</h2>
          <p className="text-base text-foreground/80 mb-4">Some of our providers are based in the United States or may process data there. Where that happens, transfers are protected by the EU-US Data Privacy Framework or the European Commission's Standard Contractual Clauses.</p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Cookies and analytics</h2>
          <p className="text-base text-foreground/80 mb-4">We only use analytics if you click Accept in the cookie banner. If you click Reject, PostHog isn't loaded, and if you change your mind later, analytics stop and what PostHog stored in your browser is removed. You can change your choice at any time with Cookie settings at the bottom of the page or in your profile under Privacy and data.</p>
          <p className="text-base text-foreground/80 mb-4">With your consent, PostHog records pages you visit, buttons you use and errors, linked to your account ID and your city, universities and semester (not your name or email). The text on the page and page titles are not recorded. It can also make session recordings to help us fix problems. In these recordings all text and everything you type is hidden and photos are blocked, so your messages and profiles can't be read.</p>
          <p className="text-base text-foreground/80 mb-4">We also use your browser's local storage for things the site needs, such as keeping you signed in and remembering banners you've closed.</p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Emails</h2>
          <p className="text-base text-foreground/80 mb-4">We send: a welcome email when you join, an email when someone messages you (at most three a day), a reminder if you have unread messages, and a tips email about a week before your arrival date that shows who else is arriving in your city around the same time. That email includes the first names of up to three other students arriving then, and your first name may appear in theirs. Now and then we may also email you to ask how ErasMatch worked for you; we only ever publish what you say with your permission. We don't send partner offers by email. You can turn off emails at any time in your profile under Privacy and data, or by emailing us.</p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">How long we keep it</h2>
          <ul className="list-disc pl-5 text-base text-foreground/80 space-y-2 mb-4">
            <li>Your account, profile and messages: until you delete your account.</li>
            <li>When you delete your account we delete your profile, photo, messages, chat messages, reactions, profile views, notifications, blocks and email logs straight away. Records of partner link clicks are kept without anything linking them to you.</li>
            <li>A flatmate search is deleted automatically 30 days after the leaving date you gave (or about six months after your move-in date if you didn't give one), and you can delete it yourself at any time.</li>
            <li>Analytics data in PostHog is linked to your account ID. To have it deleted, email us.</li>
            <li>Reports you make or that are made about you are kept while they're open and deleted 12 months after they were made once they've been dealt with, so we can deal with repeat abuse.</li>
            <li>Backups and our providers' logs are deleted on their normal schedules.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Your rights</h2>
          <ul className="list-disc pl-5 text-base text-foreground/80 space-y-2 mb-4">
            <li><strong>Access and portability:</strong> download your profile, messages and flatmate search with Download my data in your profile, and email us for anything else we hold.</li>
            <li><strong>Correction:</strong> edit your profile at any time.</li>
            <li><strong>Erasure:</strong> delete your account in your profile under Privacy and data.</li>
            <li><strong>Withdraw consent:</strong> Cookie settings (bottom of the page, or in your profile), or remove optional flatmate details.</li>
            <li><strong>Object or restrict:</strong> email us, for example to keep your photo off public pages or to stop tips emails.</li>
          </ul>
          <p className="text-base text-foreground/80 mb-4">Email <a href="mailto:erasmatchbusiness@gmail.com" className="font-semibold text-[#2F5AE3] underline underline-offset-2 dark:text-[#8AA6FF]">erasmatchbusiness@gmail.com</a> for anything else. We'll reply within one month. If you're unhappy with how we handle your data you can complain to the Irish Data Protection Commission (<a href="https://www.dataprotection.ie" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#2F5AE3] underline underline-offset-2 dark:text-[#8AA6FF]">dataprotection.ie</a>) or the data protection authority where you live.</p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Age</h2>
          <p className="text-base text-foreground/80 mb-4">ErasMatch is for people aged 16 and over. If we learn that someone under 16 has an account, we'll delete it.</p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Security</h2>
          <p className="text-base text-foreground/80 mb-4">Data is encrypted in transit and at rest, and database rules limit who can see what. No system is perfectly secure. If a breach affects your data and puts you at risk, we'll tell you and the Data Protection Commission as the law requires.</p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Changes to this policy</h2>
          <p className="text-base text-foreground/80 mb-4">We'll post any changes here and update the date below. If a change is significant we'll tell you by email or on the site before it takes effect.</p>
        </section>

        <div className="text-center mt-10 text-sm text-muted-foreground">
          <p>Last updated: December 19, 2026</p>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
