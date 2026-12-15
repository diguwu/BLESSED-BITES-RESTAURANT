import { describe, expect, it } from 'vitest';
import {
  INITIAL_MENU_ITEMS,
  INITIAL_PROFILE,
  INITIAL_TABLES,
  createInitialReservations,
  formatIsoDate,
  getTodayIsoDate
} from '../src/data/seed-data.js';
import {
  buildMenuCategoryCounts,
  buildOrderStatusTabs,
  enrichTablesWithReservations,
  filterMenuItems,
  filterOrdersByStatus,
  filterTables,
  getFeaturedDishes,
  getUserBookings
} from '../src/utils/array-helpers.js';
import { createRestaurantStore } from '../src/services/store-core.js';
import { parseIsoToLocalDate } from '../src/directives/iso-date-input.directive.js';

describe('Blessed Bites Array Helpers (filter & map)', () => {
  it('uses Blessed Bites Restaurant as the default brand name', () => {
    expect(INITIAL_PROFILE.name).toBe('Blessed Bites Restaurant');
  });

  it('filters available vs reserved tables and enriches booking details', () => {
    const available = filterTables(INITIAL_TABLES, { status: 'available' });
    expect(available.map((t) => t.number)).toEqual(['Table 1', 'Table 3']);

    const reservations = createInitialReservations();
    const enriched = enrichTablesWithReservations(INITIAL_TABLES, reservations);
    const t2 = enriched.find((t) => t.id === 'T2');
    expect(t2.isBooked).toBe(true);
    expect(t2.bookedGuestName).toBe('Demo Guest');
    expect(t2.bookedGuestEmail).toBe('demo@gmail.com');
  });

  it('filters and counts menu items by course category', () => {
    const tabs = buildMenuCategoryCounts(INITIAL_MENU_ITEMS);
    expect(tabs.find((t) => t.name === 'All').count).toBe(10);
    expect(tabs.find((t) => t.name === 'Starters').count).toBe(3);
    expect(tabs.find((t) => t.name === 'Main Course').count).toBe(3);
    expect(tabs.find((t) => t.name === 'Desserts').count).toBe(2);
    expect(tabs.find((t) => t.name === 'Beverages').count).toBe(2);

    const starters = filterMenuItems(INITIAL_MENU_ITEMS, { category: 'Starters' });
    expect(starters).toHaveLength(3);
    expect(getFeaturedDishes(INITIAL_MENU_ITEMS)).toHaveLength(3);
  });

  it('filters customer bookings and order statuses', () => {
    const reservations = createInitialReservations();
    const bookings = getUserBookings(reservations, INITIAL_TABLES, {
      email: 'demo@gmail.com',
      name: 'Demo Guest',
      role: 'customer'
    });
    expect(bookings).toHaveLength(1);
    expect(bookings[0].tableTitle).toBe('Table 2');

    const orders = [
      { id: 'O1', status: 'New' },
      { id: 'O2', status: 'Preparing' }
    ];
    expect(filterOrdersByStatus(orders, 'Preparing')).toHaveLength(1);
    expect(buildOrderStatusTabs(orders).find((t) => t.label === 'All Orders').count).toBe(2);
  });
});

describe('Blessed Bites Store Lifecycle & Auth', () => {
  it('supports login, table booking, conflict check, and cancellation', () => {
    const store = createRestaurantStore();
    const today = getTodayIsoDate();

    const auth = store.loginLocal({
      email: 'demo@gmail.com',
      password: 'demo123',
      role: 'customer'
    });
    expect(auth.ok).toBe(true);

    const ownAuth = store.loginLocal({
      email: 'guest123@gmail.com',
      password: 'pass123',
      role: 'customer'
    });
    expect(ownAuth.ok).toBe(true);
    expect(ownAuth.user.email).toBe('guest123@gmail.com');

    const conflict = store.createReservation({
      tableId: 'T2',
      date: today,
      timeSlot: '16:23',
      partySize: 4
    });
    expect(conflict.ok).toBe(false);

    const booked = store.createReservation({
      tableId: 'T1',
      date: today,
      timeSlot: '19:30',
      partySize: 2
    });
    expect(booked.ok).toBe(true);
    expect(store.getState().tables.find((t) => t.id === 'T1').status).toBe('reserved');

    store.cancelReservation(booked.reservation.id);
    expect(store.getState().tables.find((t) => t.id === 'T1').status).toBe('available');
  });

  it('supports cart ordering and owner menu/table/profile management', () => {
    const store = createRestaurantStore();
    store.addToCart(INITIAL_MENU_ITEMS[0]);
    store.addToCart(INITIAL_MENU_ITEMS[0]);
    const placed = store.placeOrder('Delivery');
    expect(placed.ok).toBe(true);
    expect(placed.order.total).toBe(378);

    store.createTable({ number: 'Table 4', floor: 'Floor 2', capacity: 8 });
    expect(store.getState().tables).toHaveLength(4);

    store.createMenuItem({ name: 'Gulab Jamun', category: 'Desserts', price: 110 });
    expect(store.getState().menuItems).toHaveLength(11);

    store.updateProfile({ address: '99 Royal Spice Rd' });
    expect(store.getState().profile.address).toBe('99 Royal Spice Rd');
  });

  it('parses YYYY-MM-DD strings into local Date instances round-trip', () => {
    const parsed = parseIsoToLocalDate('2026-12-15');
    expect(parsed).toBeInstanceOf(Date);
    expect(formatIsoDate(parsed)).toBe('2026-12-15');
  });
});
