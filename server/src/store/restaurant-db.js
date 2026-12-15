import fs from 'node:fs';
import path from 'node:path';
import {
  INITIAL_MENU_ITEMS,
  INITIAL_PROFILE,
  INITIAL_TABLES,
  INITIAL_USERS,
  createInitialReservations,
  getTodayIsoDate
} from '../data/seed-data.js';

const VALID_TABLE_STATUSES = new Set(['available', 'reserved', 'occupied', 'cleaning']);
const VALID_ORDER_STATUSES = new Set(['New', 'Preparing', 'Out for Delivery', 'Delivered']);

function cloneDeep(value) {
  return JSON.parse(JSON.stringify(value));
}

function generateConfirmationCode(reservations) {
  const maxNum = reservations.reduce((max, item) => {
    const match = String(item.confirmationCode || '').match(/BB-(\d+)/);
    const num = match ? Number(match[1]) : 4100;
    return Math.max(max, num);
  }, 4100);
  return `BB-${maxNum + 1}`;
}

export function createRestaurantDb(dbFilePath = null) {
  let state = loadState();

  function buildSeedState() {
    return {
      profile: cloneDeep(INITIAL_PROFILE),
      users: cloneDeep(INITIAL_USERS),
      tables: cloneDeep(INITIAL_TABLES),
      reservations: createInitialReservations(),
      menuItems: cloneDeep(INITIAL_MENU_ITEMS),
      orders: []
    };
  }

  function loadState() {
    if (!dbFilePath) {
      return buildSeedState();
    }
    try {
      if (fs.existsSync(dbFilePath)) {
        const raw = fs.readFileSync(dbFilePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (
          Array.isArray(parsed.tables) &&
          Array.isArray(parsed.reservations) &&
          Array.isArray(parsed.menuItems)
        ) {
          return {
            ...buildSeedState(),
            ...parsed
          };
        }
      }
    } catch {
      // Fallback to fresh seed data
    }
    const seeded = buildSeedState();
    saveState(seeded);
    return seeded;
  }

  function saveState(nextState) {
    if (!dbFilePath) return;
    fs.mkdirSync(path.dirname(dbFilePath), { recursive: true });
    fs.writeFileSync(dbFilePath, JSON.stringify(nextState, null, 2), 'utf-8');
  }

  function getSnapshot() {
    return {
      profile: cloneDeep(state.profile),
      tables: cloneDeep(state.tables),
      reservations: cloneDeep(state.reservations),
      menuItems: cloneDeep(state.menuItems),
      orders: cloneDeep(state.orders)
    };
  }

  // Auth
  function login({ email, password, role }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail || !password) {
      return { ok: false, statusCode: 400, error: 'Email and password are required.' };
    }
    const existing = state.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (existing) {
      if (existing.password !== password) {
        return { ok: false, statusCode: 401, error: 'Invalid password for this account.' };
      }
      if (role && existing.role !== role) {
        return {
          ok: false,
          statusCode: 403,
          error: `This account is registered as ${existing.role}. Switch login mode.`
        };
      }
      return {
        ok: true,
        user: { id: existing.id, name: existing.name, email: existing.email, role: existing.role }
      };
    }

    // Allow customers to sign in directly with their own email (auto-register on first login)
    if (role !== 'owner') {
      return register({
        name: normalizedEmail.split('@')[0] || 'Guest',
        email: normalizedEmail,
        password
      });
    }
    return { ok: false, statusCode: 401, error: 'Owner account not found.' };
  }

  function register({ name, email, password }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim() || normalizedEmail.split('@')[0];
    if (!normalizedEmail || !password) {
      return { ok: false, statusCode: 400, error: 'Name, email, and password are required.' };
    }
    if (state.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return { ok: false, statusCode: 409, error: 'An account with this email already exists.' };
    }
    const newUser = {
      id: `USR-${Date.now().toString().slice(-5)}`,
      name: cleanName,
      email: normalizedEmail,
      password: String(password),
      role: 'customer'
    };
    state = { ...state, users: [...state.users, newUser] };
    saveState(state);
    return {
      ok: true,
      user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role }
    };
  }

  // Profile
  function updateProfile(updates) {
    state = {
      ...state,
      profile: {
        ...state.profile,
        ...updates
      }
    };
    saveState(state);
    return { ok: true, profile: cloneDeep(state.profile), state: getSnapshot() };
  }

  // Tables
  function getTables({ zone = 'All', status = 'all' } = {}) {
    return state.tables.filter((table) => {
      if (zone !== 'All' && table.zone !== zone) return false;
      if (status !== 'all' && table.status !== status) return false;
      return true;
    });
  }

  function createTable(payload) {
    const number = String(payload.number || payload.name || '').trim();
    if (!number) {
      return { ok: false, statusCode: 400, error: 'Table name/number is required.' };
    }
    const newTable = {
      id: `T-${Date.now().toString().slice(-4)}`,
      number,
      name: String(payload.name || number).trim(),
      floor: String(payload.floor || 'Floor 1').trim(),
      zone: String(payload.zone || 'Main Dining').trim(),
      capacity: Math.max(1, Number(payload.capacity) || 4),
      shape: payload.shape || 'rect',
      status: 'available',
      image: payload.image || '/images/dining-hero.jpg',
      note: String(payload.note || 'Custom dining table').trim()
    };
    state = { ...state, tables: [...state.tables, newTable] };
    saveState(state);
    return { ok: true, table: newTable, state: getSnapshot() };
  }

  function deleteTable(tableId) {
    const exists = state.tables.some((t) => t.id === tableId);
    if (!exists) {
      return { ok: false, statusCode: 404, error: 'Table not found.' };
    }
    state = {
      ...state,
      tables: state.tables.filter((t) => t.id !== tableId),
      reservations: state.reservations.map((r) =>
        r.tableId === tableId && r.status === 'confirmed'
          ? { ...r, tableId: null, status: 'waitlist' }
          : r
      )
    };
    saveState(state);
    return { ok: true, state: getSnapshot() };
  }

  function setTableStatus(tableId, nextStatus) {
    if (!VALID_TABLE_STATUSES.has(nextStatus)) {
      return { ok: false, statusCode: 400, error: `Invalid table status: ${nextStatus}` };
    }
    const target = state.tables.find((table) => table.id === tableId);
    if (!target) {
      return { ok: false, statusCode: 404, error: 'Table not found.' };
    }

    state = {
      ...state,
      tables: state.tables.map((table) =>
        table.id === tableId ? { ...table, status: nextStatus } : table
      )
    };
    saveState(state);
    return { ok: true, table: state.tables.find((t) => t.id === tableId), state: getSnapshot() };
  }

  // Reservations
  function validateTableAssignment({ tableId, date, timeSlot, partySize, excludeReservationId = null }) {
    if (!tableId) return { ok: true };
    const targetTable = state.tables.find((table) => table.id === tableId);
    if (!targetTable) {
      return { ok: false, statusCode: 404, error: 'Selected table does not exist.' };
    }
    if (Number(partySize) > targetTable.capacity) {
      return {
        ok: false,
        statusCode: 400,
        error: `${targetTable.number} seats up to ${targetTable.capacity} guests (party of ${partySize} is too large).`
      };
    }
    const conflict = state.reservations.find(
      (res) =>
        res.id !== excludeReservationId &&
        res.tableId === tableId &&
        res.date === date &&
        res.timeSlot === timeSlot &&
        (res.status === 'confirmed' || res.status === 'seated')
    );
    if (conflict) {
      return {
        ok: false,
        statusCode: 409,
        error: `${targetTable.number} is already booked for ${conflict.guestName} at ${timeSlot}.`
      };
    }
    return { ok: true };
  }

  function getReservations({ status = 'all', date = 'all' } = {}) {
    return state.reservations.filter((res) => {
      if (status !== 'all' && res.status !== status) return false;
      if (date !== 'all' && res.date !== date) return false;
      return true;
    });
  }

  function createReservation(payload) {
    const guestName = String(payload.guestName || '').trim();
    if (!guestName) {
      return { ok: false, statusCode: 400, error: 'Guest name is required.' };
    }

    const partySize = Math.max(1, Number(payload.partySize) || 2);
    const date = payload.date || getTodayIsoDate();
    const timeSlot = payload.timeSlot || '19:00';
    const tableId = payload.tableId || null;
    const status = payload.status || (tableId ? 'confirmed' : 'waitlist');

    const check = validateTableAssignment({ tableId, date, timeSlot, partySize });
    if (!check.ok) return check;

    const newReservation = {
      id: `RES-${Date.now().toString().slice(-5)}`,
      confirmationCode: generateConfirmationCode(state.reservations),
      guestName,
      guestEmail: String(payload.guestEmail || '').trim(),
      phone: String(payload.phone || '').trim() || '+1 (555) 234-5678',
      partySize,
      date,
      timeSlot,
      tableId,
      status,
      occasion: String(payload.occasion || '').trim() || 'Evening Dining',
      notes: String(payload.notes || '').trim(),
      createdAt: new Date().toISOString()
    };

    const nextTables = tableId
      ? state.tables.map((table) =>
          table.id === tableId
            ? { ...table, status: status === 'seated' ? 'occupied' : 'reserved' }
            : table
        )
      : state.tables;

    state = {
      ...state,
      tables: nextTables,
      reservations: [newReservation, ...state.reservations]
    };
    saveState(state);
    return { ok: true, reservation: newReservation, state: getSnapshot() };
  }

  function updateReservation(reservationId, updates) {
    const existing = state.reservations.find((res) => res.id === reservationId);
    if (!existing) {
      return { ok: false, statusCode: 404, error: 'Reservation not found.' };
    }

    const nextPartySize = Number(updates.partySize ?? existing.partySize);
    const nextDate = updates.date ?? existing.date;
    const nextTimeSlot = updates.timeSlot ?? existing.timeSlot;
    const nextTableId = updates.tableId !== undefined ? (updates.tableId || null) : existing.tableId;

    const check = validateTableAssignment({
      tableId: nextTableId,
      date: nextDate,
      timeSlot: nextTimeSlot,
      partySize: nextPartySize,
      excludeReservationId: reservationId
    });
    if (!check.ok) return check;

    const nextReservations = state.reservations.map((res) => {
      if (res.id !== reservationId) return res;
      const nextStatus =
        res.status === 'waitlist' && nextTableId && !updates.status
          ? 'confirmed'
          : (updates.status ?? res.status);
      return {
        ...res,
        ...updates,
        partySize: nextPartySize,
        date: nextDate,
        timeSlot: nextTimeSlot,
        tableId: nextTableId,
        status: nextStatus
      };
    });

    state = { ...state, reservations: nextReservations };
    saveState(state);
    return {
      ok: true,
      reservation: state.reservations.find((r) => r.id === reservationId),
      state: getSnapshot()
    };
  }

  function seatReservation(reservationId, preferredTableId = null) {
    const existing = state.reservations.find((res) => res.id === reservationId);
    if (!existing) {
      return { ok: false, statusCode: 404, error: 'Reservation not found.' };
    }
    const targetTableId = preferredTableId || existing.tableId;
    if (!targetTableId) {
      return { ok: false, statusCode: 400, error: 'Assign a table before seating this party.' };
    }
    const targetTable = state.tables.find((table) => table.id === targetTableId);
    if (!targetTable) {
      return { ok: false, statusCode: 404, error: 'Target table not found.' };
    }
    if (existing.partySize > targetTable.capacity) {
      return {
        ok: false,
        statusCode: 400,
        error: `${targetTable.number} only holds ${targetTable.capacity} guests.`
      };
    }

    state = {
      ...state,
      tables: state.tables.map((table) =>
        table.id === targetTableId ? { ...table, status: 'occupied' } : table
      ),
      reservations: state.reservations.map((res) =>
        res.id === reservationId ? { ...res, tableId: targetTableId, status: 'seated' } : res
      )
    };
    saveState(state);
    return {
      ok: true,
      reservation: state.reservations.find((r) => r.id === reservationId),
      state: getSnapshot()
    };
  }

  function completeReservation(reservationId) {
    const existing = state.reservations.find((res) => res.id === reservationId);
    if (!existing) {
      return { ok: false, statusCode: 404, error: 'Reservation not found.' };
    }

    state = {
      ...state,
      tables: existing.tableId
        ? state.tables.map((table) =>
            table.id === existing.tableId ? { ...table, status: 'available' } : table
          )
        : state.tables,
      reservations: state.reservations.map((res) =>
        res.id === reservationId ? { ...res, status: 'completed' } : res
      )
    };
    saveState(state);
    return {
      ok: true,
      reservation: state.reservations.find((r) => r.id === reservationId),
      state: getSnapshot()
    };
  }

  function cancelReservation(reservationId) {
    const existing = state.reservations.find((res) => res.id === reservationId);
    if (!existing) {
      return { ok: false, statusCode: 404, error: 'Reservation not found.' };
    }

    const nextReservations = state.reservations.map((res) =>
      res.id === reservationId ? { ...res, status: 'cancelled' } : res
    );

    const hasOtherActiveBooking = existing.tableId
      ? nextReservations.some(
          (res) =>
            res.tableId === existing.tableId &&
            (res.status === 'confirmed' || res.status === 'seated')
        )
      : false;

    const nextTables =
      existing.tableId && !hasOtherActiveBooking
        ? state.tables.map((table) =>
            table.id === existing.tableId ? { ...table, status: 'available' } : table
          )
        : state.tables;

    state = { ...state, tables: nextTables, reservations: nextReservations };
    saveState(state);
    return {
      ok: true,
      reservation: state.reservations.find((r) => r.id === reservationId),
      state: getSnapshot()
    };
  }

  // Menu & Dishes
  function createMenuItem(payload) {
    const name = String(payload.name || '').trim();
    if (!name) {
      return { ok: false, statusCode: 400, error: 'Dish name is required.' };
    }
    const newItem = {
      id: `M-${Date.now().toString().slice(-4)}`,
      name,
      category: String(payload.category || 'Main Course').trim(),
      price: Math.max(1, Number(payload.price) || 149),
      featured: Boolean(payload.featured),
      image: payload.image || '/images/dish-risotto.jpg',
      description: String(payload.description || '').trim()
    };
    state = { ...state, menuItems: [newItem, ...state.menuItems] };
    saveState(state);
    return { ok: true, item: newItem, state: getSnapshot() };
  }

  function updateMenuItem(itemId, updates) {
    const exists = state.menuItems.some((m) => m.id === itemId);
    if (!exists) {
      return { ok: false, statusCode: 404, error: 'Menu item not found.' };
    }
    state = {
      ...state,
      menuItems: state.menuItems.map((m) =>
        m.id === itemId
          ? {
              ...m,
              ...updates,
              price: updates.price !== undefined ? Math.max(1, Number(updates.price)) : m.price
            }
          : m
      )
    };
    saveState(state);
    return { ok: true, item: state.menuItems.find((m) => m.id === itemId), state: getSnapshot() };
  }

  function deleteMenuItem(itemId) {
    const exists = state.menuItems.some((m) => m.id === itemId);
    if (!exists) {
      return { ok: false, statusCode: 404, error: 'Menu item not found.' };
    }
    state = { ...state, menuItems: state.menuItems.filter((m) => m.id !== itemId) };
    saveState(state);
    return { ok: true, state: getSnapshot() };
  }

  // Customer Orders
  function createOrder(payload) {
    const items = Array.isArray(payload.items) ? payload.items : [];
    if (items.length === 0) {
      return { ok: false, statusCode: 400, error: 'Order must contain at least one dish.' };
    }
    const total = items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity || 1), 0);
    const newOrder = {
      id: `ORD-${Date.now().toString().slice(-4)}`,
      customerName: String(payload.customerName || 'Guest').trim(),
      customerEmail: String(payload.customerEmail || '').trim(),
      orderType: payload.orderType || 'Takeout',
      items,
      total,
      status: 'New',
      createdAt: new Date().toISOString()
    };
    state = { ...state, orders: [newOrder, ...state.orders] };
    saveState(state);
    return { ok: true, order: newOrder, state: getSnapshot() };
  }

  function updateOrderStatus(orderId, status) {
    if (!VALID_ORDER_STATUSES.has(status)) {
      return { ok: false, statusCode: 400, error: `Invalid order status: ${status}` };
    }
    const exists = state.orders.some((o) => o.id === orderId);
    if (!exists) {
      return { ok: false, statusCode: 404, error: 'Order not found.' };
    }
    state = {
      ...state,
      orders: state.orders.map((o) => (o.id === orderId ? { ...o, status } : o))
    };
    saveState(state);
    return { ok: true, order: state.orders.find((o) => o.id === orderId), state: getSnapshot() };
  }

  function resetDemoData() {
    state = buildSeedState();
    saveState(state);
    return getSnapshot();
  }

  return {
    getSnapshot,
    login,
    register,
    updateProfile,
    getTables,
    createTable,
    deleteTable,
    setTableStatus,
    getReservations,
    createReservation,
    updateReservation,
    seatReservation,
    completeReservation,
    cancelReservation,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem,
    createOrder,
    updateOrderStatus,
    resetDemoData
  };
}
