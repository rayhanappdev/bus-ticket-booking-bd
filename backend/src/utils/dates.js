// Date/time helpers. Journey dates are plain YYYY-MM-DD strings (Asia/Dhaka local).
const { badRequest } = require('./errors');
function toDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function todayString() { return toDateString(new Date()); }
function addDays(dateString, days) {
  const d = parseDate(dateString);
  d.setDate(d.getDate() + days);
  return toDateString(d);
}
function parseDate(dateString) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateString || ''));
  if (!m) throw badRequest('date must be in YYYY-MM-DD format');
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (toDateString(d) !== dateString) throw badRequest('date is not a real calendar date');
  return d;
}
function requireJourneyDate(value) {
  const date = String(value || todayString());
  parseDate(date);
  if (date < todayString()) throw badRequest('Journey date cannot be in the past');
  return date;
}
// "07:30" + date -> Date object; arrival may roll to the next day.
function departureDateTime(dateString, time) {
  const d = parseDate(dateString);
  const [h, min] = String(time).split(':').map(Number);
  d.setHours(h, min, 0, 0);
  return d;
}
function addMinutesToTime(time, minutes) {
  const [h, m] = String(time).split(':').map(Number);
  const total = (h * 60 + m + minutes) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}
module.exports = { toDateString, todayString, addDays, parseDate, requireJourneyDate, departureDateTime, addMinutesToTime, formatDuration };
