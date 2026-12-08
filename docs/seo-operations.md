# SEO and acquisition operations

## Site publication
- Build and prerender all sitemap URLs. CI checks canonical URL, indexability, visible H1, content and crawlable links. Publication stops on failure.
- GitHub Pages cannot issue configurable HTTP 301 redirects. Existing immediate meta-refresh and canonical redirects remain. The Cloudflare account has no zone for alsamatourscr.com; a DNS migration must be planned with verified MX, SPF, DKIM, DMARC and GitHub Pages records before changing nameservers.
- Cloudflare Web Analytics property created for alsamatourscr.com, manual browser beacon. Do not include customer data in analytics.
- Verify published HTML, Search Console sitemap and coverage, and real-user page metrics after publication.

## External work (requires account access or confirmed information)
- Google Search Console: submit sitemap, inspect home, core services and new route pages; compare clicks/impressions/CTR by country and query against baseline.
- Google Business Profile: confirm owner access, operating address, hours, website and social links. Do not invent location or opening times.
- GA4 and conversion measurement: obtain property ID and review consent/retention before enabling tracking. Track request sent, then paid reservations using non-personal event IDs. Cloudflare Web Analytics covers traffic/performance, not sales attribution.
- Request links from hotels, providers and travel publishers that actually work with Alsama. Do not buy links or generate misleading reviews.
- Confirm written cancellation/refund terms, final rates, pickup and luggage policy, credentials and current fleet photos before publishing claims.
- No ad campaign without approved budget and conversion tracking.
- Investigate npm audit findings; determine runtime versus development dependency exposure before upgrading and run regression tests.

## Design approval
No global style changes. Header/social icons, homepage content reordering, form field reduction, pricing layout and consent-banner appearance require approval before implementation.
