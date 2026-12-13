export const SITE_NAME = "Genie";
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "rsminfotech9067@gmail.com";
export const BUSINESS_NAME = process.env.NEXT_PUBLIC_BUSINESS_NAME || "Genie";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export const PRO_PRICE_INR = 299;
// Launch switches, off by default. Set to "true" once Razorpay / an email sender are set up.
export const PAYMENTS_ENABLED = process.env.NEXT_PUBLIC_PAYMENTS_ENABLED === "true";
export const EMAIL_LOGIN_ENABLED = process.env.NEXT_PUBLIC_EMAIL_LOGIN_ENABLED === "true";
