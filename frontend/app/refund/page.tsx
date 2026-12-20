import { LegalPage } from "@/components/legal-page";
import { SITE_NAME, PAYMENTS_ENABLED, STRIPE_ENABLED, SUPPORT_EMAIL } from "@/lib/site";

export const metadata = { title: "Cancellation & Refund Policy", description: "How to cancel Genie Pro and when you can get a refund." };

export default function Page() {
  return (
    <LegalPage title="Cancellation & Refund Policy">
      {PAYMENTS_ENABLED ? (
        <>
          <h2>Cancellation</h2>
          <ul>
            <li>Cancel any time with the <strong>Cancel subscription</strong> button on the <a href="/pricing">Pricing page</a>. It takes one click and one confirmation, and you do not need to contact us or give a reason. You can also cancel by emailing <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</li>
            <li>No further charges are made after you cancel. Pro access and your remaining credits continue until the end of the period you already paid for. There is no cancellation fee.</li>
            <li>Cancelling does not delete your account or your library. You return to the Free plan, and your saved videos and outputs stay available.</li>
          </ul>

          <h2>Refunds</h2>
          <ul>
            <li><strong>7-day money-back:</strong> if you are unhappy with Pro, email us within 7 days of your first payment and we will refund it in full, no questions asked.</li>
            <li><strong>Mistakes:</strong> if you were charged in error, charged twice, or charged after you had cancelled, we will refund the extra charge in full whenever you tell us.</li>
            <li><strong>Service failures:</strong> if a long outage or a fault on our side stopped you using credits you paid for, tell us and we will refund or extend your period.</li>
            <li><strong>Otherwise:</strong> after the first 7 days, a monthly payment for a period that has started is not refundable. Cancel before the renewal date to avoid the next charge. We send no automatic refunds for unused credits, which expire at the end of each billing month.</li>
          </ul>

          <h2>How refunds are paid</h2>
          <p>Approved refunds go back to the original payment method {STRIPE_ENABLED ? "through the provider that took the payment (Razorpay in India, Stripe elsewhere)" : "through Razorpay"}. We start the refund within 3 business days of approving it; your bank may take another 5–10 business days to show it. We do not charge for refunds.</p>

          <h2>How to ask</h2>
          <p>Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> from your account email with the payment date. We reply within 2 business days. This policy does not reduce any rights you have under consumer law where you live.</p>
        </>
      ) : (
        <p>{SITE_NAME} is currently free. We take no payments, so there is nothing to cancel or refund. If we add paid plans, we will publish the cancellation and refund terms here before charging anyone.</p>
      )}
      <h2>Digital service</h2>
      <p>{SITE_NAME} is a digital service delivered online; nothing is shipped, so there are no delivery or return charges.</p>
    </LegalPage>
  );
}
