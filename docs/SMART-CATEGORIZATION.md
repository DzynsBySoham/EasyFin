# Local smart expense dictionary

Expanded from the original six-category dictionary to the requested taxonomy. No remote AI/API or merchant data upload. Existing records are not recategorized or migrated. Existing learned mappings retain priority.

## Compatibility
Original IDs `food`, `travel`, `shopping`, `movies`, `subscriptions`, `gifts` remain valid for records, backups and inbox validation. `travel` displays Travel; new cinema matches use Entertainment, while old Movies records remain Movies. Shopping and Gifts remain distinct categories rather than an ambiguous combined bucket. Nineteen additional category IDs are available in Quick Add selection, record editing, expense filters and dashboard breakdowns, for 25 total including legacy Movies. Backups remain schemaVersion 1 because the data structure is unchanged; older deployed clients may reject unknown category IDs, so update both paired clients before transferring new categories.

## Matching
- Case-insensitive whole-phrase matching; punctuation, apostrophe variants, separators and ampersands normalized for dictionary matching. E.g. McDonald’s, H&M, Wow! Momo, Cult.fit.
- Longest matching phrase wins after explicit context rules; short keywords cannot match inside unrelated words (cab does not match cabinet).
- Learned valid categories use exact then longest whole-phrase matching and always override built-ins. Original normalization of stored keys is unchanged.
- Unknown descriptions still require manual selection: Miscellaneous is an explicit dictionary category, not a silent fallback.

## Intentional overlap decisions
- Cafe/restaurant/Starbucks/Barbeque Nation default to Food; social outing context (friends, meetup, date night, party, group dinner) selects Socialising.
- Nykaa/Sephora/Tira/Purplle default Beauty; shampoo/sunscreen/skincare context selects Personal Care.
- Prepared Poha defaults Food; grocery/kirana/packet/kg context selects Groceries.
- Keyboard defaults Electronics; musical/piano context selects Hobbies.
- Flowers default Gifts; pooja/temple context selects Donations & Religious.
- MakeMyTrip defaults Travel & Stay; flight/train/bus ticket context selects Travelling unless hotel/stay/resort/holiday is also present.
- Listed shorthand auto-categorizes on its own: Local/BEST and listed Mumbai station names → Travel; More → Groceries; W → Clothes; PT → Fitness. Specific product/merchant phrases still override shorthand (Dadar cafe → Food; local vegetables → Groceries). This follows the revised requirement for automatic standalone defaults rather than manual selection. Whole-word boundaries remain enforced.
- Shopping platforms default Shopping; longer product/service phrases override (Amazon Electronics, Amazon Prime). No broad `apple`, `store`, `ticket` or `membership` substring catch-all.

## Verification
Syntax checks, 7 server tests and all 52 Chromium browser tests pass. New tests exercise representative merchants/products across every category, ambiguous contexts, punctuation, false-positive boundaries, learned overrides, every built-in phrase's recognizability, Quick Add saving, filters, record editing, backup validation, reload and legacy Movies preservation. Existing narrow-layout/all-page nav-clearance tests pass with the expanded categories. Service-worker cache v8.

Also fixed an initialization timing race uncovered during regression: a focused Quick Add launch must never display delayed onboarding if the user exits Quick Add while initialization is still finishing.

Not physically verified on iPhone; not deployed to production as part of local verification. Deterministic phrase/context rules are not full natural-language understanding; ambiguous descriptions can be manually corrected and remembered.

## Automatic shorthand correction
The initial version deliberately left Local/station names/More/W/PT unclassified without context. This was contrary to the clarified interaction requirement. These now auto-select their default category as soon as typed, without opening a picker. No existing records or learned choices are deleted. Unknown, unlisted phrases still use manual selection. Cache version v9 ensures the corrected engine is included in the next successful service-worker update. Tests now exercise actual typing and save/reload for `local`, all listed shorthand, and the input detection function for every built-in phrase.

## Case and spacing equivalence
Matching now ignores internal spaces as well as case: `vadapav`, `vada pav`, `VADAPAV`, repeated-space and separator variants all select Food. This applies to every built-in phrase, contextual matching and learned keyword overrides, without changing the stored description or stored keyword keys. Outer token boundaries are still required (`cabinet` does not match `cab`, `steamroller` does not match `steam`). This is spelling-equivalent matching, not typo correction or arbitrary substring detection. Cached matching patterns avoid rebuilding regular expressions per keystroke; cache size is bounded. Service-worker cache v10.

Verification for this update: syntax checks, all 56 Chromium browser tests and all 7 server tests passed. Tests compare uppercase, joined and repeated-space variants for every dictionary phrase, exercise actual typing/automatic save with VADAPAV, verify user-learned spacing overrides, and reject unrelated substring lookalikes. Physical iPhone and production verification remain outstanding.
