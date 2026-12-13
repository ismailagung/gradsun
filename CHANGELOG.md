# Changelog

## [1.2.0](https://github.com/ismailagung/gradsun/compare/gradsun-v1.1.1...gradsun-v1.2.0) (2026-12-13)

### Added

* Add CMS-managed Frequently Asked Questions (FAQ) section (`HomeFaqSection`) on the public home page below Testimonials with 8 default Indonesian/English fallback items and reorderable CMS editor in `CmsHomeEditor` ([#187](https://github.com/ismailagung/gradsun/issues/187), [#188](https://github.com/ismailagung/gradsun/pull/188))
* Add Admin Finance Recap dashboard (`/admin/finance`) with period summaries, booking revenue breakdown, and Excel/PDF export ([#189](https://github.com/ismailagung/gradsun/issues/189), [#190](https://github.com/ismailagung/gradsun/pull/190))
* Add own profile name and email update flow (`UpdateOwnProfileUseCase`) integrated into `/admin/password` ([#189](https://github.com/ismailagung/gradsun/issues/189), [#190](https://github.com/ismailagung/gradsun/pull/190))
* Add public gallery category filter bar (`GalleryFilterableShowcase`) on `/gallery` ([#189](https://github.com/ismailagung/gradsun/issues/189), [#190](https://github.com/ismailagung/gradsun/pull/190))

### Changed & Fixed

* Scale CMS `LivePreviewFrame` proportionally at native viewport widths (`1280px` desktop / `390px` mobile) and switch `SidebarInset` to `overflow-x-clip` so sticky preview and admin headers work reliably across all CMS editors ([#187](https://github.com/ismailagung/gradsun/issues/187), [#188](https://github.com/ismailagung/gradsun/pull/188))
* Polish mobile navigation docks, admin profile menu, and responsive admin managers ([#189](https://github.com/ismailagung/gradsun/issues/189), [#190](https://github.com/ismailagung/gradsun/pull/190))

## [1.1.1](https://github.com/ismailagung/gradsun/compare/gradsun-v1.1.0...gradsun-v1.1.1) (2026-12-08)

### Added

* Highlight bank account numbers with 1-click digits-only copy (`parseBankTransferDisplay`) on the Booking Confirmation dialog and Track Order payment modal ([#185](https://github.com/ismailagung/gradsun/issues/185))
* Add pending payment proof upload fallback (`PaymentProofUpload`) on `/track-order` for unpaid reservations ([#185](https://github.com/ismailagung/gradsun/issues/185))

### Changed & Fixed

* Localize remaining storefront navigation, admin sidebar labels, booking confirmation copy buttons, password security labels, testimonial moderation, and CMS/General Settings defaults to Bahasa Indonesia ([#182](https://github.com/ismailagung/gradsun/issues/182), [#183](https://github.com/ismailagung/gradsun/pull/183))
* Refactor `/invoice/[code]` (`InvoiceCard`) into a clean 1:1 printable/PDF document preview synced with live General Settings bank instructions (`bankTransferInstructions`) ([#185](https://github.com/ismailagung/gradsun/issues/185))
* Refine booking confirmation approval notification copy to reference WhatsApp only ([#185](https://github.com/ismailagung/gradsun/issues/185))

### Removed

* Remove redundant interactive QRIS, proof upload, and WhatsApp widgets from the `/invoice/[code]` document preview ([#185](https://github.com/ismailagung/gradsun/issues/185))
* Remove automated `release-please` workflow and manifest files in favor of controlled manual releases ([#185](https://github.com/ismailagung/gradsun/issues/185))

## [1.1.0](https://github.com/ismailagung/gradsun/compare/gradsun-v1.0.0...gradsun-v1.1.0) (2026-12-07)


### Features

* upgrade storefront UX, performance, QRIS download, global toasts, and live previews ([#181](https://github.com/ismailagung/gradsun/issues/181)) ([384bb4b](https://github.com/ismailagung/gradsun/commit/384bb4b7104c1414ca8ea457b400fafb1b1ebb3e))


### Documentation

* **changelog:** enrich v1.0.0 net-delta release notes with v0.7.0-v0.9.0 milestones ([#178](https://github.com/ismailagung/gradsun/issues/178)) ([b1ddc44](https://github.com/ismailagung/gradsun/commit/b1ddc44d10cae6ff394a26e54b5b597fba9e5380))

## [1.0.0](https://github.com/ismailagung/gradsun/compare/gradsun-v0.6.0...gradsun-v1.0.0) (2026-12-08)

### Added

* **v0.7.0 — Telegram Booking Alerts & Zero-Storage Proof Relay:**
  * Dispatch instant new-booking alerts to the admin Telegram group with automatic `migrate_to_chat_id` supergroup tracking ([#142](https://github.com/ismailagung/gradsun/issues/142), [#146](https://github.com/ismailagung/gradsun/issues/146), [#168](https://github.com/ismailagung/gradsun/issues/168))
  * Add zero-storage multipart payment-proof photo relay from the invoice page directly to admin Telegram ([#146](https://github.com/ismailagung/gradsun/issues/146), [#168](https://github.com/ismailagung/gradsun/issues/168))
* **v0.8.0 — Google Drive Final Delivery & Track Order Integration:**
  * Add optional `gdriveUrl` field on `Reservation` and admin delivery link workflow on order completion ([#144](https://github.com/ismailagung/gradsun/issues/144), [#148](https://github.com/ismailagung/gradsun/issues/148))
  * Render client Google Drive download CTA on `/track-order` with 1-click WhatsApp delivery share ([#148](https://github.com/ismailagung/gradsun/issues/148))
* **v0.9.0 — Admin Calendar, Blackout Dates & CMS Storefront Sync:**
  * Add studio blackout date settings, dedicated `/admin/calendar` schedule monitoring page with single/bulk unlock and manual reservations, and clickable storefront blackout reason tooltips ([#152](https://github.com/ismailagung/gradsun/issues/152))
  * Synchronize CMS packages showcase 1:1 with Master Packages, unify arched showcase cards, isolate CMS section saves, add Google Drive share CDN normalization with client-side image compression, single hero headline editor, interactive photo lightbox zoom/pan, and drag-and-drop list reordering ([#150](https://github.com/ismailagung/gradsun/issues/150), [#154](https://github.com/ismailagung/gradsun/issues/154), [#162](https://github.com/ismailagung/gradsun/issues/162))
  * Add per-package `codePrefix` and hierarchical order code generator `GS-<PREFIX>-<YEAR>-<RAND>` ([#156](https://github.com/ismailagung/gradsun/issues/156), [#158](https://github.com/ismailagung/gradsun/issues/158))
* **v1.0.0 — PDF Invoicing Engine, Testimonials, Localization & Auth Security:**
  * Build pure A4 PDF generator (`invoice-pdf.service.ts`) with studio letterhead logo and boxed financial breakdown table for DP Invoice, Admin Remaining Balance Invoice, Admin Full Settlement Receipt, and status-aware Track Order PDF downloads ([#168](https://github.com/ismailagung/gradsun/issues/168), [#170](https://github.com/ismailagung/gradsun/issues/170))
  * Launch `Testimonial` model, open public review form, and `/admin/content/testimonials` moderation workflow ([#164](https://github.com/ismailagung/gradsun/issues/164), [#166](https://github.com/ismailagung/gradsun/issues/166))
  * Add `HAPUS`-confirmed single and bulk deletion across bookings history and admin management tables ([#160](https://github.com/ismailagung/gradsun/issues/160))
  * Activate Better Auth `Session`/`Account`/`Verification` persistence, server session guards, role-based recovery-locked Superadmin + Admin accounts, and `/admin/password` management page with password visibility toggles ([#172](https://github.com/ismailagung/gradsun/issues/172), [#174](https://github.com/ismailagung/gradsun/issues/174))

### Changed & Fixed

* Switch default application locale to `id-ID` with standardized `Invoice` copy while preserving English Admin Sidebar navigation labels ([#168](https://github.com/ismailagung/gradsun/issues/168))
* Make booked time slots clickable to reveal reservation conflict notices (`Booked` / `Terpesan`), add click-to-copy Booking IDs in admin tables, widen booking detail dialogs, bind dynamic footer copyright years, and polish admin sidebar active route indicators ([#160](https://github.com/ismailagung/gradsun/issues/160), [#162](https://github.com/ismailagung/gradsun/issues/162), [#170](https://github.com/ismailagung/gradsun/issues/170))
* Finalize Roadmap & Milestone status across `v0.7.0`, `v0.8.0`, `v0.9.0`, and `v1.0.0` ([#138](https://github.com/ismailagung/gradsun/issues/138), [#140](https://github.com/ismailagung/gradsun/issues/140), [#176](https://github.com/ismailagung/gradsun/issues/176))

### Removed

* Remove redundant header `New Booking` action, package promotional ribbon banners, testimonial star/avatar circle placeholders, and development authentication bypass ([#154](https://github.com/ismailagung/gradsun/issues/154), [#160](https://github.com/ismailagung/gradsun/issues/160), [#166](https://github.com/ismailagung/gradsun/issues/166), [#174](https://github.com/ismailagung/gradsun/issues/174))

## [0.6.0](https://github.com/ismailagung/gradsun/compare/gradsun-v0.5.0...gradsun-v0.6.0) (2026-11-29)

### Features

* **reservations:** implement dynamic session slot availability check and prevent double-booking collisions ([#130](https://github.com/ismailagung/gradsun/issues/130))
* **reservations:** enforce mandatory client consent dialog for booking terms of service before reservation creation ([#130](https://github.com/ismailagung/gradsun/issues/130))
* **tracking:** implement 6-stage order lifecycle tracking service and UI on `/track-order` ([#130](https://github.com/ismailagung/gradsun/issues/130))
* **contact:** launch editorial `/contact` showcase page with social channels and centered card layout ([#131](https://github.com/ismailagung/gradsun/issues/131))
* **legal:** launch dynamic `/terms` page backed by General Settings CMS terms of service ([#131](https://github.com/ismailagung/gradsun/issues/131))
* **settings:** add granular show/hide toggles for WhatsApp, Instagram, TikTok, YouTube, Email, and Basecamp in General Settings CMS ([#131](https://github.com/ismailagung/gradsun/issues/131))
* **settings:** introduce General Settings module and decommission studios ([#128](https://github.com/ismailagung/gradsun/issues/128), [#129](https://github.com/ismailagung/gradsun/issues/129))
* **admin:** wire Admin Dashboard and Daily Callsheets to authentic Prisma relations ([#132](https://github.com/ismailagung/gradsun/issues/132))
* **admin:** wire Admin Gallery Manager directly to Prisma records ([#132](https://github.com/ismailagung/gradsun/issues/132))

### Bug Fixes

* **settings:** stabilize form input state transitions to eliminate React uncontrolled-to-controlled warnings ([#131](https://github.com/ismailagung/gradsun/issues/131))
* **admin:** purge fabricated mock reservations and customer directory fixtures ([#132](https://github.com/ismailagung/gradsun/issues/132))

### Miscellaneous Chores

* **governance:** enshrine decisive semver advisory and net-delta changelog hygiene in rules and SOPs ([#127](https://github.com/ismailagung/gradsun/issues/127))

## [0.5.0](https://github.com/ismailagung/gradsun/compare/gradsun-v0.4.0...gradsun-v0.5.0) (2026-11-27)


### Features

* **admin:** overhaul admin dashboard with operational metrics, action highlights, and modern sidebar ([#75](https://github.com/ismailagung/gradsun/issues/75), [#78](https://github.com/ismailagung/gradsun/issues/78), [#93](https://github.com/ismailagung/gradsun/issues/93), [#94](https://github.com/ismailagung/gradsun/issues/94), [#95](https://github.com/ismailagung/gradsun/issues/95), [#96](https://github.com/ismailagung/gradsun/issues/96))
* **admin-bookings:** implement admin reservation review, manual payment verification, and schedule locking use-cases ([#52](https://github.com/ismailagung/gradsun/issues/52))
* **auth:** integrate better-auth with RBAC protection, studio staff login, and dev bypass ([#58](https://github.com/ismailagung/gradsun/issues/58), [#88](https://github.com/ismailagung/gradsun/issues/88), [#91](https://github.com/ismailagung/gradsun/issues/91), [#92](https://github.com/ismailagung/gradsun/issues/92))
* **bookings:** consolidate booking row actions into dropdown with detailed info dialog, approval, rejection, and whatsapp ([#99](https://github.com/ismailagung/gradsun/issues/99), [#100](https://github.com/ismailagung/gradsun/issues/100))
* **branding:** display raw brand logo without circular container and show brand text ([#85](https://github.com/ismailagung/gradsun/issues/85), [#86](https://github.com/ismailagung/gradsun/issues/86), [#87](https://github.com/ismailagung/gradsun/issues/87), [#90](https://github.com/ismailagung/gradsun/issues/90))
* **callsheets:** implement daily photographer shoot callsheets and operational studio dashboard analytics ([#56](https://github.com/ismailagung/gradsun/issues/56))
* **cms:** auto-transcode and compress CMS uploaded images to WebP ([#109](https://github.com/ismailagung/gradsun/issues/109), [#110](https://github.com/ismailagung/gradsun/issues/110))
* **cms:** implement full Homepage CMS with Supabase persistence and live interactive preview ([#97](https://github.com/ismailagung/gradsun/issues/97), [#98](https://github.com/ismailagung/gradsun/issues/98), [#101](https://github.com/ismailagung/gradsun/issues/101), [#102](https://github.com/ismailagung/gradsun/issues/102), [#103](https://github.com/ismailagung/gradsun/issues/103), [#104](https://github.com/ismailagung/gradsun/issues/104), [#105](https://github.com/ismailagung/gradsun/issues/105), [#106](https://github.com/ismailagung/gradsun/issues/106), [#107](https://github.com/ismailagung/gradsun/issues/107), [#108](https://github.com/ismailagung/gradsun/issues/108))
* **cms:** implement Gallery Portfolio CMS with photo showcase CRUD and public live sync ([#111](https://github.com/ismailagung/gradsun/issues/111), [#112](https://github.com/ismailagung/gradsun/issues/112))
* **customers:** implement customer directory and lifetime value calculation repository slice ([#57](https://github.com/ismailagung/gradsun/issues/57))
* **galleries:** implement admin photo upload pipeline with automatic sharp webp resizing and watermark generation ([#54](https://github.com/ismailagung/gradsun/issues/54))
* **gallery:** rebrand portfolio identity to gallery across navigation and pages ([#66](https://github.com/ismailagung/gradsun/issues/66), [#68](https://github.com/ismailagung/gradsun/issues/68))
* **invoicing:** implement printable and downloadable digital invoice page with bank transfer instructions and whatsapp dispatch ([#51](https://github.com/ismailagung/gradsun/issues/51))
* **landing:** iterative visual polish and copy adjustments for landing page ([#61](https://github.com/ismailagung/gradsun/issues/61), [#62](https://github.com/ismailagung/gradsun/issues/62), [#64](https://github.com/ismailagung/gradsun/issues/64), [#81](https://github.com/ismailagung/gradsun/issues/81), [#82](https://github.com/ismailagung/gradsun/issues/82))
* **navigation:** add active route highlight indicator to public navbar ([#83](https://github.com/ismailagung/gradsun/issues/83), [#84](https://github.com/ismailagung/gradsun/issues/84))
* **navigation:** relocate studio admin link to footer and update terms copy ([#74](https://github.com/ismailagung/gradsun/issues/74))
* **notifications:** implement automated reminder cron jobs for upcoming sessions ([#59](https://github.com/ismailagung/gradsun/issues/59))
* **packages:** implement Master Packages and Presentation CMS with authentic Gradsun packages ([#114](https://github.com/ismailagung/gradsun/issues/114), [#122](https://github.com/ismailagung/gradsun/issues/122))
* **packages:** iterative visual polish, 24h time picker, and reservation summary ([#70](https://github.com/ismailagung/gradsun/issues/70))
* **proofing:** implement interactive client photo selection and order tracking portal ([#55](https://github.com/ismailagung/gradsun/issues/55))
* **reservations:** implement booking creation use-case, repository, and safe action with dynamic slot reservation ([#50](https://github.com/ismailagung/gradsun/issues/50))
* **schema:** isolate schema migration for comprehensive reservations, invoice records, and manual payment tracking ([#48](https://github.com/ismailagung/gradsun/issues/48))
* **schema:** isolate schema migration for photo galleries, proofing sessions, and client photo selections ([#53](https://github.com/ismailagung/gradsun/issues/53))
* **seo:** implement dynamic opengraph metadata, json-ld structured data, and sitemap for campus search visibility ([#60](https://github.com/ismailagung/gradsun/issues/60))
* **track-order:** comprehensive order tracking UI with status timeline, client details, and invoice download ([#72](https://github.com/ismailagung/gradsun/issues/72))


### Bug Fixes

* **home:** resolve hero card transparency and map tailwind v4 theme tokens ([#77](https://github.com/ismailagung/gradsun/issues/77))
* **theme:** restore neutral base palette and eliminate golden color shift ([#80](https://github.com/ismailagung/gradsun/issues/80))

## [0.4.0](https://github.com/najmialazhar/gradsun/compare/gradsun-v0.3.0...gradsun-v0.4.0) (2026-11-22)


### Features

* **database:** configure supabase pooled/direct urls and baseline schema ([#4](https://github.com/najmialazhar/gradsun/issues/4)) ([74a843f](https://github.com/najmialazhar/gradsun/commit/74a843fce22874e8f1b5ceeb0ba32702416b4f1d)), closes [#3](https://github.com/najmialazhar/gradsun/issues/3)
* **database:** define master data domain models and relations ([#21](https://github.com/najmialazhar/gradsun/issues/21)) ([f43975b](https://github.com/najmialazhar/gradsun/commit/f43975b797447445a302ba1a3261eaded4e84d6b)), closes [#12](https://github.com/najmialazhar/gradsun/issues/12)
* **governance:** implement ast guardrails and agents mandate ([#6](https://github.com/najmialazhar/gradsun/issues/6)) ([b81dcd3](https://github.com/najmialazhar/gradsun/commit/b81dcd38aff0037085febd72018452f1a4dd19f2)), closes [#5](https://github.com/najmialazhar/gradsun/issues/5)
* initial project setup ([efe61be](https://github.com/najmialazhar/gradsun/commit/efe61beda397ca0b72245541d9b925360e1e94ab))
* **packages:** implement packages domain slice with repository, use-cases, and safe actions ([#42](https://github.com/najmialazhar/gradsun/issues/42)) ([95ecfb1](https://github.com/najmialazhar/gradsun/commit/95ecfb1348b15df2cfa76e4e3da3a16ccce44401))
* **presentation:** add root layout, page, i18n dictionaries, and module structure ([#10](https://github.com/najmialazhar/gradsun/issues/10)) ([2523ff7](https://github.com/najmialazhar/gradsun/commit/2523ff7ba039b04404b766e84a5c68f38762677d)), closes [#9](https://github.com/najmialazhar/gradsun/issues/9)
* **reservations:** implement slot-calculator and pricing-calculator domain services ([#13](https://github.com/najmialazhar/gradsun/issues/13)) ([#25](https://github.com/najmialazhar/gradsun/issues/25)) ([bbb193b](https://github.com/najmialazhar/gradsun/commit/bbb193b7f747b20f270ea3f8b319a387717bba65))
* **seed:** implement realistic idempotent database seeders for commencement packages, add-ons, and studio rooms ([#47](https://github.com/najmialazhar/gradsun/issues/47)) ([ab5d547](https://github.com/najmialazhar/gradsun/commit/ab5d5476745581a823dd1d01caeceb8a118cecbc))
* **storage:** setup supabase s3 client and sharp webp watermarking pipeline ([#14](https://github.com/najmialazhar/gradsun/issues/14)) ([#26](https://github.com/najmialazhar/gradsun/issues/26)) ([e3a7d2f](https://github.com/najmialazhar/gradsun/commit/e3a7d2f46ef827c5ffdbac5394f71f196ff48df2))
* **studios:** implement studio rooms and blackout dates domain slice with repository and actions ([#46](https://github.com/najmialazhar/gradsun/issues/46)) ([f0ba7da](https://github.com/najmialazhar/gradsun/commit/f0ba7daf07a8bd7d629439223a315b909db1809b))
* **ui:** implement complete public and admin ui framework for [#23](https://github.com/najmialazhar/gradsun/issues/23) ([#24](https://github.com/najmialazhar/gradsun/issues/24)) ([1ec032d](https://github.com/najmialazhar/gradsun/commit/1ec032d34fe4b6bf52e4ec1ab6c1ace83fc192a3))
* **ui:** install core shadcn/ui radix-nova primitives in common components ([79c121b](https://github.com/najmialazhar/gradsun/commit/79c121b3ca0938b2429f079414555cc45a7a8427))


### Bug Fixes

* **ci:** lock swc helpers, add prisma generation, and configure ci env validation ([90ca122](https://github.com/najmialazhar/gradsun/commit/90ca122a1f2213310b29f737cfa2fd3c1b2b36e8))


### Documentation

* **architecture:** add diataxis suite, adrs, ci workflow, and agent skills ([#8](https://github.com/najmialazhar/gradsun/issues/8)) ([bd70a61](https://github.com/najmialazhar/gradsun/commit/bd70a61af5dde7aaa2924da3d125017b4b909be0)), closes [#7](https://github.com/najmialazhar/gradsun/issues/7)
* modernize root readme with architecture overview, tech stack, and quality gates ([d96faab](https://github.com/najmialazhar/gradsun/commit/d96faab2f1cb7c069b40c032cc5d374e74ff597e))


### Miscellaneous Chores

* **docs:** prune obsolete scaffolding blueprints and legacy audit notes ([a08e5ba](https://github.com/najmialazhar/gradsun/commit/a08e5bada2aa4aa30cabb9ea2280ceb19e8ec79c))
* **git:** refine gitignore with enterprise os, editor, and log exclusions ([f560597](https://github.com/najmialazhar/gradsun/commit/f5605979fa67f3adce232da1d3889a562c31e1c2))
* **governance:** enforce agent issue-first workflow, semver release advisory, and package rename to gradsun ([#44](https://github.com/najmialazhar/gradsun/issues/44)) ([7c784b7](https://github.com/najmialazhar/gradsun/commit/7c784b701333096650288fa01769cc6b113dd7b2))
* **governance:** setup semantic pr validation and release-please automation ([1424ef5](https://github.com/najmialazhar/gradsun/commit/1424ef52708ed064170de0e544a4b13f58b6b08c))
* **main:** release photo-reserve 0.2.0 ([#19](https://github.com/najmialazhar/gradsun/issues/19)) ([7a40441](https://github.com/najmialazhar/gradsun/commit/7a404413d0863dbf94349f3a01ab164dbb9f5f9b))
* **main:** release photo-reserve 0.3.0 ([#22](https://github.com/najmialazhar/gradsun/issues/22)) ([ec77194](https://github.com/najmialazhar/gradsun/commit/ec77194b5164c8db65a706c4ace9d60875253b9c))
* **toolchain:** bootstrap next.js 15 toolchain, env validation, and styling ([#2](https://github.com/najmialazhar/gradsun/issues/2)) ([ebfac41](https://github.com/najmialazhar/gradsun/commit/ebfac41002d250337eb8f8282fde371956df1fe9)), closes [#1](https://github.com/najmialazhar/gradsun/issues/1)
* **toolchain:** ignore legacy audit notes in biome linter ([c264297](https://github.com/najmialazhar/gradsun/commit/c264297bb8d60281049303125d5600eb0ff252c0))
* **toolchain:** prune default create-next-app boilerplate assets and unused svgs ([#41](https://github.com/najmialazhar/gradsun/issues/41)) ([81e3dd9](https://github.com/najmialazhar/gradsun/commit/81e3dd9012b9cafcf0fe2d16816d0c57cd8ca7ad))

## [0.3.0](https://github.com/najmialazhar/gradsun/compare/photo-reserve-v0.2.0...photo-reserve-v0.3.0) (2026-11-21)


### Features

* **database:** define master data domain models and relations ([#21](https://github.com/najmialazhar/gradsun/issues/21)) ([f43975b](https://github.com/najmialazhar/gradsun/commit/f43975b797447445a302ba1a3261eaded4e84d6b)), closes [#12](https://github.com/najmialazhar/gradsun/issues/12)
* **packages:** implement packages domain slice with repository, use-cases, and safe actions ([#42](https://github.com/najmialazhar/gradsun/issues/42)) ([95ecfb1](https://github.com/najmialazhar/gradsun/commit/95ecfb1348b15df2cfa76e4e3da3a16ccce44401))
* **reservations:** implement slot-calculator and pricing-calculator domain services ([#13](https://github.com/najmialazhar/gradsun/issues/13)) ([#25](https://github.com/najmialazhar/gradsun/issues/25)) ([bbb193b](https://github.com/najmialazhar/gradsun/commit/bbb193b7f747b20f270ea3f8b319a387717bba65))
* **storage:** setup supabase s3 client and sharp webp watermarking pipeline ([#14](https://github.com/najmialazhar/gradsun/issues/14)) ([#26](https://github.com/najmialazhar/gradsun/issues/26)) ([e3a7d2f](https://github.com/najmialazhar/gradsun/commit/e3a7d2f46ef827c5ffdbac5394f71f196ff48df2))
* **ui:** implement complete public and admin ui framework for [#23](https://github.com/najmialazhar/gradsun/issues/23) ([#24](https://github.com/najmialazhar/gradsun/issues/24)) ([1ec032d](https://github.com/najmialazhar/gradsun/commit/1ec032d34fe4b6bf52e4ec1ab6c1ace83fc192a3))


### Miscellaneous Chores

* **toolchain:** prune default create-next-app boilerplate assets and unused svgs ([#41](https://github.com/najmialazhar/gradsun/issues/41)) ([81e3dd9](https://github.com/najmialazhar/gradsun/commit/81e3dd9012b9cafcf0fe2d16816d0c57cd8ca7ad))

## [0.2.0](https://github.com/najmialazhar/gradsun/compare/photo-reserve-v0.1.0...photo-reserve-v0.2.0) (2026-11-18)


### Features

* **database:** configure supabase pooled/direct urls and baseline schema ([#4](https://github.com/najmialazhar/gradsun/issues/4)) ([74a843f](https://github.com/najmialazhar/gradsun/commit/74a843fce22874e8f1b5ceeb0ba32702416b4f1d)), closes [#3](https://github.com/najmialazhar/gradsun/issues/3)
* **governance:** implement ast guardrails and agents mandate ([#6](https://github.com/najmialazhar/gradsun/issues/6)) ([b81dcd3](https://github.com/najmialazhar/gradsun/commit/b81dcd38aff0037085febd72018452f1a4dd19f2)), closes [#5](https://github.com/najmialazhar/gradsun/issues/5)
* initial project setup ([efe61be](https://github.com/najmialazhar/gradsun/commit/efe61beda397ca0b72245541d9b925360e1e94ab))
* **presentation:** add root layout, page, i18n dictionaries, and module structure ([#10](https://github.com/najmialazhar/gradsun/issues/10)) ([2523ff7](https://github.com/najmialazhar/gradsun/commit/2523ff7ba039b04404b766e84a5c68f38762677d)), closes [#9](https://github.com/najmialazhar/gradsun/issues/9)
* **ui:** install core shadcn/ui radix-nova primitives in common components ([79c121b](https://github.com/najmialazhar/gradsun/commit/79c121b3ca0938b2429f079414555cc45a7a8427))


### Bug Fixes

* **ci:** lock swc helpers, add prisma generation, and configure ci env validation ([90ca122](https://github.com/najmialazhar/gradsun/commit/90ca122a1f2213310b29f737cfa2fd3c1b2b36e8))


### Documentation

* **architecture:** add diataxis suite, adrs, ci workflow, and agent skills ([#8](https://github.com/najmialazhar/gradsun/issues/8)) ([bd70a61](https://github.com/najmialazhar/gradsun/commit/bd70a61af5dde7aaa2924da3d125017b4b909be0)), closes [#7](https://github.com/najmialazhar/gradsun/issues/7)
* modernize root readme with architecture overview, tech stack, and quality gates ([d96faab](https://github.com/najmialazhar/gradsun/commit/d96faab2f1cb7c069b40c032cc5d374e74ff597e))


### Miscellaneous Chores

* **docs:** prune obsolete scaffolding blueprints and legacy audit notes ([a08e5ba](https://github.com/najmialazhar/gradsun/commit/a08e5bada2aa4aa30cabb9ea2280ceb19e8ec79c))
* **git:** refine gitignore with enterprise os, editor, and log exclusions ([f560597](https://github.com/najmialazhar/gradsun/commit/f5605979fa67f3adce232da1d3889a562c31e1c2))
* **governance:** setup semantic pr validation and release-please automation ([1424ef5](https://github.com/najmialazhar/gradsun/commit/1424ef52708ed064170de0e544a4b13f58b6b08c))
* **toolchain:** bootstrap next.js 15 toolchain, env validation, and styling ([#2](https://github.com/najmialazhar/gradsun/issues/2)) ([ebfac41](https://github.com/najmialazhar/gradsun/commit/ebfac41002d250337eb8f8282fde371956df1fe9)), closes [#1](https://github.com/najmialazhar/gradsun/issues/1)
* **toolchain:** ignore legacy audit notes in biome linter ([c264297](https://github.com/najmialazhar/gradsun/commit/c264297bb8d60281049303125d5600eb0ff252c0))
