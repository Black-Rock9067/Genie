import { LegalPage } from "@/components/legal-page";
import { CookieSettingsButton } from "@/components/cookie-settings-button";
import { SITE_NAME, PAYMENTS_ENABLED, STRIPE_ENABLED } from "@/lib/site";

export const metadata = { title: "Privacy Policy", description: "What Genie collects, why, who it is shared with and how to delete it." };

export default function Page() {
  return (
    <LegalPage title="Privacy Policy">
      <p>{SITE_NAME} turns public YouTube videos into summaries, notes, posts and chat answers. This policy explains, in plain language, what we collect, why, who helps us run the service, and the control you have. The short version: we collect only what the service needs, we run no analytics, advertising or tracking, and we do not sell your data.</p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Account:</strong> your email address and, if you use Google sign-in, your name and Google profile picture as Google shares them. We do not ask for a phone number, address, date of birth or password.</li>
        <li><strong>Your activity in the product:</strong> which YouTube videos you process and when (to apply usage limits and show your library), and your chat messages about a video.</li>
        <li><strong>Generated content:</strong> the transcript of each public video you submit and the summaries, notes, posts and images generated from it.</li>
        {PAYMENTS_ENABLED && (
          <li><strong>Billing:</strong> payments are taken by {STRIPE_ENABLED ? "Razorpay (India) or Stripe (everywhere else)" : "Razorpay"}. We never see or store your card or UPI details. We keep only your plan, the provider&apos;s customer, subscription and payment IDs, and your renewal or end date.</li>
        )}
        <li><strong>Technical data:</strong> like any website, our hosting provider sees your IP address and browser type in short-lived server logs, used for security and reliability. We do not build profiles from them.</li>
      </ul>
      <p>We do <strong>not</strong> collect: location, contacts, advertising identifiers, device fingerprints, or any data from other websites or apps.</p>

      <h2>Why we use it, and our legal basis</h2>
      <ul>
        <li>To provide the service you asked for and apply plan limits{PAYMENTS_ENABLED ? " and process payments" : ""} (performing our contract with you).</li>
        <li>To keep the service secure, prevent abuse and fix problems (our legitimate interest).</li>
        <li>To meet legal duties such as tax and accounting records (legal obligation).</li>
        <li>To use the optional features you switch on in the <CookieSettingsButton className="underline" /> panel (your consent, which you can withdraw at any time).</li>
      </ul>
      <p>We do not sell or rent personal data, we do not use it for advertising, and we do not make decisions about you by automated means that have legal or similarly significant effects.</p>

      <h2>Cookies and similar technologies</h2>
      <p>We use one essential sign-in cookie. Optional preference storage and the embedded YouTube player run only if you allow them. Details are in our <a href="/cookies">Cookie Policy</a>.</p>

      <h2>Who we share data with</h2>
      <p>These service providers process data on our behalf, only to provide their service:</p>
      <table>
        <thead><tr><th>Provider</th><th>Purpose</th><th>Data involved</th></tr></thead>
        <tbody>
          <tr><td>Supabase</td><td>Sign-in, database, file storage</td><td>Email, profile, library, chats, outputs</td></tr>
          <tr><td>Vercel</td><td>Website and API hosting</td><td>IP address, request logs</td></tr>
          <tr><td>Google (Sign-in)</td><td>Optional &ldquo;Continue with Google&rdquo;</td><td>Email, name, profile picture; Google sees that you signed in</td></tr>
          <tr><td>Google (Gemini API)</td><td>AI text and image generation</td><td>Video transcript text and your chat messages</td></tr>
          <tr><td>Supadata</td><td>Fetching video transcripts</td><td>The public YouTube video link you submit</td></tr>
          {PAYMENTS_ENABLED && <tr><td>{STRIPE_ENABLED ? "Razorpay / Stripe" : "Razorpay"}</td><td>Payments and invoices</td><td>Payment details you enter on their page; your email and plan</td></tr>}
          <tr><td>YouTube (Google)</td><td>Video thumbnails; the player if you allow it</td><td>Your IP address and browser details when an image or player loads</td></tr>
        </tbody>
      </table>
      <p>We also disclose data if the law requires it. If the business is ever sold or merged, we will tell you before your data is transferred and before a different privacy policy applies. Some providers operate outside your country (including the United States and India); where they do, we rely on the safeguards they offer, such as standard contractual clauses.</p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Account, library and chats: until you delete your account.</li>
        <li>Transcripts and outputs of public videos may be kept in a shared cache so the same video is not processed twice. They contain no personal data about you and are not linked to your identity once your account is deleted.</li>
        {PAYMENTS_ENABLED && <li>Billing records: as long as tax and accounting law requires.</li>}
        <li>Server logs: kept by our hosting provider for a short period.</li>
      </ul>

      <h2>Your rights and choices</h2>
      <p>You can ask us to access, correct, export or delete your personal data, to restrict or object to its use, and to withdraw consent at any time. Depending on where you live, these rights come from laws such as the EU/UK GDPR, India&apos;s Digital Personal Data Protection Act 2023 and California&apos;s CCPA/CPRA. Email us from your account email and we will reply within 30 days. To delete your account, use the <em>Request account deletion</em> link in Settings or email us; we will confirm once your data has been removed. You may also complain to your local data protection authority.</p>

      <h2>Security</h2>
      <p>Connections are encrypted, each user&apos;s library and chats are protected by row-level access rules so only your account can read them, and payment details are handled only by the payment providers. No system is perfectly secure; if a breach affecting you occurs we will notify you and the authorities as the law requires.</p>

      <h2>Children</h2>
      <p>{SITE_NAME} is not directed at children under 13 (16 where local law sets a higher age). If you believe a child has given us personal data, email us and we will delete it.</p>

      <h2>Changes</h2>
      <p>If we change this policy in a way that matters, we will update the date above and tell signed-in users before it takes effect.</p>
    </LegalPage>
  );
}
