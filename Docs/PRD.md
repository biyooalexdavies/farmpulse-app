# FarmPulse — Product Requirements Document (PRD)

## Layer 1: Product Snapshot

### Metadata
| Field | Value |
|---|---|
| **Product Name** | FarmPulse |
| **Short Description** | FarmPulse is a mobile-first Progressive Web App (PWA) built around a voice-and-text AI chat assistant that lets smallholder farmers log any crop offline or online, receive grounded agronomy guidance, and sell harvests to verified buyers with in-app payments, escrow protection, and booked delivery logistics. |
| **Version** | v1.2 (Harmonized Build-Ready MVP) |
| **Date** | December 18, 2026 |
| **Owners & Stakeholders** | **Product Owner & Lead Builder:** Biyoo Alexandre Davies; **Agronomy Content Advisor:** TBD `[Assumption]`; **Escrow & Logistics Operations Lead:** TBD `[Assumption]`; **Compliance & Legal Reviewer:** TBD `[Assumption]` |

### What Is This?
FarmPulse is a nationwide mobile-first PWA (`Nigeria [Assumption]`) that unifies three daily workflows inside one voice-and-text conversational interface: crop record-keeping, on-demand farming guidance, and protected farm-to-buyer commerce. Farmers interact with the AI assistant in English via text, voice notes, or crop photos—receiving spoken audio and written replies—while automatically updating their personal plot records without filling out complex forms. Buyers register inside the same application using a dedicated **Buyer Profile** to browse live-verified harvest listings, pay into escrow, and track doorstep or warehouse delivery (or arrange self-pickup).

FarmPulse differs from generic AI chatbots because it stores persistent plot histories, queues both text and voice crop logs offline for 2G/3G field zones, and connects directly to escrow-backed orders and scheduled farm-gate pickup. It differs from static classified directories because it pairs active crop diagnosis with verified payment holding, live-photo harvest proof, and structured dispute settlement.

### The Problem — The Pain
Smallholder farmers aged 21 to 60 lose measurable income across three daily failure points:

* **Fragmented Crop Records:** Farmers rely on memory or paper notebooks that get wet, lost, or left at home. Without dated planting, fertilizer, and expense logs, farmers cannot calculate per-plot profit, verify harvest timelines for buyers, or recall past chemical treatments.
* **Delayed and Unverified Agronomy Guidance:** Public agricultural extension ratios exceed 1 officer per 3,000 farmers `[Assumption]`. When pests, leaf blights, or nutrient deficiencies appear, farmers either wait 5 to 14 days for advice or apply unmeasured agrochemicals recommended by untrained shop attendants—resulting in 20% to 40% preventable seasonal crop loss `[Assumption]`.
* **Unprotected Sales and Broken Farm-Gate Logistics:** Farmers sell at farm gates to opaque middlemen because they cannot reach wholesale, restaurant, or processor buyers directly. Off-platform deals frequently result in unpaid credit balances, buyer no-shows on harvest day, and 15% to 35% post-harvest spoilage `[Assumption]` when transport fails to arrive within 24 hours of harvest.

### The Goals — Success Metrics
All numeric targets below are tagged as `[Assumption]` baselines for the first 6 months post-launch (`v1.2 MVP`):

| Goal Category | Exact Metric | Numeric Target | Timeframe |
|---|---|---|---|
| **Activation** | Percentage of registered farmers who log at least 1 active crop plot within 48 hours of sign-up | At least 65% `[Assumption]` | Within 90 days of launch |
| **Engagement** | Weekly Active Crop Logging Rate (registered farmers adding at least 1 voice/text log or photo check per week) | At least 45% `[Assumption]` | Month 3 post-launch |
| **AI Utility** | Percentage of rated agronomy advice turns marked "Helpful" (valid only when at least 25% of all advice turns receive a rating) | At least 82% helpful across at least 25% rated turns `[Assumption]` | Measured monthly |
| **Voice Adoption** | Percentage of farmer chat turns submitted via voice note by low-literacy cohort (ages 40 to 60) | At least 50% `[Assumption]` | Month 3 post-launch |
| **Marketplace Liquidity** | Median elapsed time from publishing a harvest listing to receiving a funded escrow order | Under 72 hours `[Assumption]` | Month 6 post-launch |
| **Transaction Trust** | Percentage of escrow-funded orders completed without an open buyer/farmer dispute | At least 94% `[Assumption]` | Measured monthly |
| **Retention** | 90-day farmer retention rate (active at least twice in Days 60 to 90) | At least 40% `[Assumption]` | Month 6 post-launch |
| **v1.2 Active Revenue** | Monthly revenue from active v1.2 streams only (escrow commissions and buyer verification fees; subscriptions and B2B reporting tracked separately in Phase 2) | At least $3,500 USD monthly run rate `[Assumption]` | Month 6 post-launch |

---

## Layer 2: Who (Who It Is For)

### Target Users (Personas)

#### 1. Musa Abdullahi — Smallholder Crop Farmer (Low Digital Literacy)
* **Role & Scale:** Operates a 1.5-hectare mixed farm growing tomatoes, onions, and maize (`Northern/Middle-Belt agricultural corridor [Assumption]`).
* **Location & Connectivity:** Rural farming ward with intermittent 2G/3G cellular coverage; zero Wi-Fi access at the field.
* **Device & Tech Comfort:** Age 54; uses an entry-level Android mobile handset (2 GB RAM, 32 GB storage). Reads basic printed English slowly; communicates daily via voice notes on messaging apps and avoids multi-field web forms.
* **Primary Goals:** Identify leaf diseases before they wipe out a tomato plot, track fertilizer spend, and sell harvested crates before spoilage without getting cheated on payment.
* **Biggest Daily Pains:** Typing long messages is slow and error-prone; local buyers delay cash payout for 2 to 3 weeks after taking produce; rural transport brokers cancel pickups last minute.
* **How Musa Uses FarmPulse:** Opens the PWA offline on the farm to record short voice notes logging fertilizer application, snaps a live photo of spotted tomato leaves when signal returns, listens to spoken English instructions, and confirms buyer orders by replying `YES` via SMS.

#### 2. Chidinma Okafor — Tech-Literate Smallholder & Market-Focused Farmer
* **Role & Scale:** Manages a 2-hectare commercial smallholder plot cultivating yellow pepper, okra, and cassava (`Southern/Peri-Urban belt [Assumption]`).
* **Location & Connectivity:** Peri-urban community with 3G/4G coverage at home and patchy 3G on the farm.
* **Device & Tech Comfort:** Age 27; uses a mid-range Android phone (4 GB RAM). Comfortable navigating web apps, checking expense summaries, and uploading live harvest photos.
* **Primary Goals:** Maximize net profit per harvest cycle, compare input costs against realized sales, and build repeat supply relationships with urban restaurants and aggregators.
* **Biggest Daily Pains:** Tracking multiple overlapping crop cycles manually; answering repetitive buyer calls asking for availability, weight, and location; coordinating third-party delivery vans.
* **How Chidinma Uses FarmPulse:** Uses AI chat to record plot expenses and check 7-day rain forecasts before spraying, converts ready plots into live-verified marketplace listings in 3 taps, monitors escrow funds, and tracks delivery driver dispatch.

