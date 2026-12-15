import { getExperienceYears } from "../../lib/experience.js";

// Pre-written answers Bu uses when the live chat isn't available
// (local dev, no API key set, or the service is busy).
const A = {
  stack:
    "Mostly C# and .NET Core APIs, Angular with TypeScript, and SQL Server. Around that: Azure Functions, Azure DevOps, GitHub Actions and Jenkins. On side projects he's used React, React Native with Expo, three.js and the Claude API.",
  buhat:
    "Buhat is Richard's own lifting and meal coach app. It's built for phones, Android and iPhone; the web version at buhat.app is mainly for quick demos. It builds a training and meal plan from a minute of questions, has Filipino food built in, and syncs with COROS watches. I'm its mascot too, but on this site I'm just his guide, so I can't see anyone's Buhat data.",
  work: "Since October 2024 he's been a software developer at UnifiedAR, a US company. He builds features on a customer payments platform, like AutoPay, saved payment methods and confirmation emails, across .NET Core, Azure Functions, SQL Server and Angular, and rolls them out behind feature flags.",
  get exp() {
    return `${getExperienceYears()} years across 4 companies: UnifiedAR, Flat Planet, VeritasPay and Ducen Infotek. The full timeline is in the Experience section.`;
  },
  ai: "He uses AI tools every day to code, debug and test. He also built Buhat's coach chat in TypeScript on the Claude API, using retrieval so answers come from the user's own plan.",
  me: "I'm Bu, the mascot from Buhat, here as Richard's guide. Usually I answer from his resume and project notes. Right now I'm in offline mode, so my answers are pre-written.",
  projects:
    "Besides Buhat: Tambayan, a 3D multiplayer hangout in the browser; Gastos, a private expense tracker for phones; and a couple of open-source references for Clean Architecture and REST APIs. They're all in the Work section.",
  contact: "Email him at puigrichardxx@gmail.com, or find him on GitHub and LinkedIn. His CV is in the Contact section.",
  where: "He's based in the Philippines and works remotely with a US team.",
  hi: "Hi! Ask me about Richard's stack, his projects or how to reach him.",
};

const RULES = [
  [/stack|tech|language|skill|framework|\.net|angular|sql/i, "stack"],
  [/buhat|fitness|coach|lift/i, "buhat"],
  [/unified|job|work at|payment|company|do at|current/i, "work"],
  [/experience|years|career|companies/i, "exp"],
  [/\bai\b|claude|llm|rag/i, "ai"],
  [/bu work|how do you|you work|are you|who are you/i, "me"],
  [/project|built|tambayan|gastos|portfolio/i, "projects"],
  [/contact|email|reach|hire|linkedin|cv|resume/i, "contact"],
  [/where|based|location|live/i, "where"],
  [/^(hi|hello|hey|yo)\b/i, "hi"],
];

export const offlineAnswer = (q) => {
  const r = RULES.find(([re]) => re.test(q));
  return r ? A[r[1]] : "I don't have a pre-written answer for that one. Try one of the suggestions, or email Richard at puigrichardxx@gmail.com.";
};
