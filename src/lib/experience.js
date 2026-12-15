// Use the same calendar month for visitors and the server.
const calendar = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Manila",
  year: "numeric",
  month: "numeric",
});

export function getExperienceYears(now = new Date()) {
  const parts = calendar.formatToParts(now);
  const year = Number(parts.find((part) => part.type === "year").value);
  const month = Number(parts.find((part) => part.type === "month").value);
  const monthsSinceStart = (year - 2022) * 12 + (month - 5);
  return Math.max(0, Math.ceil(monthsSinceStart / 12));
}