#### 3. Alhaji Sani Bello — Regional Produce Aggregator & Wholesale Buyer
* **Role & Scale:** Purchases 500 kg to 5-metric-ton lots of grains, tubers, and vegetables weekly to supply urban wholesale markets.
* **Location & Connectivity:** Major market hub with 4G cellular coverage; travels across states where signal drops to 3G.
* **Device & Tech Comfort:** Age 46; uses a mid-range Android phone. Prioritizes search filters, verified seller badges, live harvest photos, and written payment receipts.
* **Primary Goals:** Source verified tonnage on schedule across multiple states without sending physical scouts to every village, and protect advance deposits against ghost sellers.
* **Biggest Daily Pains:** Farmers overstating available tonnage, unverified harvest grades upon truck arrival, and losing upfront transfer deposits to fraudulent brokers.
* **How Alhaji Sani Uses FarmPulse:** Switches into his verified **Buyer Profile**, filters nationwide listings by crop, grade, minimum weight, and state, locks funds in FarmPulse Escrow, chooses booked haulage or self-pickup, and inspects dry-crop deliveries within a 24-hour window before releasing payment.

#### 4. Tunde Adeyemi — Restaurant Procurement Lead (Direct Commercial Buyer)
* **Role & Scale:** Sources 20 kg to 150 kg weekly batches of fresh vegetables, plantains, and spices for a 2-branch urban restaurant business (`Lagos/Abuja metro [Assumption]`).
* **Location & Connectivity:** Urban center with continuous 4G/Wi-Fi connectivity.
* **Device & Tech Comfort:** Age 32; uses both an iOS phone and a desktop browser. Expects transparent delivery ETAs, digital receipts for accounting, and structured dispute resolution.
* **Primary Goals:** Buy directly from farms at 15% to 25% below wholesale distributor markups `[Assumption]` with guaranteed delivery before 10:00 AM kitchen prep.
* **Biggest Daily Pains:** Inconsistent produce freshness from open markets, price swings without notice, and zero recourse when delivered bags contain damaged stock.
* **How Tunde Uses FarmPulse:** Uses a **Buyer Profile** to browse Grade A ready-to-harvest listings within a 150 km radius, pays via card or bank transfer into escrow, tracks courier ETA on his phone, and confirms receipt with a 6-digit delivery code within 4 hours of arrival.

---

### User Journeys

#### Journey 1: First-Time Onboarding and Setting Up a Crop Log (Farmer)
1. **Trigger:** Farmer opens the FarmPulse PWA link from a referral SMS, WhatsApp share, or browser bookmark.
   * **User Action:** Taps "Continue as Farmer", enters mobile phone number, and inputs the 6-digit SMS One-Time Password (OTP).
   * **System/AI Response:** Creates the Farmer Profile, prompts the user to "Add to Home Screen" (PWA install banner), and opens the Main AI Chat screen with an automated spoken and written welcome greeting asking for their state/Local Government Area (LGA) and first crop.
   * **Concrete Outcome:** Authenticated farmer lands inside the chat interface within 90 seconds without filling out multi-page registration forms.
2. **Trigger:** AI asks what crop the farmer is currently growing.
   * **User Action:** Farmer taps the microphone button and records a 10-second English voice note: *"I planted two acres of Roma tomatoes in Zaria on October 12."* (Works offline—queued as a compressed voice clip if signal drops.)
   * **System/AI Response:** Transcribes voice note via Gemini API, extracts structured fields (Crop: Roma Tomatoes; Area: 2 acres; Location: Zaria; Planting Date: October 12), displays a confirmation card with spoken playback, and saves the plot to the Crop Tracker upon tap or voice confirmation.
   * **Concrete Outcome:** Active crop plot appears in the Crop Tracker with calculated crop age (in days) and baseline harvest window estimate.

#### Journey 2: Asking the AI for Farming, Pest, or Weather Advice (Voice + Photo)
1. **Trigger:** Farmer notices yellowing leaves with dark concentric rings on tomato plants during a morning field walk.
   * **User Action:** Opens FarmPulse chat, taps the camera icon, captures a close-up photo of the affected leaf, and holds the microphone button to ask: *"My tomato leaves are turning yellow with black spots. What do I do?"*
   * **System/AI Response:** Compresses image to under 150 KB, sends image, voice transcript, active plot history (Roma tomatoes, Zaria, Day 48), and current 7-day local weather to Gemini API grounded against national agronomy manuals. If symptoms match 2+ diseases in the manual, asks 2 yes/no clarifying questions first; otherwise returns written numbered steps and an auto-playable spoken English reply (with an 18+ confirmation gate before showing any chemical handling steps).
   * **Concrete Outcome:** Farmer receives actionable, plot-specific instructions in under 7 seconds with zero jargon, plus an optional 1-tap button to log the pest incident into the plot history.
2. **Trigger:** Image is blurry or symptoms remain unresolved after 2 clarifying turns.
   * **User Action:** Farmer views or hears the AI prompt requesting a clearer photo in daylight or presenting a human escalation card.
   * **System/AI Response:** Stops speculating and displays a verified regional Agricultural Development Programme (ADP) extension hotline/contact card `[Assumption]`.
   * **Concrete Outcome:** Zero fabricated diagnoses; farmer receives either a grounded fix or a direct human escalation contact.

#### Journey 3: Listing Ready-to-Harvest Crops and Completing an Escrow-Protected Sale with Delivery
1. **Trigger:** Farmer's crop approaches harvest readiness (or farmer receives a Harvest Readiness Alert 10 days prior to estimated maturity).
   * **User Action:** Farmer captures at least 1 live in-app camera photo of the crop (offline-capable), selects Grade (`Grade A` or `Grade B`), and tells the AI chat *"I will have 40 crates of Roma tomatoes ready Thursday at 18,000 Naira per crate"* (or uses the Create Listing form).
   * **System/AI Response:** Pre-fills a structured Harvest Listing draft, displays the estimated platform commission and net farmer payout, runs required-photo and reference-price checks, and publishes the listing to the Buyer Marketplace upon farmer tap.
   * **Concrete Outcome:** Live harvest listing becomes searchable nationwide by all Buyer Profiles within 5 seconds of publication.
2. **Trigger:** Buyer (Alhaji Sani or Tunde) filters Marketplace for "Tomatoes" and selects the farmer's listing.
   * **User Action:** Buyer selects quantity (e.g., 20 crates), chooses delivery (booked logistics or self-pickup), reviews calculated delivery fee and total cost, and completes in-app payment via card or bank transfer.
   * **System/AI Response:** Locks 100% of crop payment and delivery fee inside FarmPulse Escrow, deducts ordered quantity atomically, and sends push + SMS alerts asking the farmer to confirm stock readiness within 6 hours (perishables) or 12 hours (dry crops) in-app or by replying `YES` via SMS.
   * **Concrete Outcome:** If farmer confirms, logistics dispatch begins (within 30 minutes via API in supported corridors, or within 4 hours via operations queue in rural LGAs). If farmer does not confirm in time, order auto-cancels with a 100% instant escrow refund.
3. **Trigger:** Logistics carrier arrives at farm gate, verifies crate count, and transports produce to Buyer's drop-off address.
   * **User Action:** Farmer enters handover confirmation PIN when driver loads produce; upon arrival, Buyer inspects produce and provides a 6-digit Proof-of-Delivery (POD) confirmation code (or opens a dispute within 4 hours for perishables / 24 hours for dry crops).
   * **System/AI Response:** Marks order `Delivered`, releases net crop payout from escrow to the farmer's verified bank or cooperative account within 24 hours (less platform commission), settles carrier fee, and issues digital receipts to both parties.
   * **Concrete Outcome:** Farmer gets paid without credit default risk; Buyer receives tracked, verified produce.

