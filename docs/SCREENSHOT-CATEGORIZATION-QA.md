# Screenshot-driven categorization and release delivery fix

## Findings
- Burger was genuinely missing: the dictionary only had Burger King. Added common item names across food, groceries, clothing and other categories. No silent recategorization of stored records.
- The live production `/js/categorize.js` was retrieved during diagnosis and contains PR9's joined-spacing matcher. This does not establish what an already-open Safari tab loaded when the screenshots were captured. Do not claim physical iPhone reproduction or that stale caching is definitively the screenshot's cause.
- Every input event previously cleared a known category until the IndexedDB learned-keyword lookup completed. Now a synchronous built-in suggestion renders immediately, with valid learned overrides applied when available. Revision guards still prevent old lookups changing newer descriptions. A failed lookup retains the built-in suggestion.
- A 300ms artificial slider busy period after the entry was already saved could ignore a quickly entered second expense. Removed the artificial wait; the in-flight persistence guard remains.

## Release delivery
Build 11 versions all CSS/JS requests and precached assets (`?v=11`), uses SW cache v11, and bypasses browser HTTP caching during SW installation/revalidation. Runtime offline fallback uses this release's cache rather than any older cache. HTML, scripts, styles and version metadata request revalidation via Vercel headers. Update headers do not clear IndexedDB or browser data.

Settings displays the running build and offers Check for app updates. Fetches version.json without offline fallback so offline results do not falsely claim current. Reload is explicit and refused while Quick Add is saving or has an amount/description draft. No automatic reload, data deletion or key reset. Existing tabs must reload/reopen after deployment to use new code; a worker update alone cannot replace already-executed JavaScript. Version identifiers must be bumped together in app.js, index.html, sw.js and version.json for future releases.

## Verification
- Syntax checks passed.
- All 61 Chromium browser tests and all 7 server tests passed.
- New tests reproduce typing/saving Burger, Vadapav, Vada pav, VADAPAV and everyday terms individually, verify persistence/reload, immediate known-term detection with a pending DB lookup, running-build/asset consistency, newer-version and offline statuses, draft protection, offline matching and isolation from a stale unversioned dictionary cache while preserving real IndexedDB records.
- Existing tests cover all pages/themes/narrow/landscape nav clearance, edit/delete totals, source cascade deletion, backup validation, subscription cycles and matching, slider cancellation/keyboard/duplicates, onboarding, persistence, encrypted inbox and offline reload.

Not physically verified on Safari/iPhone or verified as deployed production behavior. Unknown unlisted phrases still require explicit selection and can be learned. No system can promise perfect categorization of every ambiguous description. Existing learned category choices remain authoritative.
