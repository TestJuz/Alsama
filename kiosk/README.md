# Alsama Tours — SUNMI self-service kiosk
Independent touchscreen application for the SUNMI D3 (Android 14, landscape 1920×1080). It reuses the website's current catalog, photos, translations, booking-date rules and rates directly from the same repository. No website files are changed. Catalog and assets are embedded in the APK; only reservation submission requires internet. Rebuild to refresh prices/content.
 
## Build
From repository root: npm ci; npx vite --config kiosk/vite.config.mjs (browser preview); npx vite build --config kiosk/vite.config.mjs (production assets).
Install JDK 17, Android SDK 35 and Gradle 8.9, then run gradle -p kiosk/android :app:assembleDebug. GitHub Actions also builds and uploads the debug APK on the feature branch. Unzip the workflow artifact, then use adb install -r app-debug.apk on the authorized device. Debug build is for pilot testing; use a stable release signing key for production.
 
## Reservation behavior
Tours, shared shuttles, private transfers, hotels, car rentals, and only active promotions. Tours and shuttles use published per-person rates, private transfers use group rates, hotels use the source site's high-season-first rate and nights (final season confirmed by staff), rentals use source daily/weekly/monthly rates. Unknown prices are explicitly excluded from the estimate. Existing website charges 15.5% taxes/platform and offers a 10% national discount with ID validation by staff. Reception assistance is a required yes/no field; name is required if yes. Email request includes the original item details, dates, estimated totals and receptionist name.
 
No payment or live inventory exists in the source site. This app sends requests to the existing FormSubmit destination info@alsamatourscr.com; it never labels a request as paid or confirmed. FormSubmit must be activated and tested on the actual device before public use; no real submission is sent by CI. A request reference is reused on retry but FormSubmit does not provide server-side deduplication. Production should use a reservation backend with availability, server-side rate verification, idempotency, payment provider, and privacy retention controls.
 
## Kiosk behavior
Immersive landscape, keep screen on, no local storage of contact details, automatic reset after three minutes of inactivity, explicit new session, and clearing data on successful submission. Screenshots blocked by Android FLAG_SECURE. This is not a managed device-owner kiosk; use SUNMI device management / Android dedicated-device lock task with an authorized admin if customers must be prevented from exiting. App has no payment terminal or receipt integration. Catalog copy uses the existing English/Spanish/French dictionaries; source strings lacking translations fall back to their original text. The app icon is a provisional lettermark, not a recovered official logo.
 
## Pilot acceptance checklist
- Build APK and install on D3; verify landscape, touch sizes and keyboard.
- Switch all 3 languages on catalog, details, cart and checkout.
- Compare every service type, rates, dates, fees and national discount to website.
- Add multiple services, change and remove lines, verify unknown prices do not become zero-price sales.
- Verify assistance yes requires name; no clears it. Use authorized test address and a test request to confirm inbox and receptionist attribution.
- Turn off Wi-Fi and verify error and retained cart. Reconnect; check for duplicates before retrying.
- Verify reset, idle timeout and successful request remove all customer data. Confirm device-management lock-down and privacy notice before launch.

## v1.0.1 delivery troubleshooting
Native FormSubmit requests now include the Alsama business origin and referrer. Delivery failures show safe diagnostic codes (ACTIVATION, REFERER, DNS, TLS, TIMEOUT, HTTP_status, etc.), without logging customer data. For ACTIVATION, check the official business mailbox and verify FormSubmit activation. No real reservation was submitted during development. Debug APKs built on separate runners may use different signing keys; uninstall the previous debug APK if Android rejects the update, then install the new one. Production requires consistent release signing.


## v1.1.0 — Direct reservation API
FormSubmit is no longer used for kiosk requests. POST https://alsama-tour-reservations.alsama-digital-id.workers.dev/reservations saves requests in the private D1 database alsama-tour-reservations. Only a successful database write or matching idempotent retry returns success. No customer email is sent yet; notification_status is pending for future integration. Staff can view reservations via the Cloudflare D1 dashboard. Public API has no read endpoint. Estimates remain client-supplied and require staff validation. Full national ID is not collected; staff verifies eligibility. Basic public intake rate limiting is in place; strengthen device authentication, abuse controls and retention policy before broad rollout. No payment or live availability is provided.