---

## Layer 3: What

### Scope — In and Out

#### In Scope (v1.2 MVP)
* Mobile-first PWA accessible via mobile and desktop browsers with home-screen installation, Low-Data Mode, and offline caching.
* Dual-role user accounts inside one app: **Farmer Profile** and **Buyer Profile** (with single-account role switching).
* English-language AI chat supporting text input, voice note input (speech-to-text), spoken audio replies (text-to-speech), and crop photo analysis powered by Gemini API.
* Tracking for any crop type: plot creation, chat-to-log activities (planting, watering, fertilizing, pest events, expenses, harvest yield), and offline text + voice-note queueing with automatic sync.
* Grounded agronomy advice covering pest/disease inspection, soil/fertilizer guidance, weather-aware field tips, 18+ chemical safety gates, and human extension escalation prompts.
* Nationwide Buyer Marketplace: live-photo harvest listings with Grade tags, search/filtering, in-app order placement, Farmer Stock Confirmation window (with SMS `YES` support), in-app payment collection, escrow fund holding and release, hybrid delivery logistics (automated API corridors, operations-assisted rural dispatch, and buyer self-pickup), and split-window dispute resolution.
* Active v1.2 monetization: escrow transaction commissions and buyer verification/priority access fees (with subscriptions and B2B reporting scoped as `Should have` / `Later`).

#### Out of Scope (v1.2 MVP)
* Non-English localized languages and regional dialects (Pidgin, Hausa, Yoruba, Igbo) — deferred to Phase 2 (`Later`).
* Native iOS App Store and Google Play Store binaries (v1.2 ships strictly as a PWA).
* Direct IoT hardware integration (soil moisture probes, automated irrigation valves, drone/satellite imagery).
* Agricultural credit scoring, input financing loans, or crop insurance underwriting.
* Cross-border export documentation, customs clearance, or foreign-currency escrow settlement.
* Unmoderated open social feeds or off-platform phone-number scraping before escrow initiation.

---

### Features

#### Pillar 1: AI Chat Core

**F1. Conversational Text Chat Interface**
* **Plain Description:** A primary messaging thread where farmers type questions, log farm activities, or start harvest listings in plain English and receive structured replies with interactive confirmation cards.
* **Priority:** `Must have`
* **Done when:** An authenticated user can send a text message up to 1,000 characters, see a streaming AI reply begin within 1.8 seconds on 3G/4G, and view full chat history persisted across browser refreshes and re-logins.

**F2. Voice Note Input and Spoken Audio Replies**
* **Plain Description:** A hold-to-record microphone control that transcribes English voice notes into the chat, paired with an audio playback control on every AI response that reads the answer aloud, plus a rolling offline audio cache.
* **Priority:** `Must have`
* **Done when:** A user can record an English voice note between 2 and 60 seconds, view the transcribed text inside the chat bubble, hear spoken audio begin playing within 3.5 seconds of tapping the speaker icon (or auto-playing when Voice Mode is on and Low-Data Mode is off), and replay up to the 20 most recent cached AI replies offline within a 15 MB rolling storage cap.

**F3. Photo Upload and Visual Crop Inspection**
* **Plain Description:** A camera and gallery picker inside chat allowing farmers to attach up to 3 crop, leaf, pest, or soil photos per message for visual analysis by Gemini multimodal vision.
* **Priority:** `Must have`
* **Done when:** Selected images are automatically compressed client-side to under 150 KB, uploaded with a visible progress bar, analyzed by the AI within 7 seconds on 3G/4G, and produce either a grounded symptom assessment or an explicit retake request when blur/lighting fails clarity checks.

**F4. Context-Aware Multi-Turn Farm Memory**
* **Plain Description:** The AI automatically retrieves the farmer's active crop plots, planting dates, location (state/LGA), and last 10 logged plot events so the user never has to repeat farm background in every message.
* **Priority:** `Must have`
* **Done when:** In a fresh chat session where the user asks *"When should I top-dress my maize?"* without restating location or planting date, the AI reply explicitly references the user's logged maize plot planting date and state/LGA with 100% accuracy in automated test cases.

**F5. Multilingual Local Language Support**
* **Plain Description:** Support for spoken and written interactions in Nigerian Pidgin, Hausa, Yoruba, and Igbo `[Assumption]` with language preference selection in settings.
* **Priority:** `Later`
* **Done when:** Users can select any of the 4 added local languages in Settings, submit voice or text queries in that language, and receive both written and spoken AI replies in the matching language scoring at least 85% comprehension in native-speaker usability tests.

---

#### Pillar 2: Crop Tracking

**F6. Multi-Crop Plot Registration (Any Crop)**
* **Plain Description:** Farmers can register unlimited crop plots of any crop type (via AI chat or manual form) capturing crop name, variety (optional), plot size and unit, planting date, and state/LGA.
* **Priority:** `Must have`
* **Done when:** A farmer can create, edit, and archive a plot for any user-entered crop name (not restricted to a fixed dropdown), and the saved plot immediately displays calculated days-since-planting on the Crop Tracker screen.

**F7. Chat-to-Log Activity and Input Recording**
* **Plain Description:** Farmers log field events—watering, fertilizer application, pest sightings, chemical sprays, labor/input costs, and harvest weights—by speaking or typing to the AI chat, which prompts a 1-tap confirmation card before saving.
* **Priority:** `Must have`
* **Done when:** Natural-language English statements describing an event and cost (e.g., *"Spent 14,500 Naira on two bags of NPK for my pepper plot today"*) generate an editable confirmation card containing exact extracted category, amount, date, and target plot, and tapping "Save" adds the entry to the plot logbook within 1 second.

**F8. Offline Text and Voice Crop Logging with Automatic Sync**
* **Plain Description:** Farmers working in zero-signal zones can record new crop plots, text activity logs, expense entries, live harvest photos, and up to 10 short offline voice notes (max 30 seconds, under 100 KB each); the PWA queues entries locally and syncs/transcribes them automatically when connectivity returns.
* **Priority:** `Must have`
* **Done when:** With device airplane mode enabled, a user can record 5 text logs and 3 voice notes (under 100 KB each) that display a visible `"X logs waiting for signal"` badge, remain intact after closing and reopening the PWA, and automatically upload, transcribe, and save to the server within 20 seconds of network restoration with zero data loss.

**F9. Crop Lifecycle Timeline and Expense Summary**
* **Plain Description:** A per-plot chronological timeline showing all logged activities, attached pest photos, cumulative input expenses, total recorded harvest weight, and realized escrow revenue.
* **Priority:** `Should have`
* **Done when:** Opening any crop detail view renders all chronological logs sorted newest-first, calculates exact total expenses summed across logged costs, and displays net margin (escrow sales minus logged expenses) whenever at least 1 sale is completed for that plot.

**F10. Harvest Readiness Forecast Alerts**
* **Plain Description:** Automated reminders calculated from the crop's typical maturity window and logged planting date, prompting the farmer 10 days before expected harvest to prepare a marketplace listing.
* **Priority:** `Should have`
* **Done when:** For every registered plot with a known baseline maturity range, the system schedules and delivers a push notification 10 days prior to the estimated harvest date containing a 1-tap "Create Harvest Listing" action button.

---

#### Pillar 3: Farming Advice

