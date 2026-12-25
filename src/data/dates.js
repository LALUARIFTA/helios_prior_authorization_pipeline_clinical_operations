const formatters = {
  short: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }),
  full: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
  calendar: new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }),
};

export function localDateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function formatDueDate(key, style = 'short') {
  return formatters[style].format(new Date(`${key}T00:00:00`));
}

export function dueDateRange(filter, now = new Date()) {
  if (filter === 'All dates') return null;

  const start = new Date(now);
  if (filter === 'This week') {
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  }
  const end = new Date(start);
  end.setDate(end.getDate() + (filter === 'This week' ? 6 : 13));
  return [localDateKey(start), localDateKey(end)];
}
