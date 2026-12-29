# Tony Schaffert

A personal website for **tonyschaffert.com**. Developer, Purdue Boilermaker grad, Florida resident, and father of two.

Dark editorial design with an original orange and violet solar-wind hero, project showcases, responsive layouts, and accessible native-dialog search (⌘K / Ctrl K). All core content is readable without JavaScript.

## Deploy on Netlify

1. Import this GitHub repository in Netlify.
2. Leave the build command empty. `netlify.toml` sets the publish directory to `dist`.
3. Add `tonyschaffert.com` as your production domain and follow Netlify’s DNS instructions. Set it as the primary domain.

No dependencies, build step, environment variables, or paid services are required. Fonts are loaded from Google Fonts with local system fallbacks.

## Search and SEO

The site includes HTML content, a canonical URL, title and description, Open Graph / X text metadata, Person / WebSite / ItemList JSON-LD, `robots.txt`, and `sitemap.xml`. Search engines can index the public site after deployment; indexing and rankings are not guaranteed. Once live, submit `https://tonyschaffert.com/sitemap.xml` through Google Search Console.

On-site search in `dist/script.js` searches the apps, blog, and Tony’s biography. It supports multiple search terms, keyboard opening, Escape to close, and a no-results state.

## Edit content

- `dist/index.html`: biography, project descriptions, metadata, structured data.
- `dist/style.css`: responsive visual design.
- `dist/script.js`: local search index and interactions.
- `dist/motion.js` and `dist/motion.css`: homepage motion (see Motion below).
- `dist/assets/solar-wind-hero.webp`: original generated hero artwork.

Total Chaos and Devprompt use verified App Store links and actual listing screenshots, stored locally as optimized WebP images. Each screenshot opens at a larger size. Dad Jokes Vault (released November 6, 2026) shows its app icon, `dist/assets/dad-jokes-vault-icon.webp`; clicking it opens three App Store screenshots. Contact details have not been supplied.

blue-db (the Mac database client) is the featured card at the top of the work section. Its signed, notarized DMG is served from `dist/blue-db/`, and `/blue-db/download` redirects to the current version (see `dist/_redirects`). To ship a new version, add the new DMG, point the redirect at it, and update the version line on the card.

Lúcifer is hidden from the homepage, search and sitemap. `/lucifer/` still works for existing links and is marked noindex.

The biography, search index, and structured metadata include Purdue University and Florida. The closing motto is `while(alive) { keepLearning() }`.

## Logo

The TS ribbon is one folded ribbon in Blue's cyan and amber. In page headers a neon outline draws itself around it while someone points at it.

- `logo/shape.json`: the ribbon itself, as drawing coordinates. `logo/colors.mjs`: the color sets. `logo/ts-logo.js`: the `<ts-logo>` element, with its options listed at the top.
- `dist/assets/ts-logo.svg` is the still logo, `dist/assets/ts-logo-live.svg` lights up and changes color by itself anywhere a picture works, and `dist/ts-logo.js` is the element for web pages: `<ts-logo glow cycle="3"></ts-logo>`.
- After editing anything in `logo/`, run `node scripts/build-logo.mjs` and commit the output. It also writes `dist/favicon.svg`.
- If the logo itself changed, also run `node scripts/build-icons.mjs` (Mac with Chrome) for `favicon.ico` and the iPhone icon, and raise the number in `logo/icons.mjs` and in the hand-written pages, or browsers keep showing the old icon.

## Motion

Plain CSS and JavaScript, no libraries. The page is complete without it, and it all stays still when the visitor has reduced motion turned on.

- **Screenshot viewer.** Clicking an app screenshot opens it in place, using view transitions where the browser has them. A card that shows only an icon can list its screenshots in a `<template class="card-screens">`, as Dad Jokes Vault does. Up to three per card are animated.
- **Solar wind.** The strands' directions are read from `solar-wind-hero.webp` in the browser, so replacing that image keeps the effect working. Skipped for visitors with data saver on.
- **Blue.** Walks along the bottom of the page as you scroll, hides after stopping on top of text, and lies down on the footer line. Blue is also a link to `/blue/`, except when resting over another link or button. The motto types itself out once.
- **Page transitions** between the homepage and the blog are at the end of `dist/style.css`.

The first prototype, with on/off switches, is on the `motion-sample` branch.

## Effects library

`/effects/` is a browsable wall of background and text effects that anyone can copy. Each one has its own page with live controls, a download, and HTML and React code that carries the chosen settings. All of them are original.

- `effects/src/<slug>.js`: one effect. It exports `defaults` and a function that takes an element and options, and returns `set`, `destroy` and sometimes `replay`. The first line names the shared pieces it needs from `effects/parts/`. Taffy, Rubber neon, Pool float, Fridge magnets and Coil can be grabbed; pass `hands: false` where a drag should do nothing, as the gallery tiles do. Ribbon and Rubber neon draw from one shared alphabet, `effects/parts/alphabet.js`.
- `effects/catalog.mjs`: names, copy, colors, controls and search keywords. An effect appears on the site once it is listed here.
- `dist/effects/effects.css` and `dist/effects/lab.js`: the gallery itself, edited by hand.
- `dist/effects/<slug>/card.jpg`: the 1200 x 630 picture shown when someone shares the link. It is a screenshot, so retake it if the effect changes. Without one, the page simply has no preview picture.

