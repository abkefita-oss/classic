import { Timestamp } from 'firebase/firestore';

export type StationType = 'Shiro Kitchen' | 'Grill & Fry' | 'Beverage Bar' | 'Counter';
export type OrderType = 'Dine-In' | 'Takeaway' | 'Delivery' | 'Credit Tab';
export type PaymentStatus = 'unpaid' | 'partial' | 'paid' | 'void';
export type PaymentMethod = 'Cash' | 'Telebirr' | 'CBE' | 'Mobile Money' | 'Card' | 'Tab / Pending';
export type ExpenseCategory =
  | 'Ingredients'
  | 'Gas & Fuel'
  | 'Utilities'
  | 'Staff'
  | 'Packaging'
  | 'Maintenance'
  | 'Other';
export type ExpensePayMethod = 'Cash' | 'Telebirr' | 'CBE' | 'Mobile Money' | 'Bank / Card';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface StoreSettings {
  ownerId: string;
  storeName: string;
  tagline: string;
  currencyCode: string;
  currencySymbol: string;
  taxRate: number;
  serviceChargeRate: number;
  defaultCategories: string[];
  receiptNote: string;
  starterSeeded: boolean;
  updatedAt?: Timestamp;
}

export interface MenuItem {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  price: number;
  costPrice: number;
  unit: string;
  station: StationType;
  available: boolean;
  imageKey: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderLineItem {
  itemId: string;
  name: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  ownerId: string;
  orderNumber: string;
  customerName: string;
  orderType: OrderType;
  tableNumber: string;
  items: OrderLineItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  paidAmount: number;
  unpaidAmount: number;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface InventoryItem {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  minThreshold: number;
  unitCost: number;
  supplier: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Expense {
  id: string;
  ownerId: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  paidBy: ExpensePayMethod;
  notes: string;
  expenseDate: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}
