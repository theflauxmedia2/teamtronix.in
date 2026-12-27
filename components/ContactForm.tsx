"use client";

import { FormEvent, useEffect, useState } from "react";
import { brandInquiryOptions } from "@/lib/brands";
import { inquiryOptions } from "@/lib/products";
import { whatsappHref } from "@/lib/site";
import { trackEnquiry } from "@/lib/tracking";

/** Pass `product` on a product page to ask only for name, phone and area. */
export function ContactForm({ product: fixedProduct }: { product?: string }) {
  const [preset, setPreset] = useState(fixedProduct ?? "");
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (fixedProduct) return;
    const value = new URLSearchParams(window.location.search).get("product") ?? "";
    if (value) setPreset(value);
  }, [fixedProduct]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (String(data.get("company") || "").trim()) {
      form.reset();
      return;
    }

    const name = String(data.get("name") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const email = String(data.get("email") || "").trim();
    const product = fixedProduct ?? String(data.get("product") || "");
    const message = String(data.get("message") || "").trim();
    const locality = String(data.get("locality") || "").trim();
    const siteType = String(data.get("siteType") || "");
    const timeline = String(data.get("timeline") || "");
    const productLabel =
      inquiryOptions.find((option) => option.value === product)?.label ||
      brandInquiryOptions.find((option) => option.value === product)?.label ||
      (product === "amc" ? "UPS / Inverter AMC or Service" : "a power solution");

    const digits = phone.replace(/\D/g, "");
    const validPhone = /^\+?[\d\s().-]+$/.test(phone) && digits.length >= 10 && digits.length <= 15;
    const invalidField = !name
      ? { name: "name", message: "Please enter your name." }
      : !validPhone
        ? { name: "phone", message: "Please enter a valid phone number with area or country code if needed (10–15 digits)." }
        : !locality
          ? { name: "locality", message: "Please enter your site locality or PIN code." }
          : null;
    if (invalidField) {
      const field = form.elements.namedItem(invalidField.name);
      if (field instanceof HTMLInputElement) {
        field.setCustomValidity(invalidField.message);
        field.reportValidity();
      }
      return;
    }

    const lines = [
      "Hello Teamtronix,",
      "",
      `I am interested in ${productLabel}.`,
      "",
      `Name: ${name}`,
      `Phone: ${phone}`,
      `Locality / pin code: ${locality}`,
    ];
    if (email) lines.push(`Email: ${email}`);
    if (siteType) lines.push(`Property / site type: ${siteType}`);
    if (timeline) lines.push(`Purchase timeline: ${timeline}`);
    if (message) {
      lines.push("", "Requirements:", message);
    }

    setOpening(true);
    const href = whatsappHref(lines.join("\n"));
    const link = document.createElement("a");
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.dataset.lead = "quote";
    document.body.appendChild(link);
    trackEnquiry("quote_request", "quote_form");
    link.click();
    link.remove();
    window.setTimeout(() => setOpening(false), 1500);
  }

  return (
    <form id="contactForm" onSubmit={onSubmit}>
      <div className="hp" aria-hidden="true">
        <label htmlFor="company">Company</label>
        <input id="company" name="company" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="name">Full Name *</label>
          <input type="text" id="name" name="name" required onInput={(event) => event.currentTarget.setCustomValidity("")} placeholder="Your name" autoComplete="name" />
        </div>
        <div className="form-group">
          <label htmlFor="phone">Phone Number *</label>
          <input type="tel" id="phone" name="phone" required onInput={(event) => event.currentTarget.setCustomValidity("")} placeholder="+91 99XXX XXXXX" autoComplete="tel" />
        </div>
      </div>
      {!fixedProduct && (
        <div className="form-group">
          <label htmlFor="product">Product Interest *</label>
          <select id="product" name="product" required value={preset} onChange={(event) => setPreset(event.target.value)}>
            <option value="">Select a product category</option>
            <option value="amc">UPS / Inverter AMC or Service (all makes)</option>
            {[...inquiryOptions, ...brandInquiryOptions].map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="form-group">
        <label htmlFor="locality">Site Locality / PIN Code *</label>
        <input type="text" id="locality" name="locality" required onInput={(event) => event.currentTarget.setCustomValidity("")} placeholder="e.g. Hebbal, 560024" autoComplete="address-level3" />
      </div>
      {!fixedProduct && (
        <details className="form-more">
          <summary>Add more details (optional)</summary>
          <div className="form-group">
            <label htmlFor="email">Email Address (optional)</label>
            <input type="email" id="email" name="email" placeholder="you@company.com" autoComplete="email" />
          </div>
          <div className="form-group">
            <label htmlFor="siteType">Property / Site Type</label>
            <select id="siteType" name="siteType" defaultValue="">
              <option value="">Select site type (optional)</option>
              <option value="Home / villa">Home / villa</option>
              <option value="Apartment / association">Apartment / association</option>
              <option value="Office / commercial">Office / commercial</option>
              <option value="Hospital / clinic">Hospital / clinic</option>
              <option value="School / institution">School / institution</option>
              <option value="Factory / warehouse">Factory / warehouse</option>
              <option value="Contractor / installer">Contractor / installer</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="timeline">Purchase / Service Timeline</label>
            <select id="timeline" name="timeline" defaultValue="">
              <option value="">Select timeline (optional)</option>
              <option value="Urgent / within a week">Urgent / within a week</option>
              <option value="Within 30 days">Within 30 days</option>
              <option value="Within 1–3 months">Within 1–3 months</option>
              <option value="Gathering quotations">Gathering quotations</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="message">Your Requirements</label>
            <textarea id="message" name="message" placeholder={preset === "solar" ? "Monthly electricity bill or units, roof space, backup needs, estimated budget" : preset === "elevator-ups" ? "Lift make, motor kW, floors, backup trips and approximate budget" : preset === "led" ? "Number of lights, site type and pole / wattage requirements" : preset === "amc" ? "UPS / inverter brand, model, capacity, age and service requirements" : "Load capacity, expected backup duration, approximate budget and usage"} />
          </div>
        </details>
      )}
      <p className="form-group">Your details will be prefilled in WhatsApp. Send the message there to submit your enquiry.</p>
      <button type="submit" className="form-submit" disabled={opening}>
        {opening ? (
          "Opening WhatsApp..."
        ) : (
          <>
            Continue on WhatsApp
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
          </>
        )}
      </button>
    </form>
  );
}