After any change, rebuild the pages, search entries and sitemap, then commit the output:

```sh
node scripts/build-effects.mjs && node scripts/build-blog.mjs
```

`dist/pages.js` is on every page. It lets a click land while one page is still turning into the next.

## New Year page

`/2027/` is a short scene: Blue pulls the loose tube of a neon 2026 until the 6 becomes a 7, then a message types itself. The tube, the numbers and Blue all stretch and spring back, and once the scene is over visitors can pull a number and let it go. Everything is in `dist/2027/`: the page and its words in `index.html`, the drawing and timing in `scene.js`. The dog is a copy of the one in `dist/motion.js` with three extra poses. `card.jpg` is the picture shown when someone shares the link.

`/blue/` is Blue's yard. It opens with Blue hauling 2027 into view on a leash, one rubber number at a time, and then it is a toy: type a trick (English or Portuguese), throw the ball, hold it up high, take it back and play tug, pet Blue, or pull a number. Everything is in `dist/blue/`: the page in `index.html`, the rest in `play.js`. Poses are in `POSE`, tricks in `DO`, the words for each trick in `KNOWS`, and what the page says back in `SAYS`. `/blue/?say=backflip` opens the page and does that trick. After January, change the opening in `start()` if 2027 should no longer be the welcome.

## Local preview

```sh
python3 -m http.server 4173 --directory dist
```

Open `http://localhost:4173`. JavaScript syntax can be checked with `node --check dist/script.js`.

## Artwork

Created using the built-in image generation tool. Prompt: “Cinematic abstract solar wind: thousands of fine luminous orange/coral filaments and restrained violet/indigo particles sweep diagonally through near-black space. Crisp strands, restrained bloom, sculptural depth. Landscape 1536×1024; energy in the right two thirds, dark left third for the headline. No torus, rings, glass, solid sculpture, text, logos, or interface.”

## App Store screenshot sources

Retrieved September 21, 2026 from Apple’s App Store listings and verified against the listed developer, **Antonio Schaffert**:

- [Total Chaos](https://apps.apple.com/us/app/total-chaos/id6760237060): home and live trivia question screens.
- [Devprompt](https://apps.apple.com/us/app/devprompt/id6809673786): Today and question detail screens.
- [Dad Jokes Vault](https://apps.apple.com/us/app/dad-jokes-vault/id6811734652): link verified November 21, 2026. The icon comes from the app's own source (`assets/icon.png`), resized to 512 × 512 WebP. Joke, punchline and category screenshots retrieved December 27, 2026.

The screenshots were resized to 642 × 1389 and converted to WebP for loading performance; their content was not altered. These are app screenshots, not generated mockups.


## Lúcifer browser game

Play at `/lucifer/`. The home page features the game and on-site search links directly to it. Tony created a version of Lúcifer in Brazil; this is a new browser recreation, not a claim to have originated all versions of the historical program.

- English and Brazilian Portuguese, with browser-language detection and a manual selector.
- Use the single message box: type `;your hidden answer;Your question?`. The hidden answer is masked as an invocation, then the question follows in the same field. Enter closes hidden entry; Enter again submits the completed message.
- Backspace edits the hidden answer; pasted sequences and accented characters work. Ending hidden entry never changes the visible text or adds spaces. Continue typing the rest of the invocation and your question yourself. The question can be edited without changing the hidden answer. Clearing the entire box also clears the secret.
- An operator guide includes a practice round. Without a hidden answer, the game uses a theatrical stock response.
- A short reveal delay, reset controls, reduced-motion support, accessible labels, and a live answer announcement.
- Answers are kept only in the current page’s memory. No API, browser storage, cookies, or analytics receives questions or answers. Reset, language changes, and leaving the page clear the round.

Source: `dist/lucifer/index.html`, `game.css`, `game.mjs`, and `engine.mjs`. The game is standalone static content and uses the existing Netlify configuration.

Run the core behavior checks with:

```sh
node --test tests/lucifer*.test.mjs
```

Arrow controls use inline SVG paths rather than font glyphs, avoiding platform-specific emoji and font rendering.


## Blog

Posts live at `/blogs/en/<slug>/` and `/blogs/pt/<slug>/`, with a listing at `/blogs/en/` and `/blogs/pt/`. `/blogs` and `/blog` are small generated pages that send the visitor to their browser language, English by default.

The pages are generated, then committed, so Netlify still has no build step:

```sh
node scripts/build-blog.mjs
```

- `blog/<slug>.mjs`: one file per post, holding the text in both languages and the snippets. `blog/mac-terminals-alias.mjs` is the first post.
- `scripts/build-blog.mjs`: writes the post pages, the listings, the downloadable snippet file for each language, and `dist/sitemap.xml`. Interface text for both languages is at the top.
- `dist/blogs/blog.css` and `dist/blogs/blog.js`: hand-written styles and the copy, share and download behavior. Pages are readable without JavaScript; the copy buttons appear only when it is available.

Copy buttons give plain `alias` lines, safe to paste straight into a terminal. The downloadable `mac-aliases.zsh` has the same aliases with a comment above each one. The post type is currently an alias list; a different kind of post needs a new template in the build script.

