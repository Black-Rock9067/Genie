import { LegalPage } from "@/components/legal-page";
import { CookieSettingsButton } from "@/components/cookie-settings-button";
import { SITE_NAME, PAYMENTS_ENABLED, STRIPE_ENABLED } from "@/lib/site";

export const metadata = { title: "Cookie Policy", description: "The cookies and browser storage Genie uses, and how to control them." };

export default function Page() {
  return (
    <LegalPage title="Cookie Policy">
      <p>This page lists every cookie and piece of browser storage {SITE_NAME} uses. We set <strong>no analytics, advertising or tracking cookies</strong>, and we load no analytics or advertising scripts.</p>
      <p>
        <CookieSettingsButton className="inline-flex h-10 items-center rounded-lg border border-input bg-card px-4 text-sm font-medium shadow-xs hover:bg-muted no-underline" />
      </p>

      <h2>What we use</h2>
      <table>
        <thead><tr><th>Name</th><th>Type</th><th>Purpose</th><th>Lasts</th></tr></thead>
        <tbody>
          <tr><td><code>sb-…-auth-token</code> (cookie, first-party, set by Supabase)</td><td>Essential</td><td>Keeps you signed in. Without it you would have to sign in on every page.</td><td>Until you sign out or the session expires</td></tr>
          <tr><td><code>genie.consent</code> (browser storage)</td><td>Essential</td><td>Remembers your answer on this page so we do not ask again. Contains your choices and the date.</td><td>Until you clear your browser data</td></tr>
          <tr><td><code>genie.sidebar</code> (browser storage)</td><td>Preferences — needs consent</td><td>Remembers whether you collapsed the sidebar.</td><td>Until you clear your browser data</td></tr>
          <tr><td>YouTube player (<code>youtube-nocookie.com</code>)</td><td>Third-party media — needs consent</td><td>Plays the video inside Genie. YouTube receives your IP address and may set its own cookies. If you say no, use the &ldquo;Watch on YouTube&rdquo; link.</td><td>Set by YouTube; see Google&apos;s policy</td></tr>
          {PAYMENTS_ENABLED && <tr><td>{STRIPE_ENABLED ? "Razorpay / Stripe checkout" : "Razorpay checkout"}</td><td>Essential for payment</td><td>When you press the upgrade button, the payment provider loads its payment page, which may set cookies for fraud prevention. Nothing loads until you press the button.</td><td>Set by the provider</td></tr>}
        </tbody>
      </table>

      <h2>Other third-party requests that are not cookies</h2>
      <ul>
        <li>Video thumbnails load from YouTube&apos;s image server (<code>i.ytimg.com</code>), which sees your IP address. These images set no cookies.</li>
        <li>If you choose &ldquo;Continue with Google&rdquo;, you are taken to Google&apos;s sign-in page, governed by Google&apos;s own policies.</li>
        <li>Fonts are served from our own domain, not from Google Fonts.</li>
      </ul>

      <h2>Your choices</h2>
      <ul>
        <li>On your first visit you can <em>Accept all</em>, <em>Reject optional</em>, or <em>Choose</em> each category. Rejecting is as easy as accepting, and the site works fully either way.</li>
        <li>Change or withdraw your choice at any time with the &ldquo;Cookie settings&rdquo; link in the footer or the button above. Turning off Preferences deletes the stored preference immediately.</li>
        <li>You can also block or delete cookies in your browser settings. Blocking the essential cookie means you will not be able to stay signed in.</li>
      </ul>
      <p>For how we handle personal data more broadly, see the <a href="/privacy">Privacy Policy</a>.</p>
    </LegalPage>
  );
}
