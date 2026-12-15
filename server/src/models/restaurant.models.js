import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'primary', unique: true },
    name: { type: String, required: true },
    tagline: { type: String, default: 'RESERVE & DINE' },
    about: { type: String, default: '' },
    address: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    hours: { type: String, default: '' },
    closedNote: { type: String, default: '' }
  },
  { timestamps: true }
);

const userSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['customer', 'owner'], default: 'customer' }
  },
  { timestamps: true }
);

const tableSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    number: { type: String, required: true },
    name: { type: String, required: true },
    floor: { type: String, default: 'Floor 1' },
    zone: { type: String, default: 'Main Dining' },
    capacity: { type: Number, required: true, min: 1 },
    shape: { type: String, default: 'rect' },
    status: {
      type: String,
      enum: ['available', 'reserved', 'occupied', 'cleaning'],
      default: 'available'
    },
    image: { type: String, default: '/images/dining-hero.jpg' },
    note: { type: String, default: '' }
  },
  { timestamps: true }
);

const reservationSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    confirmationCode: { type: String, required: true },
    guestName: { type: String, required: true },
    guestEmail: { type: String, default: '' },
    phone: { type: String, default: '' },
    partySize: { type: Number, required: true, min: 1 },
    date: { type: String, required: true },
    timeSlot: { type: String, required: true },
    tableId: { type: String, default: null },
    status: {
      type: String,
      enum: ['confirmed', 'seated', 'waitlist', 'completed', 'cancelled'],
      default: 'confirmed'
    },
    occasion: { type: String, default: 'Evening Dining' },
    notes: { type: String, default: '' },
    createdAt: { type: String, default: () => new Date().toISOString() }
  },
  { timestamps: false }
);

const menuItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true, min: 1 },
    featured: { type: Boolean, default: false },
    image: { type: String, default: '/images/dish-risotto.jpg' },
    description: { type: String, default: '' }
  },
  { timestamps: true }
);

const orderItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    customerName: { type: String, default: 'Guest' },
    customerEmail: { type: String, default: '' },
    orderType: { type: String, default: 'Takeout' },
    items: { type: [orderItemSchema], default: [] },
    total: { type: Number, required: true },
    status: {
      type: String,
      enum: ['New', 'Preparing', 'Out for Delivery', 'Delivered'],
      default: 'New'
    },
    createdAt: { type: String, default: () => new Date().toISOString() }
  },
  { timestamps: false }
);

export const ProfileModel = mongoose.models.Profile || mongoose.model('Profile', profileSchema);
export const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
export const TableModel = mongoose.models.Table || mongoose.model('Table', tableSchema);
export const ReservationModel =
  mongoose.models.Reservation || mongoose.model('Reservation', reservationSchema);
export const MenuItemModel =
  mongoose.models.MenuItem || mongoose.model('MenuItem', menuItemSchema);
export const OrderModel = mongoose.models.Order || mongoose.model('Order', orderSchema);
