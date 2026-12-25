export const SITE_NAME = "youtube-bot";
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@example.com";
export const BUSINESS_NAME = process.env.NEXT_PUBLIC_BUSINESS_NAME || "youtube-bot";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export const PRO_PRICE_INR = 299;
export const PRO_PRICE_USD = 5; // outside India, billed through Stripe
// Launch switches, off by default. Set to "true" once Razorpay / an email sender are set up.
export const PAYMENTS_ENABLED = process.env.NEXT_PUBLIC_PAYMENTS_ENABLED === "true";
// Turn on once Stripe is configured on the backend: visitors outside India then see US$ and pay through Stripe.
export const STRIPE_ENABLED = process.env.NEXT_PUBLIC_STRIPE_ENABLED === "true";
export const EMAIL_LOGIN_ENABLED = process.env.NEXT_PUBLIC_EMAIL_LOGIN_ENABLED === "true";
