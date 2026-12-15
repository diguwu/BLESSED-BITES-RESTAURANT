import { formatTimeSlotLabel } from '../utils/array-helpers.js';

export function timeSlotLabelFilter() {
  return function formatSlot(value) {
    return formatTimeSlotLabel(value);
  };
}

export function statusTitleFilter() {
  return function formatStatus(value) {
    if (!value) return '';
    return String(value)
      .split(/[-_\s]+/)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };
}

export function seatSummaryFilter() {
  return function formatSeats(count) {
    const n = Number(count) || 0;
    return n === 1 ? '1 guest' : `${n} guests`;
  };
}
