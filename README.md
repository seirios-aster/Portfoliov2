# Richard Puig – Portfolio

A scroll-driven 3D portfolio built with React, three.js (React Three Fiber), Framer Motion, Lenis and Tailwind CSS, with Bu (the mascot from Buhat) as a guide who gives a tour and answers questions.

Live: https://portfoliov2-nu-olive.vercel.app/

## Develop

```bash
npm install
npm run dev
```

## Where things live

- `src/constants/index.js`: all content (profile, experience, skills, projects). Edit this to update the site.
- `src/three/Scene.jsx`: the persistent 3D background. `KEYS` sets where the blob sits, how big it is and its colour for each section.
- `src/components/`: one file per section (Hero, Projects, About, Experience, Skills, Contact) plus shared pieces.
- `src/components/bu/`: Bu. `BuRig.jsx` and `rig.js` draw and animate him from his layers in `public/bu/`; `BuTour.jsx` is the guided tour; `BuChat.jsx` is the Ask Bu chat; `offlineAnswers.js` holds the pre-written answers used when the live chat is off.
- `src/lib/bu.js`: small shared state for the chat and the tour.
- `api/ask-bu.js`: the Vercel function behind Ask Bu. `api/_knowledge.js` is everything Bu knows (edit it to change his answers); `api/_rateLimit.js` is the per-visitor limit.
- `src/lib/scroll.js`: smooth-scroll helpers and the scroll/pointer state the 3D scene reads every frame.
- `public/Richard-Puig-CV.pdf`: the CV served by the "Download CV" buttons.

The 3D scene is lazy-loaded so text paints first. Visitors with `prefers-reduced-motion` get no smooth scrolling and a calmer scene, and browsers without WebGL get a CSS gradient instead.

## Contact form

The form uses EmailJS. Provide these in `.env` (see `.env.example`):

`VITE_APP_EMAILJS_SERVICE_ID`, `VITE_APP_EMAILJS_TEMPLATE_ID`, `VITE_APP_EMAILJS_PUBLIC_KEY`

## Ask Bu (live chat)

Bu answers from `api/_knowledge.js` by calling the Claude API from `api/ask-bu.js`, and streams the reply. Set these in the Vercel project's Environment Variables, not in a committed file:

- `ANTHROPIC_API_KEY` (required). Without it the function returns 503 and the site uses Bu's pre-written answers, which is also what happens in `npm run dev`.
- `ASK_BU_MODEL` (optional) to pick another Claude model. Defaults to `claude-sonnet-5-5`.
- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (optional, recommended) so the rate limit is shared by every function instance. Without them each warm instance counts on its own.
- `ASK_BU_LIMIT_10MIN` (12), `ASK_BU_LIMIT_DAY` (40) and `ASK_BU_DAILY_CAP` (500 questions across all visitors) to tune the limits.
- `ASK_BU_ALLOWED_ORIGINS` (optional), comma-separated, if another domain should be allowed to call the function. The site's own domain always is.

Visitor IP addresses are hashed before they are counted. To try the function locally, use `vercel dev` with the variables in `.env.local` (git-ignored).
