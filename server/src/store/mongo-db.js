import mongoose from 'mongoose';
import {
  INITIAL_MENU_ITEMS,
  INITIAL_PROFILE,
  INITIAL_TABLES,
  INITIAL_USERS,
  createInitialReservations,
  getTodayIsoDate
} from '../data/seed-data.js';
import {
  MenuItemModel,
  OrderModel,
  ProfileModel,
  ReservationModel,
  TableModel,
  UserModel
} from '../models/restaurant.models.js';

const VALID_TABLE_STATUSES = new Set(['available', 'reserved', 'occupied', 'cleaning']);
const VALID_ORDER_STATUSES = new Set(['New', 'Preparing', 'Out for Delivery', 'Delivered']);

function stripMongoFields(doc) {
  if (!doc) return doc;
  const { _id, __v, createdAt: _c, updatedAt: _u, key: _k, ...rest } = doc;
  return rest;
}

function generateConfirmationCode(reservations) {
  const maxNum = reservations.reduce((max, item) => {
    const match = String(item.confirmationCode || '').match(/BB-(\d+)/);
    const num = match ? Number(match[1]) : 4100;
    return Math.max(max, num);
  }, 4100);
  return `BB-${maxNum + 1}`;
}

export async function createMongoRestaurantDb(mongoUri) {
  await mongoose.connect(mongoUri);

  async function seedIfEmpty() {
    const [profileCount, userCount, tableCount, menuCount] = await Promise.all([
      ProfileModel.countDocuments(),
      UserModel.countDocuments(),
      TableModel.countDocuments(),
      MenuItemModel.countDocuments()
    ]);

    if (profileCount === 0) {
      await ProfileModel.create({ key: 'primary', ...INITIAL_PROFILE });
    }
    if (userCount === 0) {
      await UserModel.insertMany(INITIAL_USERS);
    } else {
      await UserModel.updateOne(
        { email: 'demo@gmail.com' },
        { $setOnInsert: { ...INITIAL_USERS[0], id: 'USR-DEMO' } },
        { upsert: true }
      );
    }
    if (tableCount === 0) {
      await TableModel.insertMany(INITIAL_TABLES);
    }
    if (menuCount === 0) {
      await MenuItemModel.insertMany(INITIAL_MENU_ITEMS);
    }
    const resCount = await ReservationModel.countDocuments();
    if (resCount === 0 && tableCount === 0) {
      await ReservationModel.insertMany(createInitialReservations());
    }
  }

  await seedIfEmpty();

  async function getSnapshot() {
    const [profileDoc, tables, reservations, menuItems, orders] = await Promise.all([
      ProfileModel.findOne({ key: 'primary' }).lean(),
      TableModel.find().sort({ id: 1 }).lean(),
      ReservationModel.find().sort({ createdAt: -1 }).lean(),
      MenuItemModel.find().sort({ id: 1 }).lean(),
      OrderModel.find().sort({ createdAt: -1 }).lean()
    ]);

    return {
      profile: profileDoc ? stripMongoFields(profileDoc) : { ...INITIAL_PROFILE },
      tables: tables.map(stripMongoFields),
      reservations: reservations.map((r) => {
        const { _id, __v, ...rest } = r;
        return rest;
      }),
      menuItems: menuItems.map(stripMongoFields),
      orders: orders.map((o) => {
        const { _id, __v, ...rest } = o;
        return rest;
      })
    };
  }

  async function login({ email, password, role }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail || !password) {
      return { ok: false, statusCode: 400, error: 'Email and password are required.' };
    }
    const existing = await UserModel.findOne({ email: normalizedEmail }).lean();
    if (!existing) {
      if (role === 'owner') {
        return {
          ok: false,
          statusCode: 401,
          error: 'Owner account not found. Use admin@blessedbites.com.'
        };
      }
      const inferredName = normalizedEmail.split('@')[0] || 'Guest';
      const created = await UserModel.create({
        id: `USR-${Date.now().toString().slice(-5)}`,
        name: inferredName,
        email: normalizedEmail,
        password: String(password),
        role: 'customer'
      });
      return {
        ok: true,
        user: { id: created.id, name: created.name, email: created.email, role: created.role }
      };
    }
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

  async function register({ name, email, password }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim() || normalizedEmail.split('@')[0];
    if (!normalizedEmail || !password) {
      return { ok: false, statusCode: 400, error: 'Name, email, and password are required.' };
    }
    const existing = await UserModel.findOne({ email: normalizedEmail }).lean();
    if (existing) {
      return { ok: false, statusCode: 409, error: 'An account with this email already exists.' };
    }
    const created = await UserModel.create({
      id: `USR-${Date.now().toString().slice(-5)}`,
      name: cleanName,
      email: normalizedEmail,
      password: String(password),
      role: 'customer'
    });
    return {
      ok: true,
      user: { id: created.id, name: created.name, email: created.email, role: created.role }
    };
  }

  async function updateProfile(updates) {
    const updated = await ProfileModel.findOneAndUpdate(
      { key: 'primary' },
      { $set: updates },
      { new: true, upsert: true }
    ).lean();
    return { ok: true, profile: stripMongoFields(updated), state: await getSnapshot() };
  }

  async function getTables({ zone = 'All', status = 'all' } = {}) {
    const query = {};
    if (zone !== 'All') query.zone = zone;
    if (status !== 'all') query.status = status;
    const docs = await TableModel.find(query).sort({ id: 1 }).lean();
    return docs.map(stripMongoFields);
  }

  async function createTable(payload) {
    const number = String(payload.number || payload.name || '').trim();
    if (!number) {
      return { ok: false, statusCode: 400, error: 'Table name/number is required.' };
    }
    const created = await TableModel.create({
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
    });
    return { ok: true, table: stripMongoFields(created.toObject()), state: await getSnapshot() };
  }

  async function deleteTable(tableId) {
    const deleted = await TableModel.findOneAndDelete({ id: tableId }).lean();
    if (!deleted) {
      return { ok: false, statusCode: 404, error: 'Table not found.' };
    }
    await ReservationModel.updateMany(
      { tableId, status: 'confirmed' },
      { $set: { tableId: null, status: 'waitlist' } }
    );
    return { ok: true, state: await getSnapshot() };
  }

  async function setTableStatus(tableId, nextStatus) {
    if (!VALID_TABLE_STATUSES.has(nextStatus)) {
      return { ok: false, statusCode: 400, error: `Invalid table status: ${nextStatus}` };
    }
    const updated = await TableModel.findOneAndUpdate(
      { id: tableId },
      { $set: { status: nextStatus } },
      { new: true }
    ).lean();
    if (!updated) {
      return { ok: false, statusCode: 404, error: 'Table not found.' };
    }
    return { ok: true, table: stripMongoFields(updated), state: await getSnapshot() };
  }

  async function validateTableAssignment({
    tableId,
    date,
    timeSlot,
    partySize,
    excludeReservationId = null
  }) {
    if (!tableId) return { ok: true };
    const targetTable = await TableModel.findOne({ id: tableId }).lean();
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
    const conflictQuery = {
      tableId,
      date,
      timeSlot,
      status: { $in: ['confirmed', 'seated'] }
    };
    if (excludeReservationId) {
      conflictQuery.id = { $ne: excludeReservationId };
    }
    const conflict = await ReservationModel.findOne(conflictQuery).lean();
    if (conflict) {
      return {
        ok: false,
        statusCode: 409,
        error: `${targetTable.number} is already booked for ${conflict.guestName} at ${timeSlot}.`
      };
    }
    return { ok: true };
  }

  async function getReservations({ status = 'all', date = 'all' } = {}) {
    const query = {};
    if (status !== 'all') query.status = status;
    if (date !== 'all') query.date = date;
    const docs = await ReservationModel.find(query).sort({ createdAt: -1 }).lean();
    return docs.map(({ _id, __v, ...rest }) => rest);
  }

  async function createReservation(payload) {
    const guestName = String(payload.guestName || '').trim();
    if (!guestName) {
      return { ok: false, statusCode: 400, error: 'Guest name is required.' };
    }

    const partySize = Math.max(1, Number(payload.partySize) || 2);
    const date = payload.date || getTodayIsoDate();
    const timeSlot = payload.timeSlot || '19:00';
    const tableId = payload.tableId || null;
    const status = payload.status || (tableId ? 'confirmed' : 'waitlist');

    const check = await validateTableAssignment({ tableId, date, timeSlot, partySize });
    if (!check.ok) return check;

    const existingAll = await ReservationModel.find().select('confirmationCode').lean();
    const created = await ReservationModel.create({
      id: `RES-${Date.now().toString().slice(-5)}`,
      confirmationCode: generateConfirmationCode(existingAll),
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
    });

    if (tableId) {
      await TableModel.updateOne(
        { id: tableId },
        { $set: { status: status === 'seated' ? 'occupied' : 'reserved' } }
      );
    }

    const { _id, __v, ...reservation } = created.toObject();
    return { ok: true, reservation, state: await getSnapshot() };
  }

  async function updateReservation(reservationId, updates) {
    const existing = await ReservationModel.findOne({ id: reservationId }).lean();
    if (!existing) {
      return { ok: false, statusCode: 404, error: 'Reservation not found.' };
    }

    const nextPartySize = Number(updates.partySize ?? existing.partySize);
    const nextDate = updates.date ?? existing.date;
    const nextTimeSlot = updates.timeSlot ?? existing.timeSlot;
    const nextTableId = updates.tableId !== undefined ? updates.tableId || null : existing.tableId;

    const check = await validateTableAssignment({
      tableId: nextTableId,
      date: nextDate,
      timeSlot: nextTimeSlot,
      partySize: nextPartySize,
      excludeReservationId: reservationId
    });
    if (!check.ok) return check;

    const nextStatus =
      existing.status === 'waitlist' && nextTableId && !updates.status
        ? 'confirmed'
        : updates.status ?? existing.status;

    const updated = await ReservationModel.findOneAndUpdate(
      { id: reservationId },
      {
        $set: {
          ...updates,
          partySize: nextPartySize,
          date: nextDate,
          timeSlot: nextTimeSlot,
          tableId: nextTableId,
          status: nextStatus
        }
      },
      { new: true }
    ).lean();

    const { _id, __v, ...reservation } = updated;
    return { ok: true, reservation, state: await getSnapshot() };
  }

  async function seatReservation(reservationId, preferredTableId = null) {
    const existing = await ReservationModel.findOne({ id: reservationId }).lean();
    if (!existing) {
      return { ok: false, statusCode: 404, error: 'Reservation not found.' };
    }
    const targetTableId = preferredTableId || existing.tableId;
    if (!targetTableId) {
      return { ok: false, statusCode: 400, error: 'Assign a table before seating this party.' };
    }
    const targetTable = await TableModel.findOne({ id: targetTableId }).lean();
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

    await TableModel.updateOne({ id: targetTableId }, { $set: { status: 'occupied' } });
    const updated = await ReservationModel.findOneAndUpdate(
      { id: reservationId },
      { $set: { tableId: targetTableId, status: 'seated' } },
      { new: true }
    ).lean();

    const { _id, __v, ...reservation } = updated;
    return { ok: true, reservation, state: await getSnapshot() };
  }

  async function completeReservation(reservationId) {
    const existing = await ReservationModel.findOne({ id: reservationId }).lean();
    if (!existing) {
      return { ok: false, statusCode: 404, error: 'Reservation not found.' };
    }
    if (existing.tableId) {
      await TableModel.updateOne({ id: existing.tableId }, { $set: { status: 'available' } });
    }
    const updated = await ReservationModel.findOneAndUpdate(
      { id: reservationId },
      { $set: { status: 'completed' } },
      { new: true }
    ).lean();
    const { _id, __v, ...reservation } = updated;
    return { ok: true, reservation, state: await getSnapshot() };
  }

  async function cancelReservation(reservationId) {
    const existing = await ReservationModel.findOne({ id: reservationId }).lean();
    if (!existing) {
      return { ok: false, statusCode: 404, error: 'Reservation not found.' };
    }
    const updated = await ReservationModel.findOneAndUpdate(
      { id: reservationId },
      { $set: { status: 'cancelled' } },
      { new: true }
    ).lean();

    if (existing.tableId) {
      const otherActive = await ReservationModel.findOne({
        tableId: existing.tableId,
        status: { $in: ['confirmed', 'seated'] }
      }).lean();
      if (!otherActive) {
        await TableModel.updateOne({ id: existing.tableId }, { $set: { status: 'available' } });
      }
    }

    const { _id, __v, ...reservation } = updated;
    return { ok: true, reservation, state: await getSnapshot() };
  }

  async function createMenuItem(payload) {
    const name = String(payload.name || '').trim();
    if (!name) {
      return { ok: false, statusCode: 400, error: 'Dish name is required.' };
    }
    const created = await MenuItemModel.create({
      id: `M-${Date.now().toString().slice(-4)}`,
      name,
      category: String(payload.category || 'Main Course').trim(),
      price: Math.max(1, Number(payload.price) || 149),
      featured: Boolean(payload.featured),
      image: payload.image || '/images/dish-risotto.jpg',
      description: String(payload.description || '').trim()
    });
    return { ok: true, item: stripMongoFields(created.toObject()), state: await getSnapshot() };
  }

  async function updateMenuItem(itemId, updates) {
    const cleanUpdates = { ...updates };
    if (cleanUpdates.price !== undefined) {
      cleanUpdates.price = Math.max(1, Number(cleanUpdates.price));
    }
    const updated = await MenuItemModel.findOneAndUpdate(
      { id: itemId },
      { $set: cleanUpdates },
      { new: true }
    ).lean();
    if (!updated) {
      return { ok: false, statusCode: 404, error: 'Menu item not found.' };
    }
    return { ok: true, item: stripMongoFields(updated), state: await getSnapshot() };
  }

  async function deleteMenuItem(itemId) {
    const deleted = await MenuItemModel.findOneAndDelete({ id: itemId }).lean();
    if (!deleted) {
      return { ok: false, statusCode: 404, error: 'Menu item not found.' };
    }
    return { ok: true, state: await getSnapshot() };
  }

  async function createOrder(payload) {
    const items = Array.isArray(payload.items) ? payload.items : [];
    if (items.length === 0) {
      return { ok: false, statusCode: 400, error: 'Order must contain at least one dish.' };
    }
    const total = items.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.quantity || 1),
      0
    );
    const created = await OrderModel.create({
      id: `ORD-${Date.now().toString().slice(-4)}`,
      customerName: String(payload.customerName || 'Guest').trim(),
      customerEmail: String(payload.customerEmail || '').trim(),
      orderType: payload.orderType || 'Takeout',
      items,
      total,
      status: 'New',
      createdAt: new Date().toISOString()
    });
    const { _id, __v, ...order } = created.toObject();
    return { ok: true, order, state: await getSnapshot() };
  }

  async function updateOrderStatus(orderId, status) {
    if (!VALID_ORDER_STATUSES.has(status)) {
      return { ok: false, statusCode: 400, error: `Invalid order status: ${status}` };
    }
    const updated = await OrderModel.findOneAndUpdate(
      { id: orderId },
      { $set: { status } },
      { new: true }
    ).lean();
    if (!updated) {
      return { ok: false, statusCode: 404, error: 'Order not found.' };
    }
    const { _id, __v, ...order } = updated;
    return { ok: true, order, state: await getSnapshot() };
  }

  async function resetDemoData() {
    await Promise.all([
      ProfileModel.deleteMany({}),
      TableModel.deleteMany({}),
      ReservationModel.deleteMany({}),
      MenuItemModel.deleteMany({}),
      OrderModel.deleteMany({})
    ]);

    await ProfileModel.create({ key: 'primary', ...INITIAL_PROFILE });
    await TableModel.insertMany(INITIAL_TABLES);
    await ReservationModel.insertMany(createInitialReservations());
    await MenuItemModel.insertMany(INITIAL_MENU_ITEMS);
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
