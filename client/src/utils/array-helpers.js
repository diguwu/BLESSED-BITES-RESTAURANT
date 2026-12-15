import { MENU_CATEGORIES, ORDER_STATUSES, TIME_SLOTS } from '../data/seed-data.js';

const ACTIVE_BOOKING_STATUSES = ['confirmed', 'seated'];

export function formatTimeSlotLabel(timeValue) {
  const match = TIME_SLOTS.find((slot) => slot.value === timeValue);
  return match ? match.label : timeValue;
}

export function formatDisplayDate(isoDate) {
  if (!isoDate) return '';
  const match = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  const dateObj = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return dateObj.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

/**
 * Filters tables by status or floor using Array.prototype.filter.
 */
export function filterTables(tables, { status = 'all', floor = 'All', minCapacity = 0 } = {}) {
  const cap = Number(minCapacity) || 0;
  return tables.filter((table) => {
    if (status !== 'all' && table.status !== status) return false;
    if (floor !== 'All' && table.floor !== floor) return false;
    if (cap > 0 && table.capacity < cap) return false;
    return true;
  });
}

/**
 * Maps tables into enriched view models with live active booking metadata.
 */
export function enrichTablesWithReservations(tables, reservations) {
  return tables.map((table) => {
    const activeBooking = reservations.find(
      (res) => res.tableId === table.id && ACTIVE_BOOKING_STATUSES.includes(res.status)
    ) || null;

    return {
      ...table,
      isBooked: table.status !== 'available',
      activeBooking,
      bookedGuestName: activeBooking ? activeBooking.guestName : null,
      bookedGuestEmail: activeBooking ? activeBooking.guestEmail : null,
      bookedDateDisplay: activeBooking ? formatDisplayDate(activeBooking.date) : null,
      bookedTime: activeBooking ? activeBooking.timeSlot : null
    };
  });
}

/**
 * Filters and maps bookings belonging to the signed-in customer (or all if admin).
 */
export function getUserBookings(reservations, tables, user) {
  const tablesById = tables.reduce((acc, t) => {
    acc[t.id] = t;
    return acc;
  }, {});

  const userEmail = String(user?.email || '').trim().toLowerCase();
  const userName = String(user?.name || '').trim().toLowerCase();

  return reservations
    .filter((res) => {
      if (res.status === 'cancelled') return false;
      if (!user || user.role === 'owner') return true;
      const resEmail = String(res.guestEmail || '').trim().toLowerCase();
      const resName = String(res.guestName || '').trim().toLowerCase();
      return (userEmail && resEmail === userEmail) || (userName && resName === userName);
    })
    .map((res) => {
      const tbl = res.tableId ? tablesById[res.tableId] : null;
      return {
        ...res,
        tableTitle: tbl ? tbl.number : 'Unassigned Table',
        tableFloor: tbl ? tbl.floor : 'Floor 1',
        formattedDate: formatDisplayDate(res.date)
      };
    });
}

/**
 * Filters menu dishes by course category and optional search query using filter().
 */
export function filterMenuItems(menuItems, { category = 'All', query = '' } = {}) {
  const q = String(query).trim().toLowerCase();
  return menuItems
    .filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (q) {
        const hay = `${item.name} ${item.category} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .map((item) => ({
      ...item,
      categorySlug: item.category.toLowerCase().replace(/\s+/g, '-')
    }));
}

/**
 * Computes menu course filter tabs with live item counts via map() & filter().
 */
export function buildMenuCategoryCounts(menuItems) {
  const categories = ['All', ...MENU_CATEGORIES];
  return categories.map((cat) => ({
    name: cat,
    count:
      cat === 'All'
        ? menuItems.length
        : menuItems.filter((item) => item.category === cat).length
  }));
}

/**
 * Filters featured dishes for the "From our kitchen" homepage section.
 */
export function getFeaturedDishes(menuItems) {
  const featured = menuItems.filter((item) => item.featured);
  return (featured.length > 0 ? featured : menuItems.slice(0, 3)).map((item) => ({
    ...item,
    categorySlug: item.category.toLowerCase().replace(/\s+/g, '-')
  }));
}

/**
 * Filters customer food orders by status and computes tab counts via filter() & map().
 */
export function filterOrdersByStatus(orders, statusFilter = 'All Orders') {
  if (statusFilter === 'All Orders') return orders;
  return orders.filter((order) => order.status === statusFilter);
}

export function buildOrderStatusTabs(orders) {
  const statuses = ['All Orders', ...ORDER_STATUSES];
  return statuses.map((label) => ({
    label,
    count:
      label === 'All Orders'
        ? orders.length
        : orders.filter((order) => order.status === label).length
  }));
}
