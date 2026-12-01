# Shelfie

**Film your shelf. Get a store.** A small seller records one walk-through video of their shop, saying prices out loud (or snaps a few photos, or types a list). Gemini turns it into a product list with prices, categories and names in the shop's language: English, Khmer, Sinhala, Tamil, Thai or Hindi. The seller checks it, and gets a shareable store link, `/<shop>` on the Shelfie site. Customers order through WhatsApp or LINE. Shelfie never handles payments.

| | |
| --- | --- |
| **Live app** | https://shelfie--project08-empty.asia-southeast1.hosted.app |
| **Demo video** | [Watch on Google Drive](https://drive.google.com/file/d/1121C3SGY_hcKigRCvEjE7dmbeG2JHVL6/view?usp=sharing) |
| **Example shops** (no sign-in) | https://shelfie--project08-empty.asia-southeast1.hosted.app/templates |
| **Challenge** | Google Cloud AI Builder Cup 2026 · Retail & Commerce: Intelligent Customer and Business Experiences |
| **Team** | Double Shot, No Sugar: [Kimchhong Say](https://github.com/saykimchhong) (team leader) and [Angelo Prabajith](https://github.com/AngeloPrabajith) |

[![Shelfie's landing page: "Your online shop, ready in 5 minutes."](docs/images/landing.jpg)](https://shelfie--project08-empty.asia-southeast1.hosted.app)

**The problem:** the whole shop exists only on the shelf and in the seller's voice. Getting it online means typing every product one by one, often in English.

**Who it's for:** small shops in Sri Lanka, Thailand and Cambodia that already sell through WhatsApp, Facebook, Instagram or LINE. Their pain is posting products one by one and answering "price?" and "do you have this?" all day. Shelfie gives them a catalog link to share anywhere. Orders arrive as a pre-filled WhatsApp/LINE message (with pickup or delivery), and the seller takes payment the way they already do, e.g. their own PromptPay or LankaQR code shown in the cart.

## See it work

| 1. Film the shelf | 2. Agents read it | 3. Check names and prices | 4. Share the shop |
| --- | --- | --- | --- |
| ![Film your shelf: record or upload a video, add photos, or type a list](docs/images/1-film.jpg) | ![Four steps shown live: watching your video, matching prices, checking your shelf, double-checking](docs/images/2-agents.jpg) | ![Found 6 products, each with an English name, a Sinhala name and a price in rupees](docs/images/3-review.jpg) | ![A fruit stall's shop in Sinhala, with two products in the cart and an order button](docs/images/4-shop.jpg) |

Steps 1 to 3 are the app reading a short test clip of fruit with real Gemini: 6 products and 6 spoken prices, read in 6.9 seconds. Step 4 is our sample fruit stall.

## Google Cloud AI Builder Cup 2026

Built by team **Double Shot, No Sugar**, one of the Top 50 finalists.

- **First submission:** the tag [`submission-2026-10-18`](https://github.com/saykimchhong/shelfie/tree/submission-2026-10-18) (commit `74a24d3`, pushed 18 Oct 2026, 18:02 UTC). Nothing else was pushed until 10 Nov.
- **Since then (finalist and mentor phase):** releases v0.2.0 to v0.8.0 on `main` ([every change since the submission](https://github.com/saykimchhong/shelfie/compare/submission-2026-10-18...main)):
  - Products from photos or a typed list, not only video, plus a Photo finder agent that picks each product's photo frame.
  - Shop types (shop, food, grocery, fashion, market, bakery) with their own templates, samples and wording, opening hours, sizes and colours, search, and half-kilo steps.
  - A fixed background colour per store, and each shop in its own language (English, Khmer, Sinhala, Tamil, Thai, Hindi), with English one tap away.
  - Product names and categories in the shop's language, even when the label is in English or there's no label, and WhatsApp orders that reach the seller in that language.
  - Prices in Indian rupees, next to dollars, riel, Sri Lankan rupees and baht.
  - A cart that survives a refresh, link-preview pictures, a printable QR poster, and the AI picking each product's unit and converting prices when the currency changes.
  - A shop assistant chat: the seller asks about their products or says what changed, and the assistant remembers the conversation. Nothing is saved until the seller taps Save.
  - A landing page that shows how it works step by step, a light/dark switch, a privacy page, and smaller-phone fixes.
  - Sellers can delete their shop or their whole account from Edit store.
  - One `ai usage` log line per AI call, to measure token use and cost.

## Google services we use

| Google service | What it does in Shelfie | Where |
| --- | --- | --- |
| **Gemini** (`gemini-3-flash-preview`) | Reads a video with its speech in one call, or photos, or a typed list, and returns structured products and prices. Also matches a restock to the shelf, picks product photos, and powers the shop assistant (text or voice) | `src/server/extraction/`, `src/server/updates/` |
| **Gemini image models** | "Clean photo": cleans a product's frame up, or draws the product when the frame is wrong | `src/server/photos.ts` |
| **Agent Development Kit (ADK)** for TypeScript | Runs the agent workflow, whose steps the seller watches live | `src/server/adk.ts`, `src/server/extraction/pipeline.ts` |
| **Gemini Files API** | Holds the video while it's read; the app deletes it afterwards | `src/server/gemini.ts` |
| **Firebase Authentication** | Google sign-in for sellers | `src/features/auth/` |
| **Cloud Firestore** | Stores and products, with security rules as the access control | `firestore.rules`, `src/features/seller/data.ts` |
| **Cloud Storage for Firebase** | Product photos, logos, payment QR codes | `storage.rules`, `src/features/media/storage.ts` |
| **Firebase App Hosting** (on Cloud Run, Singapore) | Builds from GitHub and serves the app and its API | `apphosting.yaml` |
| **Secret Manager** | Keeps the Gemini key | `apphosting.yaml` |

## Architecture

| Piece | What we use |
| --- | --- |
| App | Next.js 16 (App Router), one deployment for every store |
| Hosting | Firebase App Hosting, which builds from GitHub and runs on Cloud Run |
| AI | A Google ADK agent workflow on Gemini: Watcher (or Photo reader, or List reader) → Price matcher → Shelf matcher → Checker, then a Photo finder; the shop assistant is its own Update reader (see [AI agents](#ai-agents)). The seller watches each step live while the video is read |
| Data | Firestore (stores and products), with security rules as the access control |
| Photos | Firebase Storage (product photos, logos, payment QR codes) |
| Sign-in | Firebase Auth with Google |

## Run it

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` / `start` | Production build / serve |
| `npm run typecheck` | Generate route types + `tsc` |
| `npm test` | Unit tests (Vitest): shelves, restock merge, AI agents, mock AI, /api/extract → activity feed, store docs → order messages, rules ↔ schema sync |
| `npm run record:watch -- <video>` | Read a video with the real Watcher once and save it as a test fixture (see [AI agents](#ai-agents)) |
| `npm run bench:watch -- <video> --levels default,low` | Time the real Watcher at each thinking level and compare each reading with the fixture. `--restock` also times the Shelf matcher |
| `npm run lint` | ESLint |
| `npm run deploy:rules` | Push `firestore.rules`, indexes and `storage.rules` to Firebase |

### Environment variables

Local values go in `.env.local` (never committed). On App Hosting, the Firebase config is injected automatically, and the rest is set in `apphosting.yaml`.

| Variable | Needed for | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_APP_ID` | Sign-in, Firestore | Firebase console → Project settings → Your apps → Web. Public by design |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Photo uploads | Without it, photos are saved inline in Firestore (fine for local demos) |
| `NEXT_PUBLIC_SITE_URL` | Share links, QR codes, link-preview pictures | Defaults to `http://localhost:3000`; set for production in `apphosting.yaml` |
| `SHELFIE_AI` | Reading videos | `mock` (default: sample products, no AI cost) or `gemini` |
| `GEMINI_API_KEY` | `SHELFIE_AI=gemini` | Server only. <https://aistudio.google.com/apikey> |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-3-flash-preview` |
| `GEMINI_IMAGE_MODEL` | Optional | "Clean photo" tries this first, then `gemini-2.5-flash-image` and `gemini-3.1-flash-image` |
| `GEMINI_THINKING` | Optional | How much the shelf agents think: `default`, `minimal`, `low` (default, ~5 s a video), `medium` or `high` |

### One-time Firebase setup

1. **Authentication → Sign-in method → Google → Enable.**
2. **Firestore Database → Create database** in production mode. A region near our users, e.g. `asia-southeast1` (Singapore).
   **Storage → Get started** to create the photo bucket (needs the Blaze plan).
3. **Deploy the rules:** `npx firebase-tools login`, then `npm run deploy:rules -- --project <project-id>`. Until you do, Firestore denies everything, and creating a store shows a "rules aren't deployed" message. A bucket made in test mode stays open to everyone until `storage.rules` is deployed.
   **Let the browser read photos back** (the "Clean photo" button reloads a saved photo): in Google Cloud Shell, upload `cors.json` and run `gcloud storage buckets update gs://<bucket> --cors-file=cors.json`. Photos are public already, so it allows `GET` from any site.
4. **Authentication → Settings → Authorized domains:** add the deployed domain (localhost is already there).
5. **Gemini:** create a key at <https://aistudio.google.com/apikey> and put it in `GEMINI_API_KEY`.

No service-account key is needed anywhere. See [Security model](#security-model).

## Live AI and mock mode

**The live app runs on real Gemini:** `apphosting.yaml` sets `SHELFIE_AI=gemini`. Mock mode is for developing without AI cost, and is the default on a laptop. Each AI piece sits behind one function, so both run the same flow (film → check → photos → store):

| Piece | Live (`SHELFIE_AI=gemini` + `GEMINI_API_KEY`) | Mock (`SHELFIE_AI=mock`) | Where |
| --- | --- | --- | --- |
| Video, photos or list → products | The agent workflow reads it with Gemini | The same workflow, with sample products for the store's language and currency in place of the two Gemini steps (a typed list is read line by line) | `src/server/extraction/` |
| Shop assistant (chat) | The Update reader answers and reads typed or spoken messages in any shop language | A few English patterns ("Milo 30", "rice sold out", "add eggs 4 each", "what is sold out?"); no voice | `src/server/updates/` |
| "Clean photo" | Gemini image model via `POST /api/photos`. Cleans the frame up, or draws the product from its name when the frame is wrong. Retries once when busy; on failure the seller keeps their photo and can try again | A local canvas "studio shot" of the frame | `src/server/photos.ts`, `src/features/media/generate.ts` |
| Default product photo | Frame grabbed from the seller's own video, in the browser (free) | Same | `src/features/media/video.ts` |
| Photo storage | Firebase Storage, `sellers/{uid}/stores/{slug}/…` (inline data URL only when no bucket is configured) | Same | `src/features/media/storage.ts` |

The review screen shows a **Mock AI** badge when results come from the mock.

## AI agents

Reading a shelf video is a [Google ADK](https://github.com/google/adk-js) workflow (`src/server/extraction/pipeline.ts`). Only the Watcher reads the video. The other steps work on its data.

| Step | What it does | How |
| --- | --- | --- |
| **Watcher** | Lists every product (name, label text, when and where it's on screen) and every price said, with its time | Gemini: video + audio, one call |
| **Photo reader** / **List reader** | Stand in for the Watcher when the seller sends photos (shelves, a menu board, a price list) or types a list. They return the Watcher's shape, with written prices tied to their product and a photo's number in place of a time, so every later step is the same | Gemini: up to 10 images, or text, one call |
| **Price matcher** | Ties each price to its product by time | Code |
| **Shelf matcher** | Restock only: finds the products the shop already sells. If it fails, the review still matches by name | Gemini: text only |
| **Checker** | Writes the "double-check" notes: no price, two prices, a 3× price jump, duplicates, low confidence | Code |
| **Update reader** | Separate from the video: the shop assistant's chat. Answers questions about the product list ("what is sold out?") and turns a typed message or voice note ("Coke is 25 now, Milo sold out, add eggs 4 each") into price, name and stock changes, new products and removals. Follow-ups correct or cancel changes that aren't saved yet ("no, make it 30"), and it asks when a name fits several products. Only real differences to listed products are kept | Gemini: text or audio, one call per message |
| **Photo finder** | After the read, in the background: picks each new product's sharpest still (3 per product) and boxes it there, so its photo is cropped to the right item. If it fails, the photo uses the Watcher's box | Gemini: images, 6 products per call |

- `POST /api/extract` takes `source` = `video`, `photos` (`photo` × 1–10, shrunk to about 1600 px on the phone) or `text`. It streams each step's progress (`AgentEvent` in `src/domain/agents.ts`), then the result, for the activity feed.
- `POST /api/updates` runs the Update reader (`src/domain/updates.ts`). The phone records voice as 16 kHz WAV, so every browser sends the same format. The seller ticks which changes to keep, and the browser saves them.
- The chat's memory lives on the seller's device (`src/features/updates/chat.ts`, `localStorage`, kept for 30 days after the last message), not on the server. Each message carries the last 12 turns and the changes not saved yet; the server merges this message into them (`toChanges`) and sends back the full waiting list. "New chat" forgets it. The product list is the long-term memory.
- Every AI call logs one `ai usage` JSON line (`src/server/usage.ts`): the workflow or model name, calls, prompt, output, thought and cached tokens, and time. Filter the App Hosting logs by `"ai usage"` to add up a day's tokens; multiply by the model's price per token for the cost.
- `POST /api/photos/find` runs the Photo finder (`src/domain/photos.ts`); the phone crops the picked frame from the original video.
- Agents only propose. Nothing is saved until the seller confirms, and no step invents a price.
- Shared helpers: `src/server/gemini.ts` (client, video upload) and `src/server/adk.ts` (ADK model, `runWorkflow`).

**Test without calling Gemini again.** `npm run record:watch -- sample-vdo/shoes-store.mp4 --currency USD --language en` reads the video with the real Watcher once, saves `src/server/extraction/fixtures/shoes-store.watch.json`, and prints what the rest of the pipeline makes of it. `pipeline.test.ts` replays that file. The script reads the key from `.env.local` (or `.env`).

## Templates and colors

A store's look is `theme: { template, accent }`:

- **Shop types** (`src/domain/shop.ts`): what the seller picks first, "What do you sell?". Each suggests a layout and color (both still changeable), gives the storefront its own banner and shapes (`data-style` in `StorefrontView.module.scss`: warm glow for food, leafy for markets, pastel and rounder for bakeries, quiet and sharp for fashion, a clean wash for groceries), previews its own sample goods (`src/domain/samples.ts`, local dishes and produce per shop language), tells the AI what kind of shop it's reading, and turns on what that business needs in the cart: a note per item (food, fashion, fresh market, bakery, each with its own hint, e.g. "less spicy" or "size 42, black") and when the customer wants it (food and bakery: as soon as possible, or a day and time). Both go into the WhatsApp/LINE message.
- **Sizes and colours** (`sizes`, `colors` on a product): typed with commas in the product editor (always shown for fashion, one tap away for other shops, e.g. drink or cake sizes). On the storefront, "+" opens a chooser; each size and colour is its own cart line, and the message says "1 × Linen Shirt (Size M, Black)". Same price for every choice.
- **Languages** (`src/domain/naming.ts`, `src/lib/words/`, `src/features/storefront/language.tsx`, `labels.ts`): the seller picks a **shop language** (stored as `labelLanguage`). Every product then has an English `name` and, in a shop that isn't English, a `localName` and `localCategory` in the shop's language: copied when printed on the product, otherwise the everyday local words; brand names are never translated (one rule for every AI reader and the shop assistant, in `naming.ts`). Every word on the storefront exists in English, Khmer, Sinhala, Tamil, Thai and Hindi (`en.ts` is the list; the others must match it, and `words.test.ts` checks they do). The page opens in the shop's language, and the picker offers only that and English (none for English shops); the choice is remembered on the customer's phone, and a choice this shop doesn't offer is ignored. Each product shows one name, in the language being read; when several products share a local name, the English name sits under it, and the cart and order message add it in brackets. The WhatsApp/LINE order message is always in the shop's language, because the seller reads it. The shop's name and description are the seller's text and are not translated. The seller dashboard is English only.
- **Units per product** (`unit` on a product, `PRICE_UNIT_GUIDE` in `src/domain/product.ts`): the AI picks each, kg, bunch or pack for every product it reads (video, photos, list, shop assistant), from what was said or written, else from how shops normally sell it. One shelf can mix them. The seller can change it in the review list and the product editor. There is no shop-wide unit setting.
- **Changing currency** (`src/domain/currency.ts`, `src/server/rates.ts`): picking another currency in Edit store converts every price at today's rate (a free daily feed, cached for hours, with built-in rates as the fallback) and rounds it the way shops price (฿53, 6,200៛, $1.45, ₹45). Store and prices are saved in one batch. The seller can untick it to keep the numbers.
- **Saved cart** (`src/features/storefront/savedCart.ts`): the cart lives in the customer's browser per shop, so a refresh or a trip to WhatsApp doesn't empty it. It's forgotten after 3 days, or 30 minutes after the order was sent. Sold-out products and sizes no longer offered drop out of it.
- **Link previews and QR code** (`src/server/shareImage.ts`, `src/features/seller/qr.ts`): `/<shop>/share-image` draws the shop's first product photos as a small JPEG for WhatsApp, LINE and Facebook previews (no text, so no fonts). The dashboard's "QR code" button makes a sheet to print or save for the counter.
- **Search and weights** (`src/features/storefront/search.ts`, `quantity.ts`): a search box appears once a store has 8 products (grocery, fresh market) or 16 (others). It matches both names, both categories and the shelf, by substring, so Thai and Khmer work. Per-kg items start at 1 kg and step by 0.5 kg ("1.5 kg × Mango" in the message); the cart counts them as one item.
- **Opening hours** (`src/domain/hours.ts`): optional for every shop. The storefront shows "Open · until 21:00" or "Closed · opens 07:00", worked out in the seller's time zone, after hydration (the page is cached). While a food or bakery shop is closed, "as soon as possible" becomes "when you open".
- **Templates:** `grid` (most shops), `list` (many small items), `showcase` (a few special items), `compact` (big catalogs, three across on a phone), `menu` (food and drinks: name ··· price, in sections) and `shelves` (many sections, each a row that scrolls sideways). Menu and shelves group by shelf, or by category when the shop has one shelf or none; their chips jump to a section.
- **Background** (`theme.background`): optional, any hex color, shown the same on every device. Text, cards and chips follow its lightness (`isDarkColor` in `src/lib/palette.ts`, `[data-mode]` in `ThemeScope.module.scss`). Missing → the original look.
- **Accent:** any hex color. `src/lib/palette.ts` derives the button, tint and text shades and keeps text readable (WCAG AA) in light and dark mode.

Review every combination with sample shops in each language at **`/templates`**. Sellers change theirs at `/dashboard/edit`, with a live phone preview.

## How it works

```
Seller (browser)                         Server (Next.js)                     Google
────────────────                         ────────────────                     ──────
Google sign-in ───────────────────────────────────────────────────────────▶ Firebase Auth
Film video ──▶ POST /api/extract ──▶ verify ID token ──▶ agent workflow ──▶ Gemini
           ◀── step events, then products (NDJSON) ◀──────────────────────
Review & edit ──▶ write directly to Firestore (rules check ownership) ───▶ Firestore
              ──▶ refreshStorefront() server action ──▶ expire cache tag

Customer ──▶ /<slug> ──▶ static shell + cached store (firestore/lite, public reads only)
         ──▶ cart ──▶ wa.me / line.me link with the order pre-filled
```

## Project structure

```
src/
  app/                  Routes only: thin files that compose features
    page.tsx            Landing
    templates/          Public template gallery (review every layout × color × language)
    [shop]/page.tsx     Public storefront (partial prerender + per-slug cache)
    (seller)/           Route group: the only place Firebase Auth loads
      login/            Google sign-in
      dashboard/        Overview, capture/ (film → check → photos), edit/ (look + details), assistant/ (chat)
    api/extract/        Video, photos or a typed list → products (mock or Gemini)
    api/updates/        Chat message (typed or spoken) → answer + product changes
  components/
    ui/                 Design-system primitives (Button, Surface, Stack, Text, Sheet…). No business logic.
    motion/             Reveal / Stagger (CSS entrances) + MotionProvider
    theme/              ThemeScope: re-brands everything inside it from one accent color
    brand/              Logo
  features/             One folder per product area; owns its components + client data hooks
    auth/               AuthProvider, AuthGate, GoogleSignInButton
    seller/             Dashboard, store editor, product editor, Firestore hooks (data.ts)
    capture/            Video, photos or list → review list → photo step
    updates/            Shop assistant: chat by text or voice → check the changes → save
    media/              Browser-only: video frames, photo compression, AI photos, photo storage
    theme/              ThemePicker (layout + color) and PhonePreview
    storefront/         Public store view in 6 templates, cart, order bar
  domain/               Zod schemas + types (store, product, theme, extraction, agents) + sample shops
  lib/                  Pure helpers (env, format, palette, contact links, site URLs, NDJSON streams), storefront words in six languages (words/) + Firebase client
  server/               server-only: token verification, Gemini + ADK helpers, extraction agents, cached reads, actions
  styles/               Tokens, mixins, globals
scripts/                Dev tools (record-watch.mts)
docs/images/            Screenshots in this README
firestore.rules         The real access control (data)
storage.rules           Photo uploads: sellers write only under their own uid
```

**Import rules**

- `app/` imports from `features/`, which import from `components/`, `domain/` and `lib/`. Nothing imports from `app/`.
- `server/*` is `server-only` and `lib/firebase/client.ts` is `client-only`. The build fails if one ends up on the wrong side.
- Feature `index.ts` barrels export **components only**. Client code imports hooks from the file directly (`@/features/seller/data`). Re-exporting hooks would pull client-only code into Server Component pages.

## Data model

```
stores/{slug}                       slug = document id = public URL
  ownerId, name, tagline?, description? (≤500, line breaks kept), logoUrl?,
  currency (USD|KHR|LKR|THB|INR), labelLanguage (en|km|si|ta|th|hi: the shop language),
  contact { whatsapp?, line? }, theme? { template (grid|list|showcase|compact|menu|shelves), accent (#rrggbb), background? (#rrggbb) },
  restock? { missing (soldOut|keep) }, fulfillment? (pickup|delivery|both, missing = pickup),
  priceUnit? (each|kg|bunch|pack, missing = each: the unit of products saved without one; set once from the shop type),
  shopType? (shop|food|grocery|fashion|market|bakery, missing = shop),
  hours? { open "HH:MM", close "HH:MM" (before open = past midnight), closedDays [0–6, 0 = Sunday] },
  timeZone? (the seller's, saved with the hours), paymentQrUrl?, published, createdAt, updatedAt

stores/{slug}/products/{id}
  name, localName? (in the shop's language), price (number | null = "Ask"), unit? (each|kg|bunch|pack, missing = the store's priceUnit),
  sizes? [≤20], colors? [≤20],
  category?, localCategory? (≤40, in the shop's language), shelf? (≤40),
  inStock, imageUrl?, position, createdAt, updatedAt
```

**Shelves and restock.** Each video covers one shelf. With the video, the browser sends that shelf's current products (`known`), and the AI returns a `matchId` for each one it recognises. The review then merges: new products are added, known ones get their new price or come back in stock, and in restock mode the shelf's unseen products default to `restock.missing`. Nothing is saved until the seller confirms.

The schemas live in `src/domain/`. If you add a required field, update `validStore` / `validProduct` in `firestore.rules` too. The same goes for `RESERVED_SLUGS` in `src/domain/slug.ts`.

## Security model

- **Firestore rules are the boundary.** Anyone can read a store and its products once `published == true`. Only the owner (`ownerId == auth.uid`) can read drafts or write anything.
- **Photos** (`products/`, `logo/`, `payment/`) sit in Storage under the seller's uid, so `storage.rules` checks ownership without reading Firestore. Anyone can read them, like the store they're on.
- **The server reads as the public.** `server/storefront.ts` uses `firebase/firestore/lite` without credentials, so the rules apply to it too. It cannot leak a draft store even by mistake.
- **API routes and server actions verify the Firebase ID token** (`server/auth.ts`). This only needs the project ID.
- `<AuthGate>` is a UX redirect, not a security check.

## UI conventions

The goal is **plain and clear for people new to apps**. Many sellers are using a web app for the first time.

- **No borders.** Separate things with surface tint (`--surface-1/2`), spacing and soft shadows (`@include elevation(1–3)`).
- **Tokens only.** Use `var(--brand)`, `var(--space-4)`, `var(--radius-lg)` and so on. Raw hex is reserved for third-party brand colors such as the WhatsApp green. Every module starts with `@use "styles" as *;` to get the mixins and breakpoints.
- **Light and dark** come for free from the tokens. Check both. App pages follow the device until someone uses the switch (landing header, account menu), then remember it on that device; shops never do (`src/lib/appTheme.ts`).
- **Mobile first:** `@include up(md) { … }`. Sellers and buyers are mostly on phones.
- **Words with icons.** Every action a seller takes says what it does ("Clean photo", "Sign out", "On sale"); icon-only is for the universal few, like × to close. One short sentence at most in empty states, and visual pickers (`Segmented`) over dropdowns.
- **No decoration that says nothing.** No gradient blobs, glows, gradient text or sparkle icons. The one exception is the landing page's AI step (How it works, step 2), whose sparkle bursts into stars when it's reached. AI features are named by what they do for the seller, not "AI". Where a picture helps, draw the real thing (`src/components/illustrations`), flat and in tokens.
- **Motion:** entrances use CSS (`<Reveal>`, `<Stagger>`), so pages work before JavaScript loads on slow phones. `motion/react` is for interaction: layout, presence and gestures. `<ScrollStagger>` reveals long lists as they enter the screen: an IntersectionObserver flips a data attribute, and a short CSS animation always plays to the end, never stuck half-way.
- **Entrance fill mode is `backwards`, never `both`.** A finished `both` animation keeps control of `transform`, which freezes hover lifts and press feedback.
- **60fps rule:** only `transform` and `opacity` may animate.
  - Never transition `box-shadow`, `filter`, sizes or `background-position`.
  - Hover shadows: use `@include lift()` / `shadow-layer()`. The bigger shadow is drawn once and fades in.
  - Rings: draw them on a pseudo-element and fade its opacity.
  - Don't put `backdrop-filter` over moving content.
  - Check in DevTools → Performance: animations should show no per-frame Layout or Paint. The landing page measures about 61 fps with 0 Layout and 0 Paint.
- **Reduced motion is tiered:**
  - Stop large movement and decorative loops.
  - Turn slides into short fades.
  - Keep loaders and feedback.

  Each component handles its own case (`@include reduced-motion`). There's no global kill switch.
- **Animation skills:** the `iart-ai/web-animation-skills` pack (60fps, accessible animation, micro-interactions…) is installed per machine into `.claude/`, which git ignores. Restore it with `npx skills experimental_install`, which reads the tracked `skills-lock.json`.
- **Layout with `<Stack>`/`<Container>`** instead of one-off margins.

## Deploy (Firebase App Hosting, from the console)

App Hosting builds the app from GitHub on every push to `main`. No Firebase keys are needed in the repo or the console: App Hosting injects the web app config at build time, and `next.config.ts` maps it in. Run settings and the AI switch live in `apphosting.yaml`.

1. Push the repo to GitHub.
2. In the Firebase console, open **Build → App Hosting → Get started**. **The Blaze plan is required.** With `minInstances: 0`, idle time costs nothing.
3. Pick the region closest to our users (Asia). Connect GitHub and choose the repo. Use root directory `/`, live branch `main`, and turn on automatic rollouts.
4. **Associate the existing Firebase web app**, the one from `.env.local`. This is what provides the config. Pick Node runtime **nodejs22** or newer.
5. Click **Finish and deploy**. The first rollout takes a few minutes, and the URL looks like `https://<backend>--<project>.<region>.hosted.app`.
6. After the first rollout:
   - Add that domain under **Authentication → Settings → Authorized domains**, or Google sign-in will fail.
   - Set `NEXT_PUBLIC_SITE_URL` to the URL, in `apphosting.yaml` or the backend's Environment settings, and push.
   - Deploy the rules with `npm run deploy:rules -- --project <project-id>`.

**Rules don't deploy with the app.** A push to `main` rolls out the code only. After changing `firestore.rules` or `storage.rules`, run `npm run deploy:rules -- --project <project-id>`.

**Real AI in production:** `apphosting.yaml` sets `SHELFIE_AI=gemini` and reads `GEMINI_API_KEY` from the `geminiApiKey` secret. Create the secret with `npx firebase-tools apphosting:secrets:set geminiApiKey` before the first rollout, or the rollout fails. To go back to mock, set `SHELFIE_AI` to `mock`.

**Check before pushing:** `NEXT_PRIVATE_STANDALONE=true npm run build`, then copy `.next/static` into `.next/standalone/.next/` and run `node .next/standalone/server.js`. That's the same server App Hosting runs.

**Known limits:**

- **Next.js 16** isn't on App Hosting's official support list yet (it lists 13.5–15.2). Its adapter accepts any version and our standalone build runs, but if a rollout fails at the build step, check the build log first.
- **Uploads go through Cloud Run, capped at 32 MB.** Mock mode never uploads the video (frames are taken in the browser). Real AI mode accepts videos up to 30 MB. For longer videos, upload straight from the browser to Gemini through a resumable upload URL created by the server.
- **`maxInstances: 1`** keeps the in-memory storefront cache consistent. Add a shared cache (`use cache: remote`) before scaling out.
- **Older products keep inline photos** (data URLs) until the seller replaces them. New photos go to Storage.

## Notes on this Next.js version (16.4)

- **Cache Components is on.** Anything that reads request data (`params`, `searchParams`, cookies) must sit inside `<Suspense>`. Use `'use cache'` + `cacheTag` for shared data.
- **Error boundaries receive `retry`,** not `reset`.
- The bundled docs in `node_modules/next/dist/docs/` match this exact version. Check them before relying on memory (see `AGENTS.md`).
