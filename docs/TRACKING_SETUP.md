# Teamtronix tracking rollout — 21 Dec 2026

## Website changes

- GTM container: GTM-T2C7GX5S. GA4 stream: G-L0DM86M4RN (Google tag in GTM, not a second direct gtag.js snippet).
- Existing Meta Pixel 1683368133571646 is retained, but activates only after marketing permission.
- The site's privacy preference is opt-in. It is stored locally, with a footer control to change it. No external tags load for essential-only users. The GTM container does not load on preview/localhost; permitted events can still be inspected in the data layer there.
- Google advertising personalization stays denied. Marketing consent is required for advertising measurement. Review the site's updated privacy wording with the client and verify Meta auto-events/advanced matching settings; do not enable enhanced conversions or automatic collection of personally identifying data.
- Quote form still opens WhatsApp; no customer data is sent to the data layer. No event is a confirmed lead or sale.

## GTM configuration (native templates; not published by this source update)

1. Open GTM-T2C7GX5S. Keep the existing draft Google tag (G-L0DM86M4RN) on Initialization – All Pages. Set configuration parameter send_page_view=false. Keep enhanced measurement disabled (especially outbound clicks, form interactions and browser-history page views). Disable any other GA4 automatic/history page-view tag. Avoid raw Click URL, form values, user-provided data and URL variables in analytics tags.
2. Create Data Layer Variables (version 2): page_path, page_location, page_title, page_referrer, enquiry_source, lead_context.
3. Create trigger with Custom Event exactly teamtronix_page_view. Create GA4 Event tag named "GA4 – Page view" using measurement ID G-L0DM86M4RN, event name page_view, parameters page_location, page_title, page_referrer mapped to corresponding variables. Require analytics_storage consent.
4. Create Custom Event regex trigger exactly ^(click_call|click_email|click_whatsapp|quote_request|service_request|datasheet_request)$ (regex enabled). Create GA4 Event tag "GA4 – Enquiry interactions", event name {{Event}}, parameters page_path, enquiry_source, lead_context mapped to variables; add page_location and page_referrer from the prior page view variables. Require analytics_storage consent. Built-in Event variable must be enabled. Configure GA4 custom dimensions for enquiry_source and lead_context if useful.
5. Create native Conversion Linker tag on Initialization – All Pages; require ad_storage consent. Do not create an invented Google Ads conversion ID.
6. Once Google Ads conversion actions exist in account 487-414-6433, link Google Ads and GA4; choose either native Ads conversions OR GA4-imported conversions for each action, not both. Prefer a separate secondary (observation-only) conversion for quote_request and service_request, another for click_whatsapp / click_call when lead_context equals sales. Email and datasheet clicks should remain diagnostic only initially. Do not count careers/privacy/terms link clicks as leads. For native Ads tags require ad_storage and ad_user_data consent; use the account's actual conversion IDs/labels. Count One per ad interaction. Do not launch or fund a campaign during setup.
7. Before publication, preview all tags with Tag Assistant. Confirm initial and route-change page views exactly once; no full contact href or form content; essential-only loads no GTM, GA4 or Meta; analytics-only keeps advertising denied; all permits ad measurement; preference withdrawal reloads without tags. Test mobile call, direct WhatsApp, validated quote form, service popup, email, datasheet clicks and excluded non-sales pages. Do not send a test WhatsApp message to the business without permission.
8. Verify GA4 DebugView/Realtime and Google Ads conversion diagnostics after actual production deployment. Only publish after the reviewed container configuration is ready.

### Events

| Event | Meaning | Suggested conversion use |
|---|---|---|
| teamtronix_page_view | Route viewed | GA4 page_view only |
| quote_request | Valid form opened WhatsApp (not sent) | Secondary potential lead |
| service_request | Service popup opened WhatsApp | Secondary potential lead |
| click_whatsapp | Ordinary WhatsApp CTA | Secondary potential lead |
| click_call | Telephone link interaction (not completed call) | Secondary potential lead |
| click_email | Email app link interaction | Diagnostic |
| datasheet_request | Downloads CTA opens WhatsApp | Diagnostic |

All enquiry events contain only the event name, page path, source and sales/non-sales context. No contact form values or WhatsApp URL are logged. Ad click IDs are preserved on page_location; other arbitrary query strings are omitted. For GA4 source/medium, validate attribution against actual test campaigns and, if needed, add a controlled UTM allowlist later.

## Deployment

The uploaded ZIP corresponds to GitHub main commit 53b372aeb316d97ff424765768a777ecb5e4121d. Apply the tracking patch to a fresh branch; review and run npm ci, npm run build, and node --experimental-strip-types --test tests/tracking.test.mjs. Validate preview, then merge one PR. The existing main-branch Plesk FTP workflow performs a clean-slate upload (dangerous-clean-slate: true), which can briefly take the production domain offline; schedule a safe deployment window and verify backups. This change deliberately does not modify the deployment workflow. Vercel is only a preview deployment based on the repository notes; verify teamtronix.in itself after release.
