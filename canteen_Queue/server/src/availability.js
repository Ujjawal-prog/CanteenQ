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

function isWithinHours(opensAt, closesAt, now) {
  if (!opensAt || !closesAt) return true;
  const current = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  if (opensAt <= closesAt) return current >= opensAt && current < closesAt;
  return current >= opensAt || current < closesAt;
}

export function getCanteenState(settings, now = new Date()) {
  const configured = settings || {};
  const hoursOpen = !configured.openingHoursEnabled
    || isWithinHours(configured.opensAt, configured.closesAt, now);
  const isOpen = (configured.status || 'open') === 'open' && hoursOpen;
  const status = isOpen ? 'open' : configured.status === 'temporarily_closed' ? 'temporarily_closed' : 'closed';
  return {
    status,
    isOpen,
    message: isOpen ? '' : configured.message || (hoursOpen ? 'The canteen is closed right now.' : 'The canteen is outside its opening hours.'),
    openingHoursEnabled: Boolean(configured.openingHoursEnabled),
    opensAt: configured.opensAt || '',
    closesAt: configured.closesAt || ''
  };
}

export function normalizeMenuAvailability(body, current = {}) {
  const update = { ...body };
  const statusProvided = Object.prototype.hasOwnProperty.call(body, 'availabilityStatus');
  const legacyAvailabilityProvided = Object.prototype.hasOwnProperty.call(body, 'isAvailable');
  if (!statusProvided && legacyAvailabilityProvided) {
    update.availabilityStatus = body.isAvailable === false ? 'sold_out' : 'available';
    update.availabilityStart = null;
    update.availabilityEnd = null;
  }
  if (update.availabilityStatus === 'scheduled') {
    const start = update.availabilityStart ?? current.availabilityStart;
    const end = update.availabilityEnd ?? current.availabilityEnd;
    const startDate = start ? new Date(start) : null;
    const endDate = end ? new Date(end) : null;
    if (!startDate || !endDate || Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || startDate >= endDate) {
      throw new Error('Scheduled availability needs a valid start and end time, with the end after the start.');
    }
    update.availabilityStart = startDate;
    update.availabilityEnd = endDate;
    update.isAvailable = startDate <= new Date() && new Date() < endDate;
  } else if (update.availabilityStatus) {
    update.availabilityStart = null;
    update.availabilityEnd = null;
    update.isAvailable = update.availabilityStatus === 'available';
  }
  return update;
}
