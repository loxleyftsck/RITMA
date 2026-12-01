function localDateKey(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-');
}

function localTimeKey(date) {
  return [date.getHours(), date.getMinutes()].map(part => String(part).padStart(2, '0')).join(':');
}

export function reminderDue(reminderTime, now = new Date(), lastNotifiedDate = null) {
  if (typeof reminderTime !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(reminderTime)) return false;
  if (!(now instanceof Date) || Number.isNaN(now.valueOf())) return false;
  const today = localDateKey(now);
  if (lastNotifiedDate === today) return false;
  return localTimeKey(now) >= reminderTime;
}
