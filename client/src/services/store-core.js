import {
  INITIAL_MENU_ITEMS,
  INITIAL_PROFILE,
  INITIAL_TABLES,
  INITIAL_USERS,
  createInitialReservations,
  getTodayIsoDate
} from '../data/seed-data.js';

const STORAGE_KEY = 'blessed_bites_state_v2';

function cloneDeep(value) {
  return JSON.parse(JSON.stringify(value));
}

function generateConfirmationCode(existingReservations) {
  const maxNum = existingReservations.reduce((max, item) => {
    const match = String(item.confirmationCode || '').match(/BB-(\d+)/);
    const num = match ? Number(match[1]) : 4100;
    return Math.max(max, num);
  }, 4100);
  return `BB-${maxNum + 1}`;
}

function buildDefaultState() {
  return {
    selectedDate: getTodayIsoDate(),
    profile: cloneDeep(INITIAL_PROFILE),
    users: cloneDeep(INITIAL_USERS),
    tables: cloneDeep(INITIAL_TABLES),
    reservations: createInitialReservations(),
    menuItems: cloneDeep(INITIAL_MENU_ITEMS),
    orders: [],
    currentUser: null,
    cart: [],
    toast: null
  };
}

export function createRestaurantStore(storage = null) {
  let state = loadInitialState();
  const listeners = new Set();

  function loadInitialState() {
    if (!storage) {
      return buildDefaultState();
    }
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return buildDefaultState();
      const parsed = JSON.parse(raw);
      return {
        ...buildDefaultState(),
        ...parsed,
        toast: null
      };
    } catch {
      return buildDefaultState();
    }
  }

  function persist() {
    if (!storage) return;
    try {
      const serializable = {
        selectedDate: state.selectedDate,
        profile: state.profile,
        users: state.users,
        tables: state.tables,
        reservations: state.reservations,
        menuItems: state.menuItems,
        orders: state.orders,
        currentUser: state.currentUser,
        cart: state.cart
      };
      storage.setItem(STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore quota errors
    }
  }

  function notify() {
    const snapshot = getState();
    listeners.forEach((listener) => listener(snapshot));
  }

  function commit(nextPartial, toastMessage = null, toastType = 'success') {
    state = {
      ...state,
      ...nextPartial,
      toast: toastMessage ? { id: Date.now(), message: toastMessage, type: toastType } : state.toast
    };
    persist();
    notify();
  }

  function getState() {
    return state;
  }

  function subscribe(listener) {
    listeners.add(listener);
    listener(getState());
    return () => listeners.delete(listener);
  }

  function clearToast() {
    if (!state.toast) return;
    state = { ...state, toast: null };
    notify();
  }

  function showToast(message, type = 'info') {
    state = { ...state, toast: { id: Date.now(), message, type } };
    notify();
  }

  // Auth
  function setCurrentUser(user) {
    commit({ currentUser: user }, `Welcome to ${state.profile.name}, ${user.name}.`, 'success');
  }

  function loginLocal({ email, password, role }) {
    const normalized = String(email || '').trim().toLowerCase();
    const match = state.users.find((u) => u.email.toLowerCase() === normalized);
    if (!match) {
      if (role === 'owner') {
        return { ok: false, error: 'Owner account not found.' };
      }
      return registerLocal({
        name: normalized.split('@')[0] || 'Guest',
        email: normalized,
        password
      });
    }
    if (match.password !== password) {
      return { ok: false, error: 'Incorrect password.' };
    }
    if (role && match.role !== role) {
      return { ok: false, error: `Please switch to ${match.role} login mode for this account.` };
    }
    const user = { id: match.id, name: match.name, email: match.email, role: match.role };
    setCurrentUser(user);
    return { ok: true, user };
  }

  function registerLocal({ name, email, password }) {
    const normalized = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim() || normalized.split('@')[0];
    if (!normalized || !password) {
      return { ok: false, error: 'Email and password are required.' };
    }
    if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const newUser = {
      id: `USR-${Date.now().toString().slice(-5)}`,
      name: cleanName,
      email: normalized,
      password: String(password),
      role: 'customer'
    };
    const publicUser = { id: newUser.id, name: newUser.name, email: newUser.email, role: 'customer' };
    commit(
      { users: [...state.users, newUser], currentUser: publicUser },
      `Account created! Welcome, ${cleanName}.`,
      'success'
    );
    return { ok: true, user: publicUser };
  }

  function logout() {
    commit({ currentUser: null, cart: [] }, 'You have been logged out.', 'info');
  }

  // Table booking & management
  function validateTableAssignment({ tableId, date, timeSlot, partySize, excludeReservationId = null }) {
    if (!tableId) return { ok: true };
    const targetTable = state.tables.find((t) => t.id === tableId);
    if (!targetTable) return { ok: false, error: 'Selected table does not exist.' };
    if (Number(partySize) > targetTable.capacity) {
      return {
        ok: false,
        error: `${targetTable.number} seats up to ${targetTable.capacity} guests.`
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
        error: `${targetTable.number} is already booked at ${timeSlot}.`
      };
    }
    return { ok: true };
  }

  function createReservation(payload) {
    const guestName = String(payload.guestName || state.currentUser?.name || '').trim();
    if (!guestName) return { ok: false, error: 'Guest name is required.' };

    const partySize = Math.max(1, Number(payload.partySize) || 2);
    const date = payload.date || getTodayIsoDate();
    const timeSlot = payload.timeSlot || '19:30';
    const tableId = payload.tableId || null;
    const check = validateTableAssignment({ tableId, date, timeSlot, partySize });
    if (!check.ok) {
      showToast(check.error, 'error');
      return check;
    }

    const newReservation = {
      id: `RES-${Date.now().toString().slice(-5)}`,
      confirmationCode: generateConfirmationCode(state.reservations),
      guestName,
      guestEmail: String(payload.guestEmail || state.currentUser?.email || '').trim(),
      phone: String(payload.phone || state.profile.phone).trim(),
      partySize,
      date,
      timeSlot,
      tableId,
      status: tableId ? 'confirmed' : 'waitlist',
      occasion: String(payload.occasion || 'Evening Dining').trim(),
      notes: String(payload.notes || '').trim(),
      createdAt: new Date().toISOString()
    };

    const nextTables = tableId
      ? state.tables.map((t) => (t.id === tableId ? { ...t, status: 'reserved' } : t))
      : state.tables;

    commit(
      { reservations: [newReservation, ...state.reservations], tables: nextTables },
      `Table booked! Confirmation ${newReservation.confirmationCode}.`,
      'success'
    );
    return { ok: true, reservation: newReservation };
  }

  function cancelReservation(reservationId) {
    const existing = state.reservations.find((r) => r.id === reservationId);
    if (!existing) return { ok: false, error: 'Booking not found.' };

    const nextReservations = state.reservations.map((r) =>
      r.id === reservationId ? { ...r, status: 'cancelled' } : r
    );
    const stillBooked = existing.tableId
      ? nextReservations.some(
          (r) => r.tableId === existing.tableId && (r.status === 'confirmed' || r.status === 'seated')
        )
      : false;
    const nextTables =
      existing.tableId && !stillBooked
        ? state.tables.map((t) => (t.id === existing.tableId ? { ...t, status: 'available' } : t))
        : state.tables;

    commit(
      { reservations: nextReservations, tables: nextTables },
      'Booking cancelled and table freed.',
      'info'
    );
    return { ok: true };
  }

  function createTable(payload) {
    const number = String(payload.number || payload.name || '').trim();
    if (!number) return { ok: false, error: 'Table name is required.' };
    const newTable = {
      id: `T-${Date.now().toString().slice(-4)}`,
      number,
      name: String(payload.name || number).trim(),
      floor: String(payload.floor || 'Floor 1').trim(),
      zone: String(payload.zone || 'Main Dining').trim(),
      capacity: Math.max(1, Number(payload.capacity) || 4),
      shape: 'rect',
      status: 'available',
      image: payload.image || '/images/dining-hero.jpg',
      note: String(payload.note || 'Dining table').trim()
    };
    commit({ tables: [...state.tables, newTable] }, `${newTable.number} added to floor.`, 'success');
    return { ok: true, table: newTable };
  }

  function deleteTable(tableId) {
    const target = state.tables.find((t) => t.id === tableId);
    if (!target) return { ok: false, error: 'Table not found.' };
    commit(
      {
        tables: state.tables.filter((t) => t.id !== tableId),
        reservations: state.reservations.map((r) =>
          r.tableId === tableId && r.status === 'confirmed'
            ? { ...r, tableId: null, status: 'cancelled' }
            : r
        )
      },
      `${target.number} removed.`,
      'info'
    );
    return { ok: true };
  }

  function setTableStatus(tableId, status) {
    commit(
      {
        tables: state.tables.map((t) => (t.id === tableId ? { ...t, status } : t))
      },
      `Table status updated to ${status}.`,
      'success'
    );
    return { ok: true };
  }

  // Cart & Orders
  function addToCart(menuItem) {
    const existing = state.cart.find((c) => c.id === menuItem.id);
    const nextCart = existing
      ? state.cart.map((c) => (c.id === menuItem.id ? { ...c, quantity: c.quantity + 1 } : c))
      : [...state.cart, { id: menuItem.id, name: menuItem.name, price: menuItem.price, image: menuItem.image, quantity: 1 }];
    commit({ cart: nextCart }, `Added ${menuItem.name} to order.`, 'success');
  }

  function updateCartQty(itemId, delta) {
    const nextCart = state.cart
      .map((c) => (c.id === itemId ? { ...c, quantity: c.quantity + delta } : c))
      .filter((c) => c.quantity > 0);
    commit({ cart: nextCart });
  }

  function placeOrder(orderType = 'Takeout') {
    if (state.cart.length === 0) return { ok: false, error: 'Your cart is empty.' };
    const total = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const newOrder = {
      id: `ORD-${Date.now().toString().slice(-4)}`,
      customerName: state.currentUser?.name || 'Guest',
      customerEmail: state.currentUser?.email || '',
      orderType,
      items: cloneDeep(state.cart),
      total,
      status: 'New',
      createdAt: new Date().toISOString()
    };
    commit(
      { orders: [newOrder, ...state.orders], cart: [] },
      `Order ${newOrder.id} sent to Blessed Bites kitchen!`,
      'success'
    );
    return { ok: true, order: newOrder };
  }

  function updateOrderStatus(orderId, status) {
    commit(
      {
        orders: state.orders.map((o) => (o.id === orderId ? { ...o, status } : o))
      },
      `Order ${orderId} marked ${status}.`,
      'success'
    );
    return { ok: true };
  }

  // Menu & Profile
  function createMenuItem(payload) {
    const name = String(payload.name || '').trim();
    if (!name) return { ok: false, error: 'Dish name is required.' };
    const newItem = {
      id: `M-${Date.now().toString().slice(-4)}`,
      name,
      category: payload.category || 'Main Course',
      price: Math.max(1, Number(payload.price) || 149),
      featured: Boolean(payload.featured),
      image: payload.image || '/images/dish-risotto.jpg',
      description: String(payload.description || '').trim()
    };
    commit({ menuItems: [newItem, ...state.menuItems] }, `${name} added to menu.`, 'success');
    return { ok: true, item: newItem };
  }

  function updateMenuItem(itemId, updates) {
    commit(
      {
        menuItems: state.menuItems.map((m) =>
          m.id === itemId
            ? { ...m, ...updates, price: updates.price !== undefined ? Math.max(1, Number(updates.price)) : m.price }
            : m
        )
      },
      `Dish updated.`,
      'success'
    );
    return { ok: true };
  }

  function deleteMenuItem(itemId) {
    commit(
      { menuItems: state.menuItems.filter((m) => m.id !== itemId) },
      'Dish removed from catalog.',
      'info'
    );
    return { ok: true };
  }

  function updateProfile(updates) {
    commit(
      { profile: { ...state.profile, ...updates } },
      'Restaurant profile updated.',
      'success'
    );
    return { ok: true };
  }

  function hydrateFromServer(serverState) {
    if (!serverState || !Array.isArray(serverState.tables)) return;
    commit({
      profile: serverState.profile || state.profile,
      tables: serverState.tables,
      reservations: serverState.reservations || state.reservations,
      menuItems: serverState.menuItems || state.menuItems,
      orders: serverState.orders || state.orders
    });
  }

  function resetDemoData() {
    const fresh = buildDefaultState();
    commit(
      {
        profile: fresh.profile,
        tables: fresh.tables,
        reservations: fresh.reservations,
        menuItems: fresh.menuItems,
        orders: []
      },
      'Demo data restored.',
      'info'
    );
  }

  return {
    getState,
    subscribe,
    clearToast,
    showToast,
    setCurrentUser,
    loginLocal,
    registerLocal,
    logout,
    createReservation,
    cancelReservation,
    createTable,
    deleteTable,
    setTableStatus,
    addToCart,
    updateCartQty,
    placeOrder,
    updateOrderStatus,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem,
    updateProfile,
    hydrateFromServer,
    resetDemoData
  };
}