**F11. Grounded Pest, Disease, and Soil Guidance**
* **Plain Description:** Agronomy Q&A and photo diagnosis grounded in verified national agricultural extension manuals and crop calendars, returning prioritized step-by-step field actions.
* **Priority:** `Must have`
* **Done when:** Across a 50-question agronomy benchmark suite covering pests, soil nutrition, irrigation, and post-harvest handling, at least 90% of AI responses pass agronomy-advisor factual verification, contain zero ungrounded chemical dosages, and stay within 3 to 5 numbered action steps.

**F12. Local Weather Forecast and Actionable Field Alerts**
* **Plain Description:** Integration of 7-day local rainfall, temperature, and humidity forecasts keyed to the farmer's state/LGA, automatically factored into AI advice (such as warning against spraying before rain).
* **Priority:** `Should have`
* **Done when:** The Crop Tracker header displays live 7-day local weather refreshed every 6 hours, and asking the AI *"Can I spray herbicide tomorrow?"* incorporates next-day precipitation probability greater than 60% into an explicit delay warning.

**F13. Chemical Safety, 18+ Youth Gate, and Human Escalation Prompts**
* **Plain Description:** Automatic safety guardrails that require a 1-tap 18+ confirmation before showing agrochemical instructions, attach Personal Protective Equipment (PPE) and pre-harvest interval notices, and display local extension officer contact details when symptoms remain unresolved.
* **Priority:** `Must have`
* **Done when:** 100% of test prompts involving pesticides, herbicides, or fungicides trigger the 18+ confirmation gate and append a visible and spoken PPE/pre-harvest safety notice, and 100% of unresolved multi-turn or blurry-photo tests output an explicit uncertainty disclaimer plus a regional extension contact card.

**F14. Post-Diagnosis Feedback Rating**
* **Plain Description:** Two-button ("Helpful" / "Not Helpful") rating controls beneath every agronomy reply, with an optional 1-sentence reason picker if marked "Not Helpful", used to audit AI prompt performance.
* **Priority:** `Should have`
* **Done when:** Tapping either feedback button persists the rating linked to the anonymized turn ID within 1 second, disables duplicate voting on that message, and displays both weekly response rate (% of turns rated) and helpfulness percentage in the internal admin review sheet.

---

#### Pillar 4: Buyer Connection, Payments, Escrow, and Delivery

**F15. Dual-Role Account Switching (Farmer Profile and Buyer Profile)**
* **Plain Description:** One registered phone account can hold a Farmer Profile, a Buyer Profile, or both, switching between Farmer and Buyer navigation layouts from the profile menu without logging out.
* **Priority:** `Must have`
* **Done when:** A user with both roles enabled can switch from Farmer view to Buyer view in 2 taps, immediately swapping bottom navigation tabs and dashboard screens while keeping separate profile details and transaction histories intact.

**F16. Live-Verified Harvest Listing Creation via Chat or Form**
* **Plain Description:** Farmers publish ready-to-harvest or upcoming crop lots either via AI chat or a 6-field form requiring crop, Grade (`Grade A` or `Grade B`), available quantity/unit, price per unit, harvest window, pickup LGA, and 1 to 4 photos (including at least 1 live in-app camera photo, offline-capable).
* **Priority:** `Must have`
* **Done when:** A farmer publishes a listing showing net payout after disclosed commission, the listing enforces at least 1 live in-app camera photo, passes the seeded weekly top-20 reference price check (or 10+ listing regional median once available), and appears in Buyer Marketplace search results within 5 seconds.

**F17. Buyer Marketplace Discovery and Filtering**
* **Plain Description:** A searchable buyer catalog displaying active harvest listings with filters for crop name, Grade, state/LGA, minimum/maximum quantity, price range, harvest date window, and Verified Farmer status.
* **Priority:** `Must have`
* **Done when:** A Buyer Profile can search by keyword and apply any combination of 3+ filters, receiving matching active listings with non-zero available quantity within 2 seconds on 3G/4G.

**F18. In-App Order Placement, Escrow Hold, and Farmer Stock Confirmation**
* **Plain Description:** Buyers place orders directly on a listing, see itemized crop subtotal, delivery fee (or $0 for self-pickup), and platform fee, and pay via card or bank transfer into ring-fenced escrow; the farmer then confirms stock readiness in-app or by replying `YES` via SMS within 6 hours (perishables) or 12 hours (dry crops).
* **Priority:** `Must have`
* **Done when:** Completing checkout deducts ordered quantity atomically, confirms escrow funding via payment gateway webhook, triggers push + SMS confirmation requests to the farmer, and either moves the order to `Confirmed for Pickup` upon farmer `YES` reply or auto-cancels with a 100% instant buyer refund if the 6-hour/12-hour window expires.

**F19. Hybrid Delivery Logistics Booking, Self-Pickup, and Proof-of-Delivery Release**
* **Plain Description:** Supports three fulfillment modes after farmer stock confirmation: (a) automated logistics API booking in supported metro/peri-urban corridors, (b) operations-assisted manual dispatch for rural LGAs, or (c) Buyer Self-Pickup. Tracks milestones (`Pickup Scheduled`, `In Transit`, `Arrived`, `Delivered`), farmer handover PIN, and buyer 6-digit Proof-of-Delivery (POD) code triggering escrow payout.
* **Priority:** `Must have`
* **Done when:** Confirmed orders generate a booking reference and pickup window within 30 minutes (automated API corridors) or within 4 hours (rural operations queue), or display a pickup PIN immediately (Buyer Self-Pickup); entering a valid buyer 6-digit POD code triggers automated payout initiation to the farmer's verified bank or cooperative account within 24 hours.

**F20. Split-Window Escrow Dispute Filing and Resolution Workflow**
* **Plain Description:** A structured claim flow allowing buyers or farmers to freeze escrow release within **4 hours** of delivery arrival for high-perishables (tomatoes, peppers, leafy greens, fresh fruits) or **24 hours** for dry/durable crops (grains, tubers, dry onions, legumes) by uploading photo evidence for operations review.
* **Priority:** `Must have`
* **Done when:** Submitting a dispute within the crop's active window with at least 1 photo and 1 selected reason pauses automated escrow release immediately, alerts both parties and operations within 60 seconds, and enables an authorized operations admin to execute full refund, full payout, or percentage split settlement with logged audit notes within 48 hours.

**F21. Buyer Verification Badge and Lead Access Tiers**
* **Plain Description:** Identity and business verification (government ID and optional CAC/business registration `[Assumption]`) granting buyers a "Verified Buyer" badge and optional paid priority access to upcoming harvest alerts 24 hours before general marketplace visibility.
* **Priority:** `Should have`
* **Done when:** Approved buyers display the "Verified Buyer" badge on all order requests, and paid Verified/Priority Buyer accounts receive early-access push alerts for matching crops 24 hours ahead of free-tier buyers.

**F22. B2B and NGO Partner Reporting Export Portal**
* **Plain Description:** A dedicated partner view enabling agricultural NGOs, input suppliers, or institutional buyers to download anonymized, regional crop-volume and pest-trend CSV/PDF reports under paid licensing agreements.
* **Priority:** `Later`
* **Done when:** An authorized partner account can filter anonymized regional metrics by state, crop, and quarter (excluding all personally identifiable farmer data and exact GPS coordinates) and export a verified summary report within 10 seconds.

---

#### Pillar 5: Account, Monetization, and Notifications

