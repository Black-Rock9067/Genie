import { LegalPage } from "@/components/legal-page";
import { SITE_NAME, PAYMENTS_ENABLED, PRO_PRICE_INR, PRO_PRICE_USD, STRIPE_ENABLED } from "@/lib/site";
import { CREDIT_MINUTES, FREE_CREDITS, FREE_MAX_MINUTES, MAX_VIDEO_MINUTES, PRO_MONTHLY_CREDITS } from "@/lib/limits";

export const metadata = { title: "Terms of Service", description: "The rules for using Genie, including plans, billing and acceptable use." };

export default function Page() {
  return (
    <LegalPage title="Terms of Service">
      <p>By creating an account or using {SITE_NAME} you agree to these terms and to our <a href="/privacy">Privacy Policy</a> and <a href="/cookies">Cookie Policy</a>. If you do not agree, please do not use the service.</p>

      <h2>The service</h2>
      <p>{SITE_NAME} generates summaries, notes, social posts, images and chat answers from the transcripts of public YouTube videos using AI. AI output can be inaccurate or incomplete; check it before relying on or publishing it. {SITE_NAME} is not affiliated with, endorsed by or sponsored by YouTube or Google.</p>

      <h2>Your account</h2>
      <p>You must be old enough to form a binding contract where you live (and at least 13). Give us accurate sign-in details, keep your account secure, and tell us if you suspect misuse. One person, one account; do not create extra accounts to get more free credits.</p>

      <h2>{PAYMENTS_ENABLED ? "Plans, prices and billing" : "Free use"}</h2>
      <ul>
        <li><strong>Free:</strong> {FREE_CREDITS} videos, once per user, each up to {FREE_MAX_MINUTES} minutes long. No card is needed and nothing is charged.</li>
        {PAYMENTS_ENABLED ? (
          <>
            <li><strong>Pro:</strong> {STRIPE_ENABLED ? `₹${PRO_PRICE_INR} per month in India (billed by Razorpay) or US$${PRO_PRICE_USD} per month elsewhere (billed by Stripe)` : `₹${PRO_PRICE_INR} per month (billed by Razorpay)`}. It includes {PRO_MONTHLY_CREDITS} credits per billing month. One credit covers a video of up to {CREDIT_MINUTES} minutes, and videos can be up to {MAX_VIDEO_MINUTES} minutes. Unused credits expire at the end of each billing month and do not carry over.</li>
            <li><strong>Automatic renewal:</strong> Pro renews every month at the same price until you cancel. You are charged when you subscribe and then once each month on the same date.</li>
            <li><strong>No hidden fees:</strong> the price shown when you subscribe is the price you pay. We add no setup, service or cancellation fees. Your bank or card issuer may apply its own foreign-currency or card charges, which we do not control and do not receive. If a tax such as GST or VAT applies in your country, the payment page shows the final amount before you confirm.</li>
            <li><strong>Price changes:</strong> if we ever change the price, we will email you at least 30 days before it applies to your next renewal, and you can cancel before then. We will never raise your price without telling you first.</li>
            <li><strong>Cancelling:</strong> cancel any time with one click from the Pricing page, or by email. You keep Pro until the end of the period you paid for. See the <a href="/refund">Cancellation &amp; Refund Policy</a>.</li>
          </>
        ) : (
          <li>{SITE_NAME} is currently free and takes no payments. If we add paid plans, we will update these terms and tell you before charging anyone, and you will never be charged without an explicit action from you.</li>
        )}
      </ul>

      <h2>Your content and the output</h2>
      <p>You keep your rights in what you submit and in the output generated for you, and you may use that output for personal or commercial purposes subject to these terms. Output may resemble output created for other users, and it is based on third-party videos, so you are responsible for how you use it and for respecting the rights of the original video creators.</p>

      <h2>Acceptable use</h2>
      <p>Do not abuse, scrape or overload the service; try to bypass limits or security; submit content you have no right to use; or use the service to break the law, infringe others&apos; rights, or create harmful, deceptive or abusive material. We may suspend or end accounts that do, and we will tell you why unless the law prevents us.</p>

      <h2>Availability and liability</h2>
      <p>We work to keep {SITE_NAME} running but it is provided &ldquo;as is&rdquo;, and we rely on third-party services (such as AI, transcript and hosting providers) so we cannot promise uninterrupted or error-free service. We may change or retire features; if we remove something you have paid for, we will refund the unused part of your current period. Nothing in these terms limits liability that cannot be limited by law or your statutory consumer rights. Otherwise, to the extent the law permits, our total liability is limited to the amount you paid us in the previous 3 months.</p>

      <h2>Ending your account</h2>
      <p>You can stop using {SITE_NAME} and ask us to delete your account at any time (see the Privacy Policy). Terms that by their nature should survive, such as liability limits, continue to apply.</p>

      <h2>Changes and governing law</h2>
      <p>We may update these terms. For material changes we will notify signed-in users in advance; continuing to use the service after the change means you accept it. These terms are governed by the laws of India, and the courts of India have jurisdiction, without removing any mandatory consumer protection that applies where you live.</p>
    </LegalPage>
  );
}
