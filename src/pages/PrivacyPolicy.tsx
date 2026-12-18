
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
        description="How ErasMatch collects, uses, and protects your data. GDPR-compliant, EU-hosted analytics, and full data export & deletion controls."
        path="/privacy-policy"
      />
      <div className="mx-auto max-w-3xl rounded-[28px] bg-card p-6 ring-1 ring-border/70 md:p-10">

        <h1 className="mb-8 font-display text-[2.2rem] font-extrabold leading-tight tracking-[-0.03em] text-foreground md:text-5xl">Privacy Policy</h1>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Summary</h2>
          <p className="text-base text-foreground/80 mb-4">
            We collect basic info (like your name, email, and university) to help you connect with other Erasmus students. We never sell your data, and we follow GDPR. You're always in control of your info and can export or delete it anytime.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Introduction</h2>
          <p className="text-base text-foreground/80 mb-4">
            This Privacy Policy explains how ErasMatch ("we", "us", or "our") collects, uses, and shares your information when you use our website and services. By using ErasMatch, you agree to the collection and use of information in accordance with this policy.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Who We Are</h2>
          <p className="text-base text-foreground/80 mb-4">
            ErasMatch is a platform designed to connect Erasmus students worldwide for better exchange experiences. Our mission is to facilitate connections between students participating in exchange programs to enhance their educational journey.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">What We Collect</h2>
          <ul className="list-disc pl-5 text-base text-foreground/80 space-y-2">
            <li>Name and email address</li>
            <li>University and course details</li>
            <li>Profile information (bio, interests, destination preferences)</li>
            <li>
              If you use flatmate search: your move-in and leaving dates, rent budget, living habits, an optional note,
              and, only if you choose to give them, your gender and whether you'd like to live with women, men or anyone
            </li>
            <li>Message content (stored securely and associated with your profile)</li>
            <li>Activity data (e.g. last active time)</li>
            <li>Consent records (when and how you agreed to this policy)</li>
            <li>Anonymized usage analytics (see Cookies & Analytics section below)</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">How We Use Your Data</h2>
          <ul className="list-disc pl-5 text-base text-foreground/80 space-y-2">
            <li>Provide, operate, and maintain our services</li>
            <li>Connect you with other Erasmus students</li>
            <li>
              Show your flatmate search to other students heading to the same city and suggest good matches. Your
              gender and who you'd like to live with are never shown to anyone: they're only used to decide who sees
              your search
            </li>
            <li>Improve and personalize your experience</li>
            <li>Communicate with you about updates and service-related matters</li>
            <li>Ensure the reliability and safety of the platform</li>
            <li>Moderate content and respond to reports of abuse or policy violations</li>
            <li>Prevent misuse, fraud, or security breaches</li>
            <li>Comply with legal obligations</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Legal Basis for Processing</h2>
          <p className="text-base text-foreground/80 mb-4">
            We process your personal data based on your consent (e.g. when you create an account or complete your profile) and legitimate interests (e.g. improving the platform or preventing abuse). You may withdraw your consent at any time by deleting your account.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Who We Share It With</h2>
          <ul className="list-disc pl-5 text-base text-foreground/80 space-y-2">
            <li>Supabase (for authentication, profile, and message storage) - GDPR compliant</li>
            <li>Resend (for sending email notifications) - GDPR compliant</li>
            <li>Vercel (for hosting and infrastructure) - GDPR compliant</li>
            <li>PostHog (for product analytics, consent-gated) - EU-hosted, GDPR compliant</li>
            <li>Impact.com (for affiliate link attribution) - GDPR compliant with Standard Contractual Clauses</li>
            <li>Legal authorities when required by law</li>
          </ul>
          <p className="text-base text-foreground/80 mt-2">
            If ErasMatch is sold or merged with another company, your data may be transferred to the new owner so the
            service can continue. They will have to keep to this policy, and we'll tell you before it happens so you
            can delete your account if you prefer.
          </p>
          <p className="text-base text-foreground/80 mt-2">
            Our providers act as data processors and are bound by Data Processing Agreements that ensure GDPR compliance. All data is processed within the EU/EEA or with adequate safeguards in place.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">International Data Transfers</h2>
          <p className="text-base text-foreground/80 mb-4">
            Some of our service providers may process data outside the European Economic Area (EEA). When this occurs, we ensure adequate safeguards are in place, such as Standard Contractual Clauses approved by the European Commission or adequacy decisions.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Cookies & Analytics</h2>
          <p className="text-base text-foreground/80 mb-4">
            ErasMatch uses PostHog for product analytics to understand how students use the platform and improve the experience. All analytics data is processed and stored on EU servers (eu.posthog.com) in compliance with GDPR.
          </p>
          <p className="text-base text-foreground/80 mb-4">
            Analytics cookies are only set after you give consent via the cookie banner shown on your first visit. If you decline, no analytics cookies are placed and PostHog is not loaded. You can change your preference at any time by clearing your browser's local storage for this site or contacting us.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Third-Party Links & Affiliate Partners</h2>
          <p className="text-base text-foreground/80 mb-4">
            ErasMatch may display links to third-party services that we believe are useful for Erasmus students, such as eSIM providers, travel insurance, or banking tools. Some of these links are affiliate links, which means ErasMatch may earn a commission if you make a purchase through them, at no extra cost to you.
          </p>
          <p className="text-base text-foreground/80 mb-4">
            When you click an affiliate or partner link, we record the click (partner name, placement location, and your destination city if applicable) via our analytics platform to measure engagement. The destination URL may include tracking parameters (such as UTM tags) so the partner can attribute the visit to ErasMatch.
          </p>
          <p className="text-base text-foreground/80 mb-4">
            Third-party services have their own privacy policies and terms of service. We encourage you to review them before making a purchase. ErasMatch is not responsible for the privacy practices or content of third-party sites.
          </p>
          <ul className="list-disc pl-5 text-base text-foreground/80 space-y-2">
            <li>Affiliate tracking is managed through Impact.com: <a href="https://impact.com/privacy-policy/" className="font-semibold text-[#2F5AE3] underline underline-offset-2 dark:text-[#8AA6FF]" target="_blank" rel="noopener noreferrer">Impact.com Privacy Policy</a></li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Your Rights (GDPR)</h2>
          <ul className="list-disc pl-5 text-base text-foreground/80 space-y-2">
            <li><strong>Access:</strong> Request a copy of your personal data (use "Download My Data" in your profile)</li>
            <li><strong>Rectification:</strong> Correct inaccurate or incomplete data</li>
            <li><strong>Erasure:</strong> Request deletion of your data ("right to be forgotten")</li>
            <li><strong>Restriction:</strong> Limit how we process your data</li>
            <li><strong>Portability:</strong> Receive your data in a portable format</li>
            <li><strong>Objection:</strong> Object to processing based on legitimate interests</li>
            <li><strong>Withdraw consent:</strong> Withdraw your consent at any time</li>
          </ul>
          <p className="text-base text-foreground/80 mt-2">
            To exercise any of these rights, use the tools in your profile or email us at <a href="mailto:erasmatchbusiness@gmail.com" className="font-semibold text-[#2F5AE3] underline underline-offset-2 dark:text-[#8AA6FF]">erasmatchbusiness@gmail.com</a>. We will respond within 30 days.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Data Retention</h2>
          <p className="text-base text-foreground/80 mb-4">
            We retain your data only as long as needed to provide the service and fulfill the purposes outlined in this policy. When you delete your account, your data is immediately marked for deletion and removed from our systems. A flatmate search is deleted automatically 30 days after the leaving date you gave (or about six months after your move-in date if you didn't give one), and you can delete it yourself at any time. Some data may be retained for legal compliance (e.g. financial records) for the minimum period required by law.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Messages & Content</h2>
          <ul className="list-disc pl-5 text-base text-foreground/80 space-y-2">
            <li><strong>Direct messages</strong> are private and only visible to the sender and receiver.</li>
            <li><strong>Group and city chats</strong> are visible to all registered users in that group or city.</li>
            <li>Platform administrators may access message content and user-generated content for the purposes of safety, moderation, and responding to reports of abuse or policy violations.</li>
            <li>Content is only reviewed when there is a legitimate reason, such as a user report, safety concern, or investigation of a policy violation.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Data Security</h2>
          <p className="text-base text-foreground/80 mb-4">
            We implement appropriate technical and organizational measures to protect your personal data against unauthorized access, alteration, disclosure, or destruction. This includes encryption in transit and at rest, database-level access controls that restrict data visibility to authorized users, and regular security assessments.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Changes to This Policy</h2>
          <p className="text-base text-foreground/80 mb-4">
            We may update this Privacy Policy from time to time. Updates will be posted on this page, and we may notify you via email if the changes are significant. We encourage you to review the policy periodically.
          </p>
        </section>

        <section className="mb-4">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] text-foreground md:text-2xl mb-3">Contact & Data Protection Officer</h2>
          <p className="text-base text-foreground/80">
            If you have any questions about this Privacy Policy or wish to exercise your rights, please contact us at:
            <a href="mailto:erasmatchbusiness@gmail.com" className="font-semibold text-[#2F5AE3] underline underline-offset-2 dark:text-[#8AA6FF] ml-1">erasmatchbusiness@gmail.com</a>
          </p>
          <p className="text-base text-foreground/80 mt-2">
            You also have the right to lodge a complaint with your local data protection authority if you believe we have not handled your personal data properly.
          </p>
        </section>

        <div className="text-center mt-10 text-sm text-muted-foreground">
          <p>Last updated: December 18, 2026</p>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