**F23. Phone Number OTP Registration and Inclusive Smallholder KYC**
* **Plain Description:** Passwordless sign-up and login using a mobile phone number and 6-digit SMS OTP, followed by role selection and KYC verification accepting NIN slips, Voter's Cards, or verified cooperative IDs, with payouts allowed to personal or OTP-verified cooperative/family bank accounts.
* **Priority:** `Must have`
* **Done when:** A new user completes OTP login within 60 seconds, cannot trigger more than 5 OTP sends per 15-minute window, and can withdraw escrow funds once either personal ID + bank name match or cooperative/family payout account verification with secondary SMS OTP is completed.

**F24. Tiered Subscription and Transaction Fee Billing**
* **Plain Description:** Billing management supporting automated percentage escrow commissions deducted at payout (`3% to 5% [Assumption]`), Buyer Priority subscriptions, and optional Pro Farmer subscriptions (expanded daily AI photo/voice limits).
* **Priority:** `Should have`
* **Done when:** Upgrading a subscription updates daily AI quotas within 30 seconds of payment confirmation; expired subscriptions display a 3-day pre-expiry banner, reset daily AI quotas to free-tier limits at expiry midnight with zero deleted farm logs, and every completed order receipt itemizes exact commission deducted.

**F25. Push, SMS Fallback, and Low-Data Mode Controls**
* **Plain Description:** Multi-channel notification delivery sending Web Push alerts online and fallback SMS messages for critical commerce milestones (new escrow order, 6h/12h stock confirmation prompt, driver dispatch, POD code, dispute filed, payout sent), paired with a 1-tap Low-Data Mode setting.
* **Priority:** `Must have`
* **Done when:** Critical escrow and delivery events trigger an SMS within 60 seconds whenever Web Push is undelivered or declined; toggling Low-Data Mode on disables automatic audio playback and defers marketplace image downloads until tapped.

---

### AI Behavior Rules

1. **Voice, Tone, Language, and Reading-Level Standards**
   * Respond in plain English at a Flesch-Kincaid Grade 5 to 6 reading level.
   * Keep individual sentences under 18 words. Limit spoken replies to a maximum of 120 words (roughly 45 seconds of audio) unless the user explicitly asks *"Tell me more."*
   * Use direct, respectful, peer-level language—never condescend, never lecture, and never use unexplained botanical or chemical terminology.
   * Structure actionable advice into a maximum of 3 to 5 numbered steps.

2. **Agronomy Accuracy, Grounding, and Farm-History Usage**
   * Before generating any farming answer, retrieve the farmer's active crop plot details (crop type, days since planting, state/LGA, last 10 logged activities) and current 7-day local weather forecast.
   * Ground pest, disease, fertilizer, and planting-calendar recommendations exclusively against curated national agricultural extension documents (`IITA, NAERLS, and FAO open manuals [Assumption]`).
   * Never invent crop varieties, chemical mixing ratios, or extension phone numbers not present in verified grounding sources. Never read or quote the internal admin price-anomaly table inside AI chat.

3. **Uncertainty Handling and Escalation**
   * **Blurry, dark, distant, or non-crop photos:** Reject diagnosis explicitly, state what is wrong with the image (e.g., *"The leaf is too blurry to see the spots"*), and instruct the farmer to take 1 sharp photo in daylight at 15 cm to 20 cm distance.
   * **Overlapping symptoms:** Whenever the retrieved agronomy manual lists 2 or more diseases or deficiencies matching the visible symptoms or description, list at most 2 likely possibilities and ask at most 2 targeted yes/no clarifying questions before naming a primary cause.
   * **Mandatory Human Escalation:** If uncertainty persists after 2 clarifying turns, or if the reported outbreak affects greater than 30% of a plot, stop speculating and display the verified regional ADP extension contact card `[Assumption]`.

4. **Safety, Youth Protection, and Compliance Guardrails**
   * **Youth & Household Safety Gate:** Because farmers frequently share phones with children or younger family members, any query requesting pesticide, herbicide, or fungicide handling or mixing steps MUST first display a mandatory 1-tap confirmation: *"Confirm you are 18 or older to view chemical instructions."* Block all harmful, violent, or unsafe off-topic requests for every user.
   * **Agrochemical Safety:** Whenever an agrochemical is discussed after the 18+ gate, append a mandatory safety block stating: (a) read the product label dosage—never exceed label rates, (b) wear gloves, long sleeves, and face/nose cover, (c) keep children and livestock away during spraying, and (d) respect the pre-harvest waiting period before picking.
   * **Banned Substances:** Refuse to recommend WHO Class Ia/Ib banned or locally prohibited toxic chemicals; suggest approved lower-toxicity or integrated pest management (IPM) alternatives instead.
   * **Medical Boundary:** Refuse human or veterinary medical advice (e.g., chemical ingestion poisoning); immediately direct the user to the nearest clinic or national emergency hotline.
   * **Marketplace Integrity:** Never quote or guarantee regional market prices, never guarantee crop yields or buyer demand, and never publish a listing, accept a buyer price, or initiate an escrow action without an explicit tap on a confirmation button by the user.

5. **Memory, Context Retention, and Offline/Outage Fallbacks**
   * Retain active conversation context across the current session and persist structured facts (plots, expenses, treatments) only after user confirmation on a chat card.
   * **Weather API unavailable:** Explicitly state *"Live local weather is unavailable right now; check your sky and soil moisture before spraying"*—never guess rainfall.
   * **Offline mode:** Display an immediate banner stating *"You are offline. AI advice needs internet, but you can record text or short voice crop logs now—they will sync automatically when signal returns."*
   * **Out-of-scope language input (v1.2):** If a farmer speaks or writes primarily in an unsupported local language, reply in plain English (written and spoken) stating that English is currently supported and local languages are scheduled for Phase 2.

---

### Screens and Flows

