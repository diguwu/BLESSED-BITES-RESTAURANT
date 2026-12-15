export const MENU_CATEGORIES = ['Starters', 'Main Course', 'Desserts', 'Beverages'];

export const ORDER_STATUSES = ['New', 'Preparing', 'Out for Delivery', 'Delivered'];

export const TIME_SLOTS = [
  { value: '12:00', label: '12:00 PM', shift: 'Lunch' },
  { value: '12:30', label: '12:30 PM', shift: 'Lunch' },
  { value: '13:00', label: '1:00 PM', shift: 'Lunch' },
  { value: '16:23', label: '4:23 PM', shift: 'Afternoon' },
  { value: '18:00', label: '6:00 PM', shift: 'Dinner' },
  { value: '18:30', label: '6:30 PM', shift: 'Dinner' },
  { value: '19:00', label: '7:00 PM', shift: 'Dinner' },
  { value: '19:30', label: '7:30 PM', shift: 'Dinner' },
  { value: '20:00', label: '8:00 PM', shift: 'Dinner' },
  { value: '20:30', label: '8:30 PM', shift: 'Dinner' },
  { value: '21:00', label: '9:00 PM', shift: 'Dinner' }
];

export function formatIsoDate(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayIsoDate() {
  return formatIsoDate(new Date());
}

export const INITIAL_PROFILE = {
  name: 'Blessed Bites Restaurant',
  tagline: 'RESERVE & DINE',
  about:
    'Experience handcrafted culinary excellence with artisanal dishes made from organic, farm-fresh ingredients. Perfect for intimate dinners, family celebrations, and casual gourmet dining.',
  address: '124 Culinary Avenue, Laketown',
  phone: '+1 (555) 234-5678',
  email: 'admin@blessedbites.com',
  hours: '10:00 AM – 10:00 PM (All day)',
  closedNote: 'Friday closed'
};

export const INITIAL_USERS = [
  {
    id: 'USR-1',
    name: 'Demo Guest',
    email: 'demo@gmail.com',
    password: 'demo123',
    role: 'customer'
  },
  {
    id: 'USR-ADMIN',
    name: 'Blessed Bites Owner',
    email: 'admin@blessedbites.com',
    password: 'admin123',
    role: 'owner'
  }
];

export const INITIAL_TABLES = [
  {
    id: 'T1',
    number: 'Table 1',
    name: 'Table 1',
    floor: 'Floor 1',
    zone: 'Main Dining',
    capacity: 2,
    shape: 'round',
    status: 'available',
    image: '/images/dining-hero.jpg',
    note: 'Intimate two-top near warm timber screen'
  },
  {
    id: 'T2',
    number: 'Table 2',
    name: 'Table 2',
    floor: 'Floor 1',
    zone: 'Main Dining',
    capacity: 4,
    shape: 'rect',
    status: 'reserved',
    image: '/images/table-bistro.jpg',
    note: 'Central bistro four-top under pendant lights'
  },
  {
    id: 'T3',
    number: 'Table 3',
    name: 'Table 3',
    floor: 'Floor 2',
    zone: 'VIP Lounge',
    capacity: 6,
    shape: 'rect',
    status: 'available',
    image: '/images/table-platter.jpg',
    note: 'Upper level gathering table for platters'
  }
];

export function createInitialReservations() {
  const today = getTodayIsoDate();
  return [
    {
      id: 'RES-101',
      confirmationCode: 'BB-4101',
      guestName: 'Demo Guest',
      guestEmail: 'demo@gmail.com',
      phone: '+1 (555) 234-5678',
      partySize: 4,
      date: today,
      timeSlot: '16:23',
      tableId: 'T2',
      status: 'confirmed',
      occasion: 'Evening Dining',
      notes: 'Table near pendant lighting',
      createdAt: `${today}T12:00:00`
    }
  ];
}

export const INITIAL_MENU_ITEMS = [
  {
    id: 'M1',
    name: 'Truffle Mushroom Risotto',
    category: 'Main Course',
    price: 189,
    featured: true,
    image: '/images/dish-risotto.jpg',
    description: 'Creamy arborio rice infused with wild forest mushrooms, white truffle oil, and aged parmesan.'
  },
  {
    id: 'M2',
    name: 'Artisan Woodfired Margherita',
    category: 'Main Course',
    price: 179,
    featured: true,
    image: '/images/dish-pizza.jpg',
    description: 'San Marzano tomato sauce, fresh mozzarella di bufala, basil leaves, and cold-pressed olive oil.'
  },
  {
    id: 'M3',
    name: 'Pan-Seared Salmon Fillet',
    category: 'Main Course',
    price: 199,
    featured: true,
    image: '/images/dish-salmon.jpg',
    description: 'Fresh Atlantic salmon with crispy skin, served with asparagus and lemon-dill velouté.'
  },
  {
    id: 'M4',
    name: 'Chicken Roast',
    category: 'Starters',
    price: 180,
    featured: false,
    image: '/images/table-platter.jpg',
    description: 'Crispy golden oven-roasted chicken glazed with roasted spices, garlic, fresh herbs, and a subtle lemon zest.'
  },
  {
    id: 'M5',
    name: 'Chicken White Sauce Pasta',
    category: 'Starters',
    price: 120,
    featured: false,
    image: '/images/dish-risotto.jpg',
    description: 'Al dente penne pasta bathed in rich velvety garlic white sauce with tender grilled chicken slices and grated parmesan.'
  },
  {
    id: 'M6',
    name: "Momo's Chicken Corn",
    category: 'Starters',
    price: 79,
    featured: false,
    image: '/images/login-grill.jpg',
    description: 'Steamed Himalayan dumplings packed with juicy minced chicken, sweet golden corn, and herbs, served with spicy chutney.'
  },
  {
    id: 'M7',
    name: 'Black Forest Cake',
    category: 'Desserts',
    price: 220,
    featured: false,
    image: '/images/dish-dessert.jpg',
    description: 'Classic layered chocolate sponge infused with rich cherry compote, fresh chantilly cream, and dark chocolate curls.'
  },
  {
    id: 'M8',
    name: 'Red Velvet Cake',
    category: 'Desserts',
    price: 240,
    featured: false,
    image: '/images/dish-dessert.jpg',
    description: 'Silky crimson cocoa sponge layered with luscious Madagascar vanilla cream cheese frosting and fine velvet crumbs.'
  },
  {
    id: 'M9',
    name: 'Smoked Mint Mojito',
    category: 'Beverages',
    price: 95,
    featured: false,
    image: '/images/dining-hero.jpg',
    description: 'Garden-fresh muddled mint, charred lime zest, cane syrup, and sparkling botanical tonic over crushed ice.'
  },
  {
    id: 'M10',
    name: 'Saffron Rose Latte',
    category: 'Beverages',
    price: 110,
    featured: false,
    image: '/images/table-bistro.jpg',
    description: 'Velvety espresso steamed with Kashmiri saffron threads, cardamom, and organic Damascus rose petal essence.'
  }
];
