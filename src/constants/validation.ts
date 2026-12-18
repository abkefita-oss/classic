import type { ExpenseCategory, ExpensePayMethod, OrderType, PaymentMethod, StationType, StoreSettings } from '../types/erp';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const VALIDATION_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  ID_MAX: 128,
  DISPLAY_NAME_MAX: 100,
  EMAIL_MAX: 200,
  STORE_NAME_MAX: 80,
  TAGLINE_MAX: 120,
  CURRENCY_CODE_MAX: 10,
  CURRENCY_SYMBOL_MAX: 6,
  CATEGORIES_MAX: 12,
  CATEGORY_NAME_MAX: 50,
  RECEIPT_NOTE_MAX: 240,
  ITEM_NAME_MAX: 100,
  UNIT_MAX: 30,
  IMAGE_KEY_MAX: 100,
  ORDER_NUMBER_MAX: 30,
  CUSTOMER_NAME_MAX: 80,
  TABLE_NUMBER_MAX: 20,
  ORDER_ITEMS_MAX: 30,
  NOTES_MAX: 250,
  SUPPLIER_MAX: 100,
  EXPENSE_TITLE_MAX: 120,
  PRICE_MAX: 1000000,
  ORDER_TOTAL_MAX: 10000000,
} as const;

export const STATIONS: StationType[] = [
  'Shiro Kitchen',
  'Grill & Fry',
  'Beverage Bar',
  'Counter',
];

export const ORDER_TYPES: OrderType[] = [
  'Dine-In',
  'Takeaway',
  'Delivery',
  'Credit Tab',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Cash',
  'Telebirr',
  'CBE',
  'Card',
  'Tab / Pending',
];

export const SETTLEMENT_METHODS: PaymentMethod[] = [
  'Cash',
  'Telebirr',
  'CBE',
];

export const QUICK_TABLES = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8'];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Ingredients',
  'Gas & Fuel',
  'Utilities',
  'Staff',
  'Packaging',
  'Maintenance',
  'Other',
];

export const EXPENSE_PAY_METHODS: ExpensePayMethod[] = [
  'Cash',
  'Telebirr',
  'CBE',
  'Bank / Card',
];

export const DISH_IMAGES: Record<string, { label: string; src: string }> = {
  shiro_claypot: {
    label: 'Shiro Claypot',
    src: '/src/assets/images/dish_shiro_claypot_1797602664204.jpg',
  },
  classic_burger: {
    label: 'Classic Burger',
    src: '/src/assets/images/dish_classic_burger_1797602662237.jpg',
  },
  spiced_fries: {
    label: 'Spiced Fries',
    src: '/src/assets/images/dish_spiced_fries_1797602662155.jpg',
  },
  spiced_drinks: {
    label: 'Spiced Tea & Drinks',
    src: '/src/assets/images/dish_spiced_drinks_1797602665339.jpg',
  },
};

export const CURRENCY_PRESETS = [
  { code: 'ETB', symbol: 'ብር', label: 'Ethiopian Birr (ብር)' },
  { code: 'ETB_BR', symbol: 'Br', label: 'Ethiopian Birr (Br)' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($)' },
  { code: 'EUR', symbol: '€', label: 'Euro (€)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)' },
  { code: 'KES', symbol: 'KSh', label: 'Kenyan Shilling (KSh)' },
];

export const DEFAULT_STORE_SETTINGS: Omit<StoreSettings, 'ownerId' | 'updatedAt'> = {
  storeName: 'Classic Fast Food & Shiro',
  tagline: 'Delicious & Fresh · ጥርት ያለውና ጣፋጭ',
  currencyCode: 'ETB',
  currencySymbol: 'ብር',
  taxRate: 0,
  serviceChargeRate: 0,
  defaultCategories: [
    'የጾም ቁርስ (Fasting Breakfast)',
    'የፍስግ ቁርስ (Non-Fasting Breakfast)',
    'የጾም ምሳ (Fasting Lunch)',
    'የፍስግ ምሳ (Non-Fasting Lunch)',
    'እርጥብ (Ertib / Wraps)',
    'መጠጦች (Drinks)',
    'ተጨማሪዎች (Extras / Add-ons)',
  ],
  receiptNote: '0966926560 | 0939496400 · ሚካኤል ማማይ ፍቅ ታታ ዝቅ ብሎ ማልዳ መኪና መሽጫ አጠገብ',
  starterSeeded: false,
};

// Bounded <= 9 docs total in starter batch (6 menu + 3 stock) + 1 settings update = 10 writes max
export const STARTER_MENU_ITEMS: Array<{
  id: string;
  name: string;
  category: string;
  price: number;
  costPrice: number;
  unit: string;
  station: StationType;
  available: boolean;
  imageKey: string;
}> = [
  {
    id: 'starter_tegamino_shiro',
    name: 'Tegamino Shiro (Claypot)',
    category: 'Shiro & Traditional',
    price: 220,
    costPrice: 95,
    unit: 'Claypot',
    station: 'Shiro Kitchen',
    available: true,
    imageKey: 'shiro_claypot',
  },
  {
    id: 'starter_bozena_shiro',
    name: 'Special Bozena Shiro',
    category: 'Shiro & Traditional',
    price: 310,
    costPrice: 145,
    unit: 'Claypot',
    station: 'Shiro Kitchen',
    available: true,
    imageKey: 'shiro_claypot',
  },
  {
    id: 'starter_classic_burger',
    name: 'Classic Beef Cheeseburger',
    category: 'Burgers & Wraps',
    price: 360,
    costPrice: 170,
    unit: 'Burger',
    station: 'Grill & Fry',
    available: true,
    imageKey: 'classic_burger',
  },
  {
    id: 'starter_chicken_wrap',
    name: 'Grilled Chicken Wrap',
    category: 'Burgers & Wraps',
    price: 320,
    costPrice: 145,
    unit: 'Wrap',
    station: 'Grill & Fry',
    available: true,
    imageKey: 'classic_burger',
  },
  {
    id: 'starter_spiced_fries',
    name: 'Crispy Spiced Fries',
    category: 'Sides & Fries',
    price: 140,
    costPrice: 50,
    unit: 'Basket',
    station: 'Grill & Fry',
    available: true,
    imageKey: 'spiced_fries',
  },
  {
    id: 'starter_spiced_tea',
    name: 'Spiced House Tea & Soda',
    category: 'Drinks & Hot',
    price: 75,
    costPrice: 25,
    unit: 'Cup / Bottle',
    station: 'Beverage Bar',
    available: true,
    imageKey: 'spiced_drinks',
  },
];

export const STARTER_INVENTORY_ITEMS: Array<{
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  minThreshold: number;
  unitCost: number;
  supplier: string;
}> = [
  {
    id: 'stock_shiro_powder',
    name: 'Spiced Shiro Flour (Miten)',
    category: 'Dry Pantry',
    quantity: 25,
    unit: 'kg',
    minThreshold: 8,
    unitCost: 340,
    supplier: 'Mercato Spice Supply',
  },
  {
    id: 'stock_injera',
    name: 'Fresh Teff Injera',
    category: 'Bakery & Bread',
    quantity: 60,
    unit: 'pcs',
    minThreshold: 20,
    unitCost: 22,
    supplier: 'Daily Injera House',
  },
  {
    id: 'stock_beef_patties',
    name: 'Seasoned Beef Patties',
    category: 'Proteins',
    quantity: 35,
    unit: 'pcs',
    minThreshold: 12,
    unitCost: 110,
    supplier: 'Central Butcher',
  },
];