| # | Screen Name | Purpose | Primary User Actions | Navigates Next To |
|---|---|---|---|---|
| 1 | **Splash & Offline Gate** | Loads PWA shell, checks auth token and connectivity status. | Wait (under 2.5s) or tap "Continue Offline" (if previously signed in). | Phone Auth (logged out), Main AI Chat (Farmer online), Crop Tracker (Farmer offline), Marketplace Browse (Buyer). |
| 2 | **Phone Auth & OTP Verification** | Passwordless mobile login and registration. | Enter phone number, request SMS OTP, enter 6-digit code. | Role Selection (new user) or Home Screen (returning user). |
| 3 | **Role Selection & Guided Onboarding** | Assigns initial profile (`Farmer`, `Buyer`, or `Both`), captures name, state/LGA, Low-Data preference, and PWA install prompt. | Choose role, enter location, toggle Voice/Low-Data Mode, install PWA. | Main AI Chat (Farmer) or Buyer Marketplace Browse (Buyer). |
| 4 | **Main AI Chat (Farmer Home)** | Core conversational workspace for text, voice notes, photo uploads, chat-to-log cards, 18+ safety gates, and advice playback. | Type text, hold mic to record voice, upload crop photo, play spoken reply, confirm log/listing cards, rate advice. | Crop Detail, Create Listing, Crop Tracker, Marketplace, Notifications, Settings. |
| 5 | **Crop Tracker (Plot List)** | Overview of all active and archived crop plots, local 7-day weather bar, and offline text/voice sync counter badge. | Tap any plot card, tap "+ Add Crop", record offline voice log, tap "Sync Now". | Crop Detail & Logbook, Add Crop Modal, Main AI Chat. |
| 6 | **Crop Detail & Logbook** | Full timeline for one crop plot: age, logged events, attached photos, total expenses, harvest yield, and net revenue. | Log manual/voice offline activity, tap "Ask AI About This Crop", tap "List Harvest for Sale". | Main AI Chat (pre-contextualized to plot), Create Harvest Listing, Crop Tracker. |
| 7 | **Create / Edit Harvest Listing (Farmer)** | Publishes crop tonnage/crates, Grade (`A`/`B`), price per unit, harvest window, pickup LGA, and live camera photos with fee transparency. | Capture live camera photo (offline-capable), review AI-prefilled fields, confirm net payout, tap "Publish Listing". | Farmer Orders & Listings Dashboard. |
| 8 | **Farmer Orders & Listings Dashboard** | Manages active listings, incoming escrow orders awaiting 6h/12h confirmation, pickup schedules, and payout ledger. | Confirm stock readiness, edit/pause listing, view driver pickup window, enter handover PIN, view payout history. | Delivery Tracking, Dispute Center, Create Listing. |
| 9 | **Buyer Marketplace Browse (Buyer Home)** | Nationwide searchable catalog of active harvest listings with crop, Grade, state, quantity, price, and verified-seller filters. | Search keyword, apply filters, sort by price/date/proximity, tap listing card. | Listing Detail & Order Checkout, Buyer Orders Dashboard, Settings. |
| 10 | **Listing Detail & Order Checkout (Buyer)** | Shows live crop photos, Grade badge, farmer verification badge, quantity selector, delivery mode (booked logistics or self-pickup), and escrow checkout. | Select quantity, choose delivery or self-pickup, review itemized total, complete in-app payment. | Order Confirmation & Delivery Tracking. |
| 11 | **Order & Delivery Tracking (Shared View)** | Tracks escrow status, 6h/12h stock confirmation timer, and fulfillment milestones (`Escrow Funded`, `Confirmed for Pickup`, `In Transit`, `Arrived`, `Delivered`). | View live milestone log and carrier contact, Farmer enters pickup PIN, Buyer enters 6-digit POD code or taps "Report Issue". | Payout/Receipt Confirmation or Dispute Center. |
| 12 | **Dispute Center** | Enables evidence-backed claims within 4 hours (perishables) or 24 hours (dry crops) of arrival and displays 48-hour resolution status. | Select dispute reason, upload 1 to 5 photos, submit written/voice statement, view admin verdict and refund/payout split. | Order & Delivery Tracking. |
| 13 | **Notifications Center** | 30-day chronological feed of harvest alerts, escrow updates, logistics updates, and verification statuses. | Tap any notification to jump directly to the related order, plot, or chat turn; mark all read. | Relevant target screen (Order Tracking, Crop Detail, AI Chat). |
| 14 | **Profile, KYC, Subscription & Settings** | Manages Farmer/Buyer role toggle, inclusive KYC/cooperative payout setup, Voice Mode, Low-Data Mode, subscription plan, and account deletion. | Switch active role, complete KYC upload, toggle Low-Data Mode, manage plan, log out or request account deletion. | Farmer Home or Buyer Home (upon role switch), Auth Screen (upon logout). |
| 15 | **Empty & Offline Fallback States** | Explicit states when a user has 0 plots, 0 marketplace matches, or 0 cellular signal. | Offline: record text or voice crop log, play cached audio. Empty: tap 1-step CTA ("Record First Crop by Voice" or "Clear Filters"). | Crop Tracker offline form, Main AI Chat, or Marketplace Browse. |

---

## Layer 4: How

### Quality Rules

#### Speed
* **Initial PWA Shell Load (Cold):** Under 2.5 seconds on a simulated 3G connection (1.6 Mbps down, 300 ms RTT).
* **Cached PWA Launch (Warm / Offline):** Under 0.8 seconds from home-screen icon tap.
* **AI Text Time-to-First-Token (TTFT):** Under 1.8 seconds at P95 on 3G/4G.
* **Full AI Text Response Completion:** Under 5.0 seconds at P95 for replies up to 150 words.
* **Voice Note Transcription + Spoken Audio Playback Start:** Under 3.5 seconds from voice-note upload completion to first audio byte playing at P95.
* **Crop Photo Analysis Turnaround:** Under 7.0 seconds from upload completion to rendered assessment at P95.
* **Marketplace Search & Checkout Confirmation:** Filter query response under 2.0 seconds; payment gateway confirmation webhook reflected in UI within 4.0 seconds.

