// Count completed years from May 2022. Use the same anniversary worldwide
// for visitors and the server, regardless of their local time zones.
const calendar = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Manila",
  year: "numeric",
  month: "numeric",
});

export function getExperienceYears(now = new Date()) {
  const parts = calendar.formatToParts(now);
  const year = Number(parts.find((part) => part.type === "year").value);
  const month = Number(parts.find((part) => part.type === "month").value);
  return Math.max(0, year - 2022 - (month < 5 ? 1 : 0));
}
