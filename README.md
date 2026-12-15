# Richard Puig – Portfolio

A scroll-driven portfolio built with React, Rust/WebAssembly, Framer Motion and Tailwind CSS. Three.js is available as an alternate background.

Live: https://portfoliov2-nu-olive.vercel.app/

## Develop

```bash
npm install
npm run dev
```

## Compare backgrounds on a phone

The regular URL uses Rust and hides the test controls. Open `/?renderer=rust` or `/?renderer=three` and use the bottom-left link to switch. Each switch reloads the page at the top. Scroll through the same sections in both modes. The counter shows browser animation callbacks per second (rAF/s). It measures page responsiveness only indirectly. It cannot measure displayed frames or touch latency. A CSS label means the requested renderer failed to load.

Rust draws a 192 × 192 RGBA image in WebAssembly at up to 30 frames per second. The browser positions and scales it over the CSS background. This skips the WebGL scene, glass shapes and dust, so results compare two different visual workloads. Reduced motion freezes the Rust image.

The compiled `src/rust/blob.wasm` ships with the source so the Vite and Vercel builds can run without Rust. After editing `src/rust/blob.rs`, use Rust 1.90.0 with rustup to test and regenerate the module, then include both files in your change.

```bash
rustup target add wasm32-unknown-unknown
rustc --edition=2021 --test -O src/rust/blob.rs -o /tmp/portfolio-blob-test
/tmp/portfolio-blob-test
npm run build:wasm
npm run build
```

## Where things live

- `src/constants/index.js`: all content (profile, experience, skills, projects). Edit this to update the site.
- `src/rust/RustScene.jsx` and `src/three/Scene.jsx`: the default Rust background and the alternate Three.js scene. Both use `KEYS` in `src/lib/sceneKeys.js` for the blob's position, size and colour in each section.
- `src/components/`: one file per section (Hero, About, Experience, Skills, Projects, Contact) plus shared pieces.
- `src/lib/scroll.js`: smooth-scroll helpers and the scroll/pointer state the 3D scene reads every frame.
- `public/Richard-Puig-CV.pdf`: the CV served by the "Download CV" buttons.

The selected renderer is lazy-loaded so text paints first. Visitors with `prefers-reduced-motion` get no smooth scrolling and a calmer scene. A CSS gradient stays visible if the renderer is unavailable.

## Contact form

The form uses EmailJS. Provide these in `.env` (see `.env.example`):

`VITE_APP_EMAILJS_SERVICE_ID`, `VITE_APP_EMAILJS_TEMPLATE_ID`, `VITE_APP_EMAILJS_PUBLIC_KEY`

## Bu, the guide

Bu (the mascot from Buhat) greets visitors, gives a short tour of the sections and answers questions in the Ask Bu chat. He is only a guide here and is not connected to the Buhat app or its data.

- `src/components/bu/`: `BuRig.jsx` and `rig.js` draw and animate Bu from his layers in `public/bu/`; `BuGreeter.jsx` is the hello at the top of the page; `BuTour.jsx` is the tour; `BuChat.jsx` is the Ask Bu chat; `offlineAnswers.js` holds the pre-written answers used when the live chat is off.
- `src/lib/bu.js`: small shared state for the chat and the tour.
- `api/ask-bu.js`: the Vercel function behind Ask Bu. `api/_knowledge.js` is everything Bu knows (edit it to change his answers); `api/_rateLimit.js` is the per-visitor limit.

With reduced motion turned on, Bu holds a still pose and the page only fades.

### Ask Bu (live chat)

Bu answers from `api/_knowledge.js` by calling the Claude API from `api/ask-bu.js`, and streams the reply. Set these in the Vercel project's Environment Variables, not in a committed file:

- `ANTHROPIC_API_KEY` (required). Without it the function returns 503 and the site uses Bu's pre-written answers, which is also what happens in `npm run dev`.
- `ASK_BU_MODEL` (optional) to pick another Claude model. Defaults to `claude-sonnet-5-5`.
- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (optional, recommended) so the rate limit is shared by every function instance.
- `ASK_BU_LIMIT_10MIN` (12), `ASK_BU_LIMIT_DAY` (40) and `ASK_BU_DAILY_CAP` (500 questions across all visitors) to tune the limits.
- `ASK_BU_ALLOWED_ORIGINS` (optional), comma-separated, if another domain should be allowed to call the function.

Visitor IP addresses are hashed before they are counted. To try the function locally, use `vercel dev` with the variables in `.env.local` (git-ignored).
