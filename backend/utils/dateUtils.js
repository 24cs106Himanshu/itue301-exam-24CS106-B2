/**
 * Parses a date input (e.g., "YYYY-MM-DD" or ISO string) into a UTC midnight Date object.
 * Returns null if the input is not a valid calendar date.
 */
function parseUtcMidnight(dateInput) {
  if (!dateInput) return null;

  if (typeof dateInput === 'string') {
    const isoDatePrefix = dateInput.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoDatePrefix) {
      const year = Number(isoDatePrefix[1]);
      const month = Number(isoDatePrefix[2]);
      const day = Number(isoDatePrefix[3]);
      const utcDate = new Date(Date.UTC(year, month - 1, day));
      // Guard against rollover like 2026-02-31 becoming March 3
      if (
        utcDate.getUTCFullYear() !== year ||
        utcDate.getUTCMonth() !== month - 1 ||
        utcDate.getUTCDate() !== day
      ) {
        return null;
      }
      return utcDate;
    }
  }

  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(
    Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate())
  );
}

/**
 * Returns today's local calendar date normalized to UTC midnight
 * so comparisons against YYYY-MM-DD inputs match the user's current day.
 */
function getTodayUtcMidnight() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

module.exports = { parseUtcMidnight, getTodayUtcMidnight };
