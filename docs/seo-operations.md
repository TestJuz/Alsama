# SEO and acquisition operations

## Site publication
- Build and prerender all sitemap URLs. CI checks canonical URL, indexability, visible H1, content and crawlable links. Publication stops on failure.
- GitHub Pages cannot issue configurable HTTP 301 redirects. Existing immediate meta-refresh and canonical redirects remain. The Cloudflare account has no zone for alsamatourscr.com; a DNS migration must be planned with verified MX, SPF, DKIM, DMARC and GitHub Pages records before changing nameservers.
- Cloudflare Web Analytics property created for alsamatourscr.com, manual browser beacon. Do not include customer data in analytics.
- Verify published HTML, Search Console sitemap and coverage, and real-user page metrics after publication.\n- 2026-12-28: Search Console 27 Nov–24 Dec: 68 clicks, 2,032 impressions; GA4 reported zero sessions for this period. The last deployment failed because 18 retired tour URLs and 12 destination pages failed prerender. Retired tours are removed from the sitemap and linked to the Jaco catalogue; remaining URLs must pass prerender before publication. The homepage hero image is preloaded on all three homepage languages.

## External work (requires account access or confirmed information)
- Google Search Console: submit sitemap, inspect home, core services and new route pages; compare clicks/impressions/CTR by country and query against baseline.
- Google Business Profile: confirm owner access, operating address, hours, website and social links. Do not invent location or opening times.
- GA4 property 377720654, web measurement ID G-RD3WJ0XHWZ. Basic opt-in consent on the production domain, in English, Spanish and French; settings can be reopened in the privacy policy. Manual SPA page views and successful generate_lead/contact_click events are measured without form content or reservation IDs. Disable enhanced measurement automatic page views/history and outbound clicks in the GA4 web stream before relying on manual event counts; mark generate_lead as a key event and review data retention. Cloudflare Web Analytics remains enabled. A request is not a confirmed or paid reservation.
- Request links from hotels, providers and travel publishers that actually work with Alsama. Do not buy links or generate misleading reviews.
- Confirm written cancellation/refund terms, final rates, pickup and luggage policy, credentials and current fleet photos before publishing claims.
- No ad campaign without approved budget and conversion tracking.
- Investigate npm audit findings; determine runtime versus development dependency exposure before upgrading and run regression tests.

## Design approval
No global style changes. Header/social icons, homepage content reordering, form field reduction, pricing layout and consent-banner appearance require approval before implementation.

- Performance: use optimized true WebP derivatives for the car image (same full image dimensions), small assistant avatar and day-tour service card. Originals remain in place, and no layout or design changes are applied.