## v1.2.0 — Transportation experience
Run node kiosk/prepare-province-map.mjs before Vite dev/build. The pinned geoBoundaries gbOpen Costa Rica ADM1 map (CC BY 4.0; https://www.geoboundaries.org/) is downloaded and SHA-256 verified at build time, then embedded in the APK. No network map API is used on the kiosk. Province/stop data uses the published shuttle route stops, with normalized Arenal / La Fortuna alias and manual province assignments. Province filters show only known stops; unlisted locations can request a quote. Published route prices remain estimates. Private transfer requests accept arbitrary origin and destination and use no fixed price. Both quote types use the existing reservation API with quotation:true and estimated_usd:null, keeping the required contact and reception-assistance fields.

## v1.3.0 — Brand and session screensaver
Original website favicon public/img/tortuga.png is used for the kiosk header and Android launcher (identical Git blob), and the public HTTPS image URL in both HTML emails. Some email clients block remote images, so the text brand and alt label remain. The full-screen frog animation begins on app launch or session reset, follows a changing path across the screen and disappears on the first tap (which is consumed rather than activating controls beneath). It stays hidden during the session and returns after the existing three-minute idle reset or the explicit new-session action. Reduced-motion preferences slow the path and remove bouncing. Motion can help limit static pixel exposure but cannot repair burn-in.


## v1.3.1 — Match website tour ordering
Tour groups follow the website's shared tourOrigins and getAllTours ordering, first San Jose then Jaco. Six cards are initially visible per departure area (matching the website's three main and three preview cards); all six are selectable on the kiosk. View more reveals the next three without reordering. Search and departure filters preserve source order.


## v1.3.2 — Context-aware inactivity warning
Home is the default Tours catalog. With an empty cart, Home never displays the inactivity warning: after 180 seconds it quietly resets to the frog screensaver. Other categories/screens or a nonempty cart trigger the warning after 150 seconds, followed by reset at 180 seconds. Activity and navigation refresh the timer; it is suspended during submission and the screensaver. Manual new-session confirmation is unchanged.


## v1.3.3 — Red-eyed tree frog overlay
Use the approved pixel-art Agalychnis callidryas sprite, extracted from the third design with transparent background. Home stays visible behind a transparent full-screen input layer; no visible start text. The frog hops and rotates across the viewport, then the first tap dismisses the overlay without triggering a control underneath. The existing session-reset and privacy behavior is preserved. Reduced-motion mode slows movement and removes hop scaling. The overlay does not provide comprehensive burn-in protection because the underlying Home stays static.


## v1.3.4 — Full service photographs
Catalog cards use a consistent 16:10 image area with object-fit: contain and a light neutral background. Original portrait and landscape photographs remain fully visible without distortion; blank margins are intentional where aspect ratios differ. Detail galleries and cart thumbnails also use contain, and gallery navigation sits below the image instead of covering it. The decorative Home hero remains unchanged. All existing reservation and session behavior is preserved.


## v1.3.5 — Blurred photo margins
Catalog, detail gallery and cart share a ServicePhoto component. The original photograph remains fully visible with object-fit: contain; a decorative copy of the same image fills the available background using cover, blur and controlled opacity. No original images are changed. Gallery background follows the current photo. The cart retains its existing responsive thumbnail visibility. Background copies are hidden from assistive technologies; catalog images remain lazily loaded.


## v1.3.6 — Five-minute inactivity timeout
The idle timeout is now five minutes. Home with an empty cart returns silently to the frog overlay; other screens or a nonempty cart show the privacy warning at four minutes and thirty seconds, then reset at five minutes unless activity resumes. Manual reset, startup overlay, and submission protection remain unchanged.


## v1.3.7 — Wake on touch and swipe
The frog now disappears immediately on primary pointer contact, rather than waiting for a click. The overlay captures and consumes the wake-up gesture until release or cancellation, preventing accidental activation of underlying buttons. Touch-action is disabled only on the temporary overlay. Wheel input and keyboard activation also dismiss it. Subsequent gestures scroll and interact normally. Five-minute idle reset is unchanged.


## v1.3.8 — Optional Android Home app
MainActivity declares a separate MAIN/HOME/DEFAULT intent filter while retaining its normal LAUNCHER entry and package identity. An administrator can select Alsama Tours under Android Settings > Apps > Default apps > Home app. Android normally launches the selected Home after boot/unlock; OEM restrictions may vary. No forced default, boot receiver, device-owner enrollment or kiosk policy change. Before enabling native kiosk mode, verify reboot behavior and the administrator's ability to reach Settings and restore Quickstep. Debug signing caveat remains.


## v1.4.0 — Shared Cloudflare price database
See ../backend/prices/README.md. Fetches validated prices at app startup and every session reset; original rates remain as explicitly labeled fallback. WebView permits only the exact public price GET endpoint in addition to local assets. No customer data is shared with the price endpoint. The existing fee and discount calculations remain unchanged.
