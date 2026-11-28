export function getItemAvailability(item, now = new Date()) {
  const status = item.availabilityStatus || (item.isAvailable === false ? 'sold_out' : 'available');
  if (status === 'scheduled') {
    const start = item.availabilityStart ? new Date(item.availabilityStart) : null;
    const end = item.availabilityEnd ? new Date(item.availabilityEnd) : null;
    const active = start && end && now >= start && now < end;
    return { available: Boolean(active), status: active ? 'available' : 'scheduled' };
  }
  return { available: status === 'available', status };
}

export function availabilityLabel(status) {
  return {
    available: 'Available',
    sold_out: 'Sold out',
    temporarily_unavailable: 'Temporarily unavailable',
    scheduled: 'Scheduled',
  }[status] || 'Available';
}

export function toLocalDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}