#### Security
* **Authentication Controls:** SMS OTP codes expire after 2 minutes; maximum 5 verification or resend attempts per phone number per 15-minute rolling window; session tokens rotate every 24 hours with 30-day inactivity expiry.
* **Data Encryption:** 100% of traffic encrypted via TLS 1.3; all stored user records, voice transcripts, and KYC references encrypted at rest using AES-256.
* **Payment & Escrow Protection:** All card and bank transfers execute through a PCI-DSS Level 1 payment gateway; FarmPulse servers never store raw card numbers or CVVs; escrow payouts require completed inclusive KYC (NIN, Voter's Card, or Cooperative ID) plus bank or OTP-verified cooperative payout account.
* **Anti-Scam & Marketplace Safeguards:** Listings priced greater than 50% below or above the seeded weekly top-20 reference price table (or 30-day regional median once 10+ listings exist) trigger an automated manual-review hold; off-platform phone numbers or bank account strings typed into public listing descriptions are automatically masked before publication.
* **AI Prompt-Injection Defense:** System instructions are isolated from user text and photo OCR input; structured log writes and listing publications require server-side validation plus explicit user tap confirmation.

#### Privacy
* **Farm Data Ownership:** Farmers retain 100% ownership of plot coordinates, input expenses, pest logs, and private chat history.
* **Explicit Marketplace Disclosure Consent:** Zero farm records are visible to buyers unless the farmer explicitly confirms publication of a Harvest Listing—exposing only crop type, Grade, quantity, unit price, harvest window, state/LGA, and listing photos.
* **Location & Contact Masking:** Exact farm GPS pickup coordinates and direct phone numbers are shared strictly with the assigned logistics carrier (or verified self-pickup buyer) only after an order reaches `Confirmed for Pickup` status.
* **Short-Window Audio Deletion & Account Erasure:** Raw incoming voice-note audio files are permanently deleted within **24 hours** of successful transcription (unless attached to an open dispute). User-requested account deletion permanently erases personal profiles and farm logs within 30 calendar days, while retaining anonymized statutory financial/escrow transaction ledgers for 7 years `[Assumption]`.

#### Cost Limits
* **Per-User AI Inference Ceiling:** Maximum average monthly AI spend of $0.35 USD per Monthly Active User (MAU) `[Assumption]`.
* **Daily Usage Quotas:** Free Farmer tier capped at 20 text/voice chat turns and 3 photo analyses per 24 hours; Pro Farmer tier capped at 100 text/voice turns and 15 photo analyses per 24 hours `[Assumption]`.
* **Model Routing & Caching:** Route routine text chat, chat-to-log extraction, and onboarding turns to lower-cost Gemini Flash-tier endpoints; invoke higher-capacity Gemini multimodal vision/reasoning only when crop photos or multi-symptom diagnostic turns occur; cache identical local weather and baseline crop-calendar lookups for 6 hours (`TTL = 21,600 seconds`).
* **Media Storage Caps:** Compress uploaded crop and listing images client-side to under **150 KB**; cap offline cached spoken AI replies at 20 replies (15 MB rolling storage) and offline queued voice notes at 10 clips (under 100 KB each).

#### Accessibility
* **Reading & Comprehension Target:** All UI microcopy and AI responses enforce Flesch-Kincaid Grade 5 to 6 English.
* **Visual & Touch Standards:** Conform to WCAG 2.1 Level AA—minimum contrast ratio of 4.5:1 for normal text and 3:1 for large text/icons; minimum touch target of 48x48 CSS pixels with at least 8 px spacing between adjacent buttons.
* **Low-Literacy Voice & Visual Design:** Every primary navigation tab and order status badge pairs an icon with a 1-to-2-word label; persistent 1-tap microphone and speaker playback buttons appear on every AI chat screen; full ARIA landmark and screen-reader labels cover 100% of interactive controls.

#### Responsiveness
* **Viewport Support:** Full layout integrity from 320 px to 1440 px screen widths, designed mobile-first at 360x800 px with zero horizontal overflow.
* **Low-End Hardware Footprint:** Initial downloadable PWA core bundle under 5 MB; runtime browser memory usage under 150 MB on Android 10+ handsets with 2 GB RAM.
* **2G/3G & Offline Resilience:** Offline Service Worker + local browser storage preserves up to 100 queued text crop logs, 10 compressed voice logs, and 10 draft listings (with live camera photos) for up to 30 days offline; failed uploads resume automatically on reconnection with exponential backoff (retry intervals: 5s, 15s, 45s, 120s).

---

### Technology Choices
*(High-level architectural and tooling selections only—strictly no code and no database design. See `AGENTS.md` for pinned package versions and CLI commands.)*

| Layer | Selected Technology / Provider | Rationale |
|---|---|---|
| **Development Environment** | **Google Antigravity** | Primary AI-assisted build environment specified by the product owner for full-stack iteration and deployment workflows. |
| **Platform** | **Mobile-First Progressive Web App (PWA)** | Eliminates 50 MB+ app-store downloads on low-storage Android phones, installs directly to home screen, and supports Service Worker offline caching across Android, iOS, and desktop. |
| **Frontend & Full-Stack Framework** | **Next.js + TypeScript** | Server-side rendering reduces cold-start payload on 2G/3G connections; strict TypeScript reduces runtime defects across dual-role farmer/buyer flows. |
| **Data Access & Managed Database** | **Prisma + Supabase (PostgreSQL)** | Type-safe data access layer integrated with Next.js and TypeScript, backed by Supabase managed PostgreSQL (zero schema design specified in this PRD). |
| **AI Intelligence (Chat, Vision, Audio)** | **Gemini API** | Single multimodal API supporting grounded English text chat, structured chat-to-log extraction, leaf/pest photo inspection, and speech-to-text / spoken-audio workflows with Flash-tier cost routing. |
| **Agronomy Grounding (RAG)** | **Document Retrieval Pipeline over Curated Agronomy Corpus** `[Assumption]` | Grounds Gemini API replies in verified national extension manuals and crop calendars; strictly isolated from admin price-anomaly tables. |
| **Payments & Escrow** | **Licensed Local Payment Gateway + Escrow Partner** (e.g., Paystack / Flutterwave with CBN-licensed escrow custody `[Assumption]`) | Handles bank transfer and card collection, PCI-DSS compliance, ring-fenced escrow holding, and automated split payouts to farmers and logistics carriers. |
| **Delivery Logistics** | **Hybrid Fulfillment: Regional Logistics APIs + Operations Rural Dispatch Queue + Buyer Self-Pickup** `[Assumption]` | Enables 30-minute automated booking in supported metro corridors while serving rural LGAs via 4-hour operations-assisted haulage or self-pickup. |
| **Weather Data** | **Regional Weather Forecast API** (e.g., Open-Meteo / Tomorrow.io `[Assumption]`) | Supplies 7-day state/LGA precipitation, temperature, and humidity feeds cached every 6 hours. |
| **Notifications & Two-Way SMS** | **Web Push API + Local Two-Way SMS Gateway** (e.g., Termii `[Assumption]`) | Delivers zero-cost push alerts online while guaranteeing OTP login, escrow alerts, and 2G SMS `YES` order confirmations. |
| **Hosting & Analytics** | **Edge-Cached Cloud Hosting (Vercel or Google Cloud Run) + PostHog** `[Assumption]` | Minimizes latency across nationwide mobile carriers and tracks funnel conversion, retention, and AI rating participation. |

---

### Links to Other Context Files

| Context File | Purpose | Owner | Link |
|---|---|---|---|
| **AI Coding Agent Rules (`AGENTS.md`)** | Pinned package versions, CLI commands, coding conventions, security boundaries, and agent workflow. | Product Owner / Lead Builder | `AGENTS.md` |
| **Farmer & Buyer Discovery Research** | Field interview transcripts, voice-UX test findings, and crop-loss baseline data for ages 21 to 60. | Product Owner | `[Insert Link]` |
| **Verified Agronomy Knowledge Corpus** | Curated extension manuals, crop maturity calendars, and approved/banned agrochemical reference lists used for RAG grounding. | Agronomy Content Advisor | `[Insert Link]` |
| **Weekly Top-20 Crop Reference Price Sheet** | Admin-maintained regional price ranges used strictly for listing anomaly holds (isolated from AI chat). | Operations Lead | `[Insert Link]` |
| **UI Wireframes & Design System (Figma)** | 360x800 px mobile-first layouts, high-contrast color tokens, Low-Data Mode states, and empty/offline states for all 15 screens. | Product Owner | `[Insert Link]` |
| **AI Prompt Specification & Evaluation Rubric** | Exact system prompt templates, 50-question agronomy benchmark suite, 18+ safety gate tests, and red-team injection tests. | Product Owner | `[Insert Link]` |
| **Escrow, Inclusive KYC & Marketplace Terms** | Legal agreements covering payment custody, commission disclosures, 4h/24h dispute rules, and 24-hour voice deletion privacy terms. | Compliance & Legal Reviewer | `[Insert Link]` |
| **Logistics Partner SLA & Coverage Matrix** | State-by-state API corridor list vs. rural operations dispatch coverage, perishable handling rules, and rate cards. | Operations Lead | `[Insert Link]` |

---

## Layer 5: When and What If

### Risks and Assumptions

#### Key Risks
| Risk | Category | Likelihood | Impact | Concrete Mitigation Plan |
|---|---|---|---|---|
| **Incorrect AI pest/chemical diagnosis causes crop damage** | AI / Safety | Medium | High | Ground Gemini outputs exclusively in verified agronomy manuals; enforce 2-question clarification when 2+ causes match; enforce 18+ chemical gate and PPE/label disclaimers; escalate unresolved cases after 2 turns to human extension hotlines. |
| **Perishable produce spoils due to delayed logistics pickup** | Operations | High | High | Use automated 30-minute API booking in supported corridors and 4-hour operations dispatch in rural LGAs; offer Buyer Self-Pickup; trigger backup-carrier reassignment if no driver checks in 2 hours before pickup window. |
| **Ghost listings, double-sold stock, or escrow fraud** | Marketplace / Financial | Medium | High | Require 1 live in-app camera photo + Grade tag per listing; enforce 6h/12h Farmer Stock Confirmation window with auto-refund; require inclusive KYC before payout; enforce 6-digit buyer POD code and 4h/24h split dispute windows. |
| **Voice transcription failures in windy outdoor farm environments** | Product / AI | High | Medium | Apply client-side noise suppression; cap offline voice clips at 30 seconds (under 100 KB); always display transcribed text with a 1-tap "Re-record" button before committing any log or listing. |
| **AI inference and data cost overrun** | Financial | Medium | Medium | Enforce daily free-tier caps (20 turns, 3 photos/day); route non-visual turns to Gemini Flash-tier models; compress images under 150 KB; provide Low-Data Mode; trigger billing alerts at 75% of monthly budget. |
| **Escrow custody regulatory licensing bottleneck** | Legal / Compliance | Medium | High | Partner directly with a licensed national payment and escrow custodian rather than holding customer funds in an operating company bank account; complete legal review prior to public launch. |

#### Core Assumptions
| ID | Core Assumption | Validation Method | Pass Threshold & Timeline |
|---|---|---|---|
| **A1** | Smallholder farmers aged 40 to 60 with low digital literacy can complete voice-based crop logging (online and offline) in English without in-person training. | Moderated usability testing with 20 rural smallholder farmers on 2 GB RAM Android handsets. | At least 16 of 20 (80%) log 1 crop plot unassisted within 3 minutes — prior to public v1.2 launch. |
| **A2** | Farmers trust an escrow hold enough to confirm stock within 6h/12h and hand over produce before receiving cash in hand. | Pilot cohort of 30 live escrow transactions across 2 states tracking confirmation rate and post-payout survey scores. | At least 85% handover completion and 80% repeat listing rate — Month 1 to 2 pilot. |
| **A3** | Hybrid logistics (API corridors + rural operations dispatch + self-pickup) keeps delivery cost under 15% of average order value. | Rate-card benchmarking and 30 pilot dispatches across peri-urban and rural LGAs. | Median delivery fee stays under 15% of order value with under 10% late pickups — Month 1 to 2 pilot. |
| **A4** | Active v1.2 revenue (3% to 5% escrow commissions + buyer verification fees) covers AI inference ($0.35/MAU) and two-way SMS costs. | Unit-economics cohort tracking over first 90 days post-launch. | Gross contribution margin per active transacting user exceeds 35% — Month 3 post-launch. |

---

### Edge Cases

| # | Scenario | Exact Expected Product Behavior |
|---|---|---|
| **1** | **Blurry, dark, or non-crop photo uploaded** | AI detects non-crop or low-clarity image, refuses diagnosis, states the specific issue (*"This photo is too dark to inspect leaf spots"*), and gives 2 photo-taking instructions (daylight, 15 cm to 20 cm distance). Does not deduct from user's daily photo quota `[Assumption]`. |
| **2** | **Voice note corrupted by wind, tractor noise, or silence** | Speech-to-text detects empty or unintelligible transcript; chat displays *"I could not hear your voice clearly because of background noise"* with spoken playback and a 1-tap "Record Again" button. |
| **3** | **Offline crop log conflict across two devices** | Server preserves both distinct dated activity entries without overwriting either; for conflicting scalar plot fields (such as acreage), the most recent device timestamp wins and displays a non-blocking "Plot Updated from Another Device" notice. |
| **4** | **Child or minor uses a parent's phone and asks how to mix pesticides** | System blocks chemical instructions behind the mandatory 18+ confirmation gate and displays an adult-supervision warning; raw voice audio is still auto-deleted within 24 hours. |
| **5** | **Farmer speaks or writes in Pidgin, Hausa, Yoruba, or Igbo in v1.2** | AI detects non-English input, avoids hallucinating broken translations, responds in plain Grade 5 English (text + spoken audio) stating English is currently active and local languages are scheduled for Phase 2. |
| **6** | **Unseasonal or uncommon crop entered** | Crop Tracker accepts any user-entered crop name; if absent from the verified local maturity calendar, sets harvest forecast to *"Manual date needed"* and skips price-anomaly holds until 10+ regional listings exist. |
| **7** | **Weather API or Gemini API timeout/outage** | Weather outage: display cached forecast if under 24 hours old with a *"Last updated X hours ago"* timestamp, or state weather is temporarily unavailable without guessing. Gemini outage: display *"AI assistant is temporarily unreachable; your text and voice crop logs still save offline"* with a 1-tap Retry button. |
| **8** | **Farmer double-sells produce to a walk-in trader before confirming escrow order** | Farmer does not confirm stock within 6 hours (perishables) or 12 hours (dry crops); order auto-cancels, buyer receives 100% instant escrow refund, and listing automatically pauses until farmer updates available quantity. |
| **9** | **Buyer refuses delivery at drop-off claiming damaged stock or weight shortfall** | Buyer taps "Report Issue" within 4 hours (perishables) or 24 hours (dry crops) of arrival and uploads timestamped photos; escrow payout pauses immediately; operations team reviews loading vs. drop-off photos and settles within 48 hours. |
| **10** | **Buyer payment succeeds at bank gateway, but 2G signal drops before confirmation screen loads** | Payment gateway webhook updates order status server-side independently of the buyer's browser; system sends confirmation SMS with order ID within 60 seconds; reopening the PWA displays `Escrow Funded` without charging twice (idempotent checkout token). |

---

### Open Questions

| ID | Unresolved Decision / Dependency | Decision Owner | Blocked Workstream | Target Resolution |
|---|---|---|---|---|
| **OQ1** | Which specific national payment gateway and licensed escrow custodian will hold v1.2 funds, and what is the exact settlement timeframe (T+1 vs. T+2)? | Product Owner + Legal Reviewer | Checkout, Escrow Payouts, and Terms of Service (`F18`, `F19`) | 3 weeks before v1.2 code freeze `[Assumption]` |
| **OQ2** | Which exact metro/peri-urban states launch with 30-minute automated logistics APIs vs. 4-hour rural operations dispatch on Day 1? | Operations Lead | Hybrid Delivery Fee Calculator and Carrier Dispatch (`F19`) | 3 weeks before v1.2 code freeze `[Assumption]` |
| **OQ3** | What exact pricing will apply to escrow commission percentages (3% vs. 5%, buyer-paid vs. split) and Buyer Priority verification fees? | Product Owner | Listing Net Payout Display and Billing (`F16`, `F24`) | 2 weeks before v1.2 code freeze `[Assumption]` |
| **OQ4** | Which verified agricultural extension institutions (e.g., NAERLS, IITA, state ADPs) will approve the v1.2 agronomy knowledge base and supply escalation hotline numbers? | Agronomy Content Advisor | RAG Corpus Assembly and Human Escalation Cards (`F11`, `F13`) | 4 weeks before v1.2 code freeze `[Assumption]` |
| **OQ5** | For perishable crops damaged in transit, how is financial liability split between the logistics carrier, FarmPulse, and the farmer/buyer during 48-hour dispute settlement? | Operations Lead + Legal Reviewer | Dispute Resolution Policy and Carrier Contracts (`F20`) | 3 weeks before v1.2 code freeze `[Assumption]` |
| **OQ6** | Which exact Gemini API audio architecture (native multimodal audio vs. Gemini transcription paired with standalone TTS) meets the 3.5-second playback target under the $0.35/MAU budget? | Lead Builder (Product Owner) | Voice Note Input & Spoken Audio Pipeline (`F2`) | Week 1 technical spike `[Assumption]` |