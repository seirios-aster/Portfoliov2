import assert from "node:assert/strict";
import test from "node:test";

import { getSystemPrompt } from "../api/_knowledge.js";
import { offlineAnswer } from "../src/components/bu/offlineAnswers.js";
import { getExperienceYears } from "../src/lib/experience.js";

test("experience rounds up partial years from May 2022 in Manila", () => {
  assert.equal(getExperienceYears(new Date("2022-04-30T00:00:00Z")), 0);
  assert.equal(getExperienceYears(new Date("2022-05-01T00:00:00+08:00")), 0);
  assert.equal(getExperienceYears(new Date("2026-05-01T00:00:00+08:00")), 4);
  assert.equal(getExperienceYears(new Date("2026-07-01T00:00:00+08:00")), 5);
  assert.equal(getExperienceYears(new Date("2027-01-01T00:00:00+08:00")), 5);
  assert.equal(getExperienceYears(new Date("2027-05-31T15:59:59Z")), 5);
  assert.equal(getExperienceYears(new Date("2027-05-31T16:00:00Z")), 6);
  assert.equal(getExperienceYears(new Date("2027-07-01T00:00:00+08:00")), 6);
});

test("Bu updates at the month boundary even if the server stays running", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-05-31T23:59:59+08:00") });
  assert.match(getSystemPrompt(), /4 years of experience/);
  assert.match(offlineAnswer("How many years?"), /^4 years across 4 companies/);
  t.mock.timers.tick(1000);
  assert.match(getSystemPrompt(), /5 years of experience/);
  assert.match(offlineAnswer("How many years?"), /^5 years across 4 companies/);
});
