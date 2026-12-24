/** Only predefined interaction names and non-personal fields enter the data layer. */
export type TrackingConsent = "essential" | "analytics" | "all";
export type EnquiryEvent = "click_call" | "click_email" | "click_whatsapp" | "quote_request" | "service_request" | "datasheet_request";

declare global {
  interface Window {
    dataLayer?: unknown[];
    fbq?: (...args: unknown[]) => void;
  }
}

export const CONSENT_KEY = "teamtronix-tracking-consent-v1";
let activeConsent: TrackingConsent = "essential";

export function isConsent(value: unknown): value is TrackingConsent {
  return value === "essential" || value === "analytics" || value === "all";
}

export function setTrackingConsent(value: TrackingConsent) {
  activeConsent = value;
}

export function pushDataLayer(value: Record<string, unknown> | IArguments) {
  if (typeof window === "undefined") return;
  (window.dataLayer ||= []).push(value);
}

export function googleConsent(command: "default" | "update", consent: TrackingConsent) {
  const settings = {
    analytics_storage: consent === "essential" ? "denied" : "granted",
    ad_storage: consent === "all" ? "granted" : "denied",
    ad_user_data: consent === "all" ? "granted" : "denied",
    // No remarketing or personalization planned.
    ad_personalization: "denied",
  };
  function gtag(..._args: unknown[]) {
    // The Google tag recognizes the arguments object, not a plain event object.
    pushDataLayer(arguments);
  }
  gtag("consent", command, settings);
}

export function isSalesPage(path: string) {
  return !/^\/(careers|privacy|terms)(\/|$)/.test(path);
}

export function classifyContactLink(href: string, page: string): EnquiryEvent | null {
  if (!href) return null;
  if (href.toLowerCase().startsWith("tel:")) return "click_call";
  if (href.toLowerCase().startsWith("mailto:")) return "click_email";
  try {
    const url = new URL(href);
    if (url.protocol !== "https:" || (url.hostname !== "wa.me" && url.hostname !== "api.whatsapp.com" && url.hostname !== "www.whatsapp.com" && url.hostname !== "whatsapp.com")) return null;
    // Identify the dedicated CTAs, not the general WhatsApp buttons on those pages.
    // Inspect only the fixed message prefix locally; never put message text in analytics.
    const message = url.searchParams.get("text") || "";
    if (/^\/downloads(\/|$)/.test(page) && message.startsWith("Hi Teamtronix, please send the datasheet for ")) return "datasheet_request";
    if (/^\/service(\/|$)/.test(page) && message.startsWith("Hi Teamtronix, I need a service visit.")) return "service_request";
    if (/^\/ups-amc-bangalore(\/|$)/.test(page) && message.startsWith("Hi Teamtronix, I need UPS / inverter help in ")) return "service_request";
    return "click_whatsapp";
  } catch {
    return null;
  }
}

export function trackEnquiry(event: EnquiryEvent, source: "link" | "quote_form" | "service_popup") {
  if (typeof window === "undefined" || activeConsent === "essential") return;
  const page = window.location.pathname;
  pushDataLayer({
    event,
    page_path: page,
    enquiry_source: source,
    lead_context: isSalesPage(page) ? "sales" : "non_sales",
  });
}

export function safePageLocation(href: string): string {
  const url = new URL(href);
  // Keep only recognizable click IDs for ad attribution. No arbitrary form/query text.
  const ids = new URLSearchParams();
  for (const key of ["gclid", "gbraid", "wbraid"]) {
    const value = url.searchParams.get(key);
    if (value && /^[A-Za-z0-9_-]{10,250}$/.test(value)) ids.set(key, value);
  }
  const query = ids.toString();
  return url.origin + url.pathname + (query ? "?" + query : "");
}

export function safeReferrer(href: string): string {
  try {
    const url = new URL(href);
    return /^https?:$/.test(url.protocol) ? url.origin : "";
  } catch {
    return "";
  }
}
