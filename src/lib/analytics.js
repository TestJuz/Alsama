// GA4 is optional and production-only. Never send form contents or reservation IDs.
export const MEASUREMENT_ID = "G-RD3WJ0XHWZ";
const CONSENT_KEY = "alsama-analytics-consent-v1";
const CONSENT_EVENT = "alsama:analytics-consent";
export const SETTINGS_EVENT = "alsama:analytics-settings";
const DISABLE_KEY = "ga-disable-" + MEASUREMENT_ID;
const HOSTS = new Set(["alsamatourscr.com", "www.alsamatourscr.com"]);
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_id", "utm_content", "utm_term"];
let memoryConsent = null;
let initialized = false;
let lastPage = "";
let lastReferrer = "";
const recordedLeads = new Set();

export function isAnalyticsHost() {
  return typeof window !== "undefined" && location.protocol === "https:" && HOSTS.has(location.hostname);
}

export function getAnalyticsConsent() {
  if (!isAnalyticsHost()) return null;
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : memoryConsent;
  } catch { return memoryConsent; }
}

function safeReferrer(raw) {
  try {
    if (!raw) return "";
    const url = new URL(raw);
    return /^https?:$/.test(url.protocol) ? url.origin + "/" : "";
  } catch { return ""; }
}

// Only campaign labels with ordinary characters are retained. No arbitrary query
// strings, hashes, names, emails, booking numbers or WhatsApp messages are sent.
function safeCampaignUrl(canonical, search = "") {
  const url = new URL(canonical);
  url.search = "";
  url.hash = "";
  const params = new URLSearchParams(search);
  for (const key of UTM_KEYS) {
    const value = params.get(key);
    if (value && /^[a-zA-Z0-9._ -]{1,80}$/.test(value)) url.searchParams.set(key, value);
  }
  return url.href;
}

function clearAnalyticsCookies() {
  try { for (const cookie of document.cookie.split(";")) {
    const name = cookie.trim().split("=")[0];
    if (!/^_ga(?:_|$)/.test(name)) continue;
    for (const domain of ["", "; domain=alsamatourscr.com", "; domain=" + location.hostname]) {
      document.cookie = name + "=; Max-Age=0; path=/; Secure; SameSite=Lax" + domain;
    }
  } } catch { /* Browser may block cookie access. */ }
}

export function setAnalyticsConsent(value) {
  if (!isAnalyticsHost() || !["granted", "denied"].includes(value)) return;
  memoryConsent = value;
  try { localStorage.setItem(CONSENT_KEY, value); } catch {}
  window[DISABLE_KEY] = value !== "granted";
  if (value === "denied") {
    lastPage = "";
    lastReferrer = "";
    if (initialized) window.gtag?.("consent", "update", {
      analytics_storage: "denied", ad_storage: "denied",
      ad_user_data: "denied", ad_personalization: "denied"
    });
    clearAnalyticsCookies();
  } else if (initialized) {
    window.gtag?.("consent", "update", {
      analytics_storage: "granted", ad_storage: "denied",
      ad_user_data: "denied", ad_personalization: "denied"
    });
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function subscribeAnalyticsConsent(listener) {
  const onStorage = event => {
    if (event.key !== CONSENT_KEY && event.key !== null) return;
    memoryConsent = null;
    const granted = getAnalyticsConsent() === "granted";
    window[DISABLE_KEY] = !granted;
    if (!granted) {
      lastPage = ""; lastReferrer = "";
      if (initialized) window.gtag?.("consent", "update", {
        analytics_storage: "denied", ad_storage: "denied",
        ad_user_data: "denied", ad_personalization: "denied"
      });
      clearAnalyticsCookies();
    } else if (initialized) {
      window.gtag?.("consent", "update", {
        analytics_storage: "granted", ad_storage: "denied",
        ad_user_data: "denied", ad_personalization: "denied"
      });
    }
    listener();
  };
  window.addEventListener(CONSENT_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CONSENT_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

function initialize(pageLocation, pageReferrer) {
  if (initialized) return;
  if (!isAnalyticsHost() || getAnalyticsConsent() !== "granted") return;
  window[DISABLE_KEY] = false;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  // Basic consent: the Google script is not loaded until explicit opt-in.
  window.gtag("consent", "default", {
    analytics_storage: "granted", ad_storage: "denied",
    ad_user_data: "denied", ad_personalization: "denied"
  });
  window.gtag("js", new Date());
  window.gtag("config", MEASUREMENT_ID, {
    send_page_view: false, allow_google_signals: false,
    allow_ad_personalization_signals: false, cookie_expires: 7776000,
    page_location: pageLocation, page_referrer: pageReferrer
  });
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + MEASUREMENT_ID;
  script.id = "alsama-ga4";
  document.head.appendChild(script);
  initialized = true;
}

export function trackPageView(seo, search = "") {
  if (!isAnalyticsHost() || getAnalyticsConsent() !== "granted") return;
  const canonical = new URL(seo.canonical);
  if (!HOSTS.has(canonical.hostname)) return;
  // Unknown routes canonicalize home, but must not count as home visits.
  const current = location.pathname.replace(/\/+$/, "") || "/";
  const expected = canonical.pathname.replace(/\/+$/, "") || "/";
  if (current !== expected) return;
  const page = safeCampaignUrl(canonical.href, search);
  if (lastPage === page) return;
  const referrer = lastPage ? new URL(lastPage).origin + new URL(lastPage).pathname : safeReferrer(document.referrer);
  initialize(page, referrer);
  if (!initialized) return;
  window.gtag("set", { page_location: page, page_referrer: referrer, page_title: seo.title });
  window.gtag("event", "page_view", {
    send_to: MEASUREMENT_ID, page_location: page,
    page_referrer: referrer, page_title: seo.title
  });
  lastPage = page;
  lastReferrer = referrer;
}

function trackEvent(name, parameters) {
  if (!isAnalyticsHost() || getAnalyticsConsent() !== "granted" || !initialized || !lastPage) return false;
  try {
    window.gtag("event", name, {
      send_to: MEASUREMENT_ID, page_location: lastPage,
      page_referrer: lastReferrer, ...parameters
    });
    return true;
  } catch {
    // Analytics must never interfere with a reservation or other site action.
    return false;
  }
}

export function trackLead(type, receiptReference) {
  if (!["reservation_request", "contact_inquiry"].includes(type)) return;
  if (receiptReference && recordedLeads.has(receiptReference)) return;
  if (trackEvent("generate_lead", { lead_type: type }) && receiptReference) {
    recordedLeads.add(receiptReference);
    if (recordedLeads.size > 100) recordedLeads.delete(recordedLeads.values().next().value);
  }
}

export function trackContactClick(event) {
  const href = event.target?.closest?.("a[href]")?.getAttribute("href") || "";
  let method = "";
  if (/^tel:/i.test(href)) method = "phone";
  else if (/^mailto:/i.test(href)) method = "email";
  else {
    try {
      const url = new URL(href, location.origin);
      if (["wa.me", "api.whatsapp.com", "web.whatsapp.com"].includes(url.hostname)) method = "whatsapp";
    } catch {}
  }
  if (method) trackEvent("contact_click", { contact_method: method });
}
