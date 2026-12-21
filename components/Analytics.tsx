"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SITE } from "@/lib/site";
import {
  classifyContactLink, CONSENT_KEY, googleConsent, isConsent, pushDataLayer,
  safePageLocation, safeReferrer, setTrackingConsent, trackEnquiry,
  type TrackingConsent,
} from "@/lib/tracking";

const PREFERENCES_EVENT = "teamtronix:tracking-preferences";

function productionHost() {
  return ["teamtronix.in", "www.teamtronix.in"].includes(window.location.hostname);
}

function startGoogleTagManager(consent: TrackingConsent) {
  if (document.getElementById("teamtronix-gtm")) return;
  googleConsent("default", "essential");
  googleConsent("update", consent);
  pushDataLayer({ "gtm.start": Date.now(), event: "gtm.js" });
  if (!productionHost()) return;
  const script = document.createElement("script");
  script.id = "teamtronix-gtm";
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtm.js?id=" + SITE.gtmId;
  document.head.appendChild(script);
}

function startMetaPixel() {
  if (!productionHost() || !SITE.metaPixelId || window.fbq) return;
  // Existing Pixel initialization is preserved, but only after marketing opt-in.
  const script = document.createElement("script");
  script.id = "teamtronix-meta-pixel";
  script.textContent = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${SITE.metaPixelId}');fbq('track','PageView');`;
  document.head.appendChild(script);
}

export function Analytics() {
  const path = usePathname();
  const [consent, setConsent] = useState<TrackingConsent | null>(null);
  const [showPreferences, setShowPreferences] = useState(false);
  const lastPage = useRef("");
  const initialized = useRef(false);

  useEffect(() => {
    let saved: unknown = null;
    try { saved = localStorage.getItem(CONSENT_KEY); } catch { /* storage unavailable */ }
    if (isConsent(saved)) {
      setTrackingConsent(saved);
      setConsent(saved);
    } else {
      setShowPreferences(true);
    }
    const open = () => setShowPreferences(true);
    window.addEventListener(PREFERENCES_EVENT, open);
    return () => window.removeEventListener(PREFERENCES_EVENT, open);
  }, []);

  useEffect(() => {
    if (!consent || consent === "essential") return;
    if (!initialized.current) {
      startGoogleTagManager(consent);
      if (consent === "all") startMetaPixel();
      initialized.current = true;
    }

    if (!path || lastPage.current === path) return;
    const previous = lastPage.current
      ? window.location.origin + lastPage.current
      : safeReferrer(document.referrer);
    lastPage.current = path;
    pushDataLayer({
      event: "teamtronix_page_view",
      page_path: path,
      page_location: safePageLocation(window.location.href),
      page_referrer: previous,
      page_title: document.title,
    });
  }, [consent, path]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a");
      // The validated quote form records its own event; never count the synthetic click twice.
      if (!anchor || anchor.dataset.lead === "quote") return;
      const name = classifyContactLink(anchor.href, window.location.pathname);
      if (name) trackEnquiry(name, "link");
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  function choose(next: TrackingConsent) {
    setTrackingConsent(next);
    let stored = false;
    try {
      localStorage.setItem(CONSENT_KEY, next);
      stored = true;
    } catch { /* choice still applies to this page */ }
    setShowPreferences(false);
    // Reload on preference changes so already loaded ad/analytics scripts stop when revoked.
    if (consent && consent !== next && initialized.current) {
      googleConsent("update", next);
      if (next !== "all") window.fbq?.("consent", "revoke");
      if (stored) {
        window.location.reload();
        return;
      }
      if (next === "all") {
        startMetaPixel();
        window.fbq?.("consent", "grant");
      }
    }
    setConsent(next);
  }

  if (!showPreferences) return null;
  return (
    <aside className="tracking-preferences" aria-label="Website privacy preferences">
      <p><strong>Privacy preferences</strong></p>
      <p>Choose whether we may measure website usage and advertising performance. Essential website features work without tracking.</p>
      <div className="tracking-preferences__actions">
        <button type="button" onClick={() => choose("essential")}>Essential only</button>
        <button type="button" onClick={() => choose("analytics")}>Allow analytics</button>
        <button type="button" onClick={() => choose("all")}>Allow analytics &amp; ads</button>
      </div>
      <a href="/privacy/">Privacy policy</a>
    </aside>
  );
}

export function TrackingPreferencesButton() {
  return (
    <button className="tracking-preferences-link" type="button" onClick={() => window.dispatchEvent(new Event(PREFERENCES_EVENT))}>
      Privacy preferences
    </button>
  );
}
