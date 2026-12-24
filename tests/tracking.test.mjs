import test from "node:test";
import assert from "node:assert/strict";
import { classifyContactLink, isSalesPage, safePageLocation, safeReferrer, setTrackingConsent, trackEnquiry } from "../lib/tracking.ts";

test("click classification covers every supported outbound channel", () => {
  assert.equal(classifyContactLink("tel:+919999999999", "/"), "click_call");
  assert.equal(classifyContactLink("mailto:business@example.com", "/contact/"), "click_email");
  assert.equal(classifyContactLink("https://wa.me/919999999999?text=private", "/products/online-ups/"), "click_whatsapp");
  const wa = (message) => "https://wa.me/919980943021?text=" + encodeURIComponent(message);
  assert.equal(classifyContactLink(wa("Hi Teamtronix, please send the datasheet for Online UPS"), "/downloads/"), "datasheet_request");
  assert.equal(classifyContactLink(wa("Hi Teamtronix, I need a service visit.\nProduct:\nModel:"), "/service/"), "service_request");
  assert.equal(classifyContactLink(wa("Hi Teamtronix, I need UPS / inverter help in Bengaluru. Please call me back."), "/ups-amc-bangalore/"), "service_request");
  for (const page of ["/downloads/", "/service/", "/ups-amc-bangalore/"]) {
    assert.equal(classifyContactLink(wa("Hi Teamtronix, I am enquiring from: Teamtronix"), page), "click_whatsapp");
  }
  assert.equal(classifyContactLink("https://api.whatsapp.com/send?text=private", "/downloads/"), "click_whatsapp");
  assert.equal(classifyContactLink("https://wa.me.evil.example/", "/"), null);
  assert.equal(classifyContactLink("https://example.com/?url=wa.me", "/"), null);
  assert.equal(classifyContactLink("https://example.com/", "/"), null);
});
test("only sales pages are eligible for sales intent", () => {
  for (const path of ["/careers/", "/privacy/", "/terms"]) assert.equal(isSalesPage(path), false);
  assert.equal(isSalesPage("/products/online-ups/"), true);
});
test("strip arbitrary query strings and fragments, retain valid ad click ID", () => {
  assert.equal(safePageLocation("https://teamtronix.in/contact/?email=private@example.com&text=private&gclid=ABCabcdef123#form"), "https://teamtronix.in/contact/?gclid=ABCabcdef123");
  assert.equal(safeReferrer("https://google.com/search?q=private@example.com"), "https://google.com");
  assert.equal(safeReferrer(""), "");
});
test("no events without opt-in; opt-in pushes only predefined fields", () => {
  globalThis.window = { location: { pathname: "/contact/" }, dataLayer: [] };
  setTrackingConsent("essential");
  trackEnquiry("quote_request", "quote_form");
  assert.equal(window.dataLayer.length, 0);
  setTrackingConsent("analytics");
  trackEnquiry("quote_request", "quote_form");
  assert.deepEqual(window.dataLayer, [{ event: "quote_request", page_path: "/contact/", enquiry_source: "quote_form", lead_context: "sales" }]);
  window.location.pathname = "/careers/";
  trackEnquiry("click_email", "link");
  assert.equal(window.dataLayer[1].lead_context, "non_sales");
  delete globalThis.window;
  setTrackingConsent("essential");
});
