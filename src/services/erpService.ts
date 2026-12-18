import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  CLASSIC_PRINTED_CATEGORIES,
  CLASSIC_PRINTED_MENU,
} from '../constants/classicMenu';
import {
  DEFAULT_STORE_SETTINGS,
  STARTER_INVENTORY_ITEMS,
  STARTER_MENU_ITEMS,
  VALIDATION_LIMITS,
} from '../constants/validation';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ExpenseCategory,
  ExpensePayMethod,
  MenuItem,
  Order,
  OrderLineItem,
  OrderType,
  PaymentMethod,
  PaymentStatus,
  StationType,
  StoreSettings,
} from '../types/erp';

function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val * 100) / 100));
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  const raw = `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '');
  return raw.slice(0, VALIDATION_LIMITS.ID_MAX);
}

export async function ensureUserAndSettings(
  uid: string,
  displayName: string,
  email: string
): Promise<void> {
  const userPath = `users/${uid}`;
  const settingsPath = `users/${uid}/settings/general`;

  try {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    const safeName = clampStr(displayName || email.split('@')[0] || 'Classic Manager', VALIDATION_LIMITS.DISPLAY_NAME_MAX);
    const safeEmail = clampStr(email || 'manager@classic.local', VALIDATION_LIMITS.EMAIL_MAX);

    if (!userSnap.exists()) {
      await setDoc(userRef, {
        uid,
        displayName: safeName,
        email: safeEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName: safeName,
        email: safeEmail,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  try {
    const settingsRef = doc(db, 'users', uid, 'settings', 'general');
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      await setDoc(settingsRef, {
        ...DEFAULT_STORE_SETTINGS,
        ownerId: uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, settingsPath);
  }
}

export async function updateStoreSettings(
  uid: string,
  data: Omit<StoreSettings, 'ownerId' | 'updatedAt'>
): Promise<void> {
  const path = `users/${uid}/settings/general`;
  const cleanCategories = data.defaultCategories
    .map((c) => clampStr(c, VALIDATION_LIMITS.CATEGORY_NAME_MAX))
    .filter((c) => c.length > 0)
    .slice(0, VALIDATION_LIMITS.CATEGORIES_MAX);

  if (cleanCategories.length === 0) {
    cleanCategories.push('Main Menu');
  }

  try {
    await updateDoc(doc(db, 'users', uid, 'settings', 'general'), {
      storeName: clampStr(data.storeName, VALIDATION_LIMITS.STORE_NAME_MAX) || 'Classic',
      tagline: clampStr(data.tagline, VALIDATION_LIMITS.TAGLINE_MAX),
      currencyCode: clampStr(data.currencyCode, VALIDATION_LIMITS.CURRENCY_CODE_MAX) || 'ETB',
      currencySymbol: clampStr(data.currencySymbol, VALIDATION_LIMITS.CURRENCY_SYMBOL_MAX) || 'ብር',
      taxRate: clampNum(data.taxRate, 0, 100),
      serviceChargeRate: clampNum(data.serviceChargeRate, 0, 100),
      defaultCategories: cleanCategories,
      receiptNote: clampStr(data.receiptNote, VALIDATION_LIMITS.RECEIPT_NOTE_MAX),
      starterSeeded: Boolean(data.starterSeeded),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadStarterCatalog(uid: string): Promise<void> {
  const path = `users/${uid}/menuItems`;
  try {
    const batch = writeBatch(db);

    for (const item of STARTER_MENU_ITEMS) {
      const ref = doc(db, 'users', uid, 'menuItems', item.id);
      batch.set(ref, {
        ownerId: uid,
        name: item.name,
        category: item.category,
        price: item.price,
        costPrice: item.costPrice,
        unit: item.unit,
        station: item.station,
        available: item.available,
        imageKey: item.imageKey,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const stock of STARTER_INVENTORY_ITEMS) {
      const ref = doc(db, 'users', uid, 'inventory', stock.id);
      batch.set(ref, {
        ownerId: uid,
        name: stock.name,
        category: stock.category,
        quantity: stock.quantity,
        unit: stock.unit,
        minThreshold: stock.minThreshold,
        unitCost: stock.unitCost,
        supplier: stock.supplier,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const settingsRef = doc(db, 'users', uid, 'settings', 'general');
    batch.update(settingsRef, {
      starterSeeded: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function importFullClassicMenu(uid: string): Promise<void> {
  const path = `users/${uid}/menuItems`;
  try {
    const batch = writeBatch(db);

    for (const item of CLASSIC_PRINTED_MENU) {
      const ref = doc(db, 'users', uid, 'menuItems', item.id);
      batch.set(ref, {
        ownerId: uid,
        name: clampStr(item.name, VALIDATION_LIMITS.ITEM_NAME_MAX),
        category: clampStr(item.category, VALIDATION_LIMITS.CATEGORY_NAME_MAX),
        price: clampNum(item.price, 0, VALIDATION_LIMITS.PRICE_MAX),
        costPrice: clampNum(item.costPrice, 0, VALIDATION_LIMITS.PRICE_MAX),
        unit: clampStr(item.unit, VALIDATION_LIMITS.UNIT_MAX),
        station: item.station,
        available: item.available,
        imageKey: clampStr(item.imageKey, VALIDATION_LIMITS.IMAGE_KEY_MAX),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const stock of STARTER_INVENTORY_ITEMS) {
      const ref = doc(db, 'users', uid, 'inventory', stock.id);
      batch.set(ref, {
        ownerId: uid,
        name: stock.name,
        category: stock.category,
        quantity: stock.quantity,
        unit: stock.unit,
        minThreshold: stock.minThreshold,
        unitCost: stock.unitCost,
        supplier: stock.supplier,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const settingsRef = doc(db, 'users', uid, 'settings', 'general');
    batch.update(settingsRef, {
      storeName: DEFAULT_STORE_SETTINGS.storeName,
      tagline: DEFAULT_STORE_SETTINGS.tagline,
      currencyCode: DEFAULT_STORE_SETTINGS.currencyCode,
      currencySymbol: DEFAULT_STORE_SETTINGS.currencySymbol,
      defaultCategories: CLASSIC_PRINTED_CATEGORIES,
      receiptNote: DEFAULT_STORE_SETTINGS.receiptNote,
      starterSeeded: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createMenuItem(
  uid: string,
  input: {
    name: string;
    category: string;
    price: number;
    costPrice: number;
    unit: string;
    station: StationType;
    available: boolean;
    imageKey: string;
  }
): Promise<void> {
  const itemId = generateSafeId('item');
  const path = `users/${uid}/menuItems/${itemId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'menuItems', itemId), {
      ownerId: uid,
      name: clampStr(input.name, VALIDATION_LIMITS.ITEM_NAME_MAX) || 'Menu Item',
      category: clampStr(input.category, VALIDATION_LIMITS.CATEGORY_NAME_MAX) || 'General',
      price: clampNum(input.price, 0, VALIDATION_LIMITS.PRICE_MAX),
      costPrice: clampNum(input.costPrice, 0, VALIDATION_LIMITS.PRICE_MAX),
      unit: clampStr(input.unit, VALIDATION_LIMITS.UNIT_MAX) || 'Serving',
      station: input.station,
      available: Boolean(input.available),
      imageKey: clampStr(input.imageKey, VALIDATION_LIMITS.IMAGE_KEY_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMenuItemPrice(
  uid: string,
  itemId: string,
  newPrice: number
): Promise<void> {
  const path = `users/${uid}/menuItems/${itemId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'menuItems', itemId), {
      price: clampNum(newPrice, 0, VALIDATION_LIMITS.PRICE_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function bulkAdjustCategoryPrices(
  uid: string,
  items: MenuItem[],
  mode: 'percent' | 'fixed',
  amount: number
): Promise<void> {
  if (items.length === 0) return;
  const path = `users/${uid}/menuItems`;
  try {
    for (let i = 0; i < items.length; i += 400) {
      const batch = writeBatch(db);
      for (const item of items.slice(i, i + 400)) {
        const nextRaw =
          mode === 'percent' ? item.price * (1 + amount / 100) : item.price + amount;
        const nextPrice = clampNum(Math.round(nextRaw), 0, VALIDATION_LIMITS.PRICE_MAX);
        batch.update(doc(db, 'users', uid, 'menuItems', item.id), {
          price: nextPrice,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleMenuItemAvailability(
  uid: string,
  itemId: string,
  available: boolean
): Promise<void> {
  const path = `users/${uid}/menuItems/${itemId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'menuItems', itemId), {
      available,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateMenuItemFull(
  uid: string,
  itemId: string,
  input: {
    name: string;
    category: string;
    price: number;
    costPrice: number;
    unit: string;
    station: StationType;
    available: boolean;
    imageKey: string;
  }
): Promise<void> {
  const path = `users/${uid}/menuItems/${itemId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'menuItems', itemId), {
      name: clampStr(input.name, VALIDATION_LIMITS.ITEM_NAME_MAX) || 'Menu Item',
      category: clampStr(input.category, VALIDATION_LIMITS.CATEGORY_NAME_MAX) || 'General',
      price: clampNum(input.price, 0, VALIDATION_LIMITS.PRICE_MAX),
      costPrice: clampNum(input.costPrice, 0, VALIDATION_LIMITS.PRICE_MAX),
      unit: clampStr(input.unit, VALIDATION_LIMITS.UNIT_MAX) || 'Serving',
      station: input.station,
      available: Boolean(input.available),
      imageKey: clampStr(input.imageKey, VALIDATION_LIMITS.IMAGE_KEY_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMenuItem(uid: string, itemId: string): Promise<void> {
  const path = `users/${uid}/menuItems/${itemId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'menuItems', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createOrder(
  uid: string,
  input: {
    customerName: string;
    orderType: OrderType;
    tableNumber: string;
    items: OrderLineItem[];
    subtotal: number;
    taxAmount: number;
    discountAmount: number;
    totalAmount: number;
    paidAmount: number;
    paymentMethod: PaymentMethod;
    notes: string;
  }
): Promise<void> {
  const orderId = generateSafeId('ord');
  const orderNumber = `CL-${String(Date.now()).slice(-5)}`;
  const path = `users/${uid}/orders/${orderId}`;

  const cleanItems = input.items.slice(0, VALIDATION_LIMITS.ORDER_ITEMS_MAX).map((it) => ({
    itemId: clampStr(it.itemId, VALIDATION_LIMITS.ID_MAX) || 'custom',
    name: clampStr(it.name, VALIDATION_LIMITS.ITEM_NAME_MAX) || 'Item',
    price: clampNum(it.price, 0, VALIDATION_LIMITS.PRICE_MAX),
    quantity: clampNum(it.quantity, 1, 1000),
    lineTotal: clampNum(it.lineTotal, 0, VALIDATION_LIMITS.ORDER_TOTAL_MAX),
  }));

  if (cleanItems.length === 0) {
    throw new Error('Cannot submit an order with zero items.');
  }

  const totalAmount = clampNum(input.totalAmount, 0, VALIDATION_LIMITS.ORDER_TOTAL_MAX);
  const paidAmount = clampNum(input.paidAmount, 0, totalAmount);
  const unpaidAmount = clampNum(totalAmount - paidAmount, 0, totalAmount);

  let paymentStatus: PaymentStatus = 'unpaid';
  if (unpaidAmount <= 0.01) {
    paymentStatus = 'paid';
  } else if (paidAmount > 0) {
    paymentStatus = 'partial';
  }

  try {
    await setDoc(doc(db, 'users', uid, 'orders', orderId), {
      ownerId: uid,
      orderNumber: clampStr(orderNumber, VALIDATION_LIMITS.ORDER_NUMBER_MAX),
      customerName: clampStr(input.customerName, VALIDATION_LIMITS.CUSTOMER_NAME_MAX) || 'Walk-in Guest',
      orderType: input.orderType,
      tableNumber: clampStr(input.tableNumber, VALIDATION_LIMITS.TABLE_NUMBER_MAX),
      items: cleanItems,
      subtotal: clampNum(input.subtotal, 0, VALIDATION_LIMITS.ORDER_TOTAL_MAX),
      taxAmount: clampNum(input.taxAmount, 0, VALIDATION_LIMITS.ORDER_TOTAL_MAX),
      discountAmount: clampNum(input.discountAmount, 0, VALIDATION_LIMITS.ORDER_TOTAL_MAX),
      totalAmount,
      paidAmount,
      unpaidAmount,
      paymentStatus,
      paymentMethod: input.paymentMethod,
      notes: clampStr(input.notes, VALIDATION_LIMITS.NOTES_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function recordOrderPayment(
  uid: string,
  order: Order,
  additionalPayment: number,
  paymentMethod: PaymentMethod
): Promise<void> {
  const path = `users/${uid}/orders/${order.id}`;
  const addAmt = clampNum(additionalPayment, 0, order.unpaidAmount);
  const nextPaid = clampNum(order.paidAmount + addAmt, 0, order.totalAmount);
  const nextUnpaid = clampNum(order.totalAmount - nextPaid, 0, order.totalAmount);
  const nextStatus: PaymentStatus = nextUnpaid <= 0.01 ? 'paid' : nextPaid > 0 ? 'partial' : 'unpaid';

  try {
    await updateDoc(doc(db, 'users', uid, 'orders', order.id), {
      paidAmount: nextPaid,
      unpaidAmount: nextUnpaid,
      paymentStatus: nextStatus,
      paymentMethod: paymentMethod === 'Tab / Pending' ? 'Cash' : paymentMethod,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function appendItemsToOrder(
  uid: string,
  order: Order,
  newItems: OrderLineItem[],
  taxRatePct: number
): Promise<void> {
  const path = `users/${uid}/orders/${order.id}`;
  const merged = [...order.items];

  for (const incomingItem of newItems) {
    const existingIdx = merged.findIndex((m) => m.itemId === incomingItem.itemId);
    if (existingIdx >= 0) {
      const nextQty = merged[existingIdx].quantity + incomingItem.quantity;
      merged[existingIdx] = {
        ...merged[existingIdx],
        quantity: nextQty,
        lineTotal: Math.round(nextQty * merged[existingIdx].price * 100) / 100,
      };
    } else if (merged.length < VALIDATION_LIMITS.ORDER_ITEMS_MAX) {
      merged.push(incomingItem);
    }
  }

  const subtotal = Math.round(merged.reduce((acc, it) => acc + it.lineTotal, 0) * 100) / 100;
  const taxAmount = Math.round(subtotal * (taxRatePct / 100) * 100) / 100;
  const totalAmount = Math.max(0, Math.round((subtotal + taxAmount - order.discountAmount) * 100) / 100);
  const unpaidAmount = Math.max(0, Math.round((totalAmount - order.paidAmount) * 100) / 100);
  const paymentStatus: PaymentStatus =
    unpaidAmount <= 0.01 ? 'paid' : order.paidAmount > 0 ? 'partial' : 'unpaid';

  try {
    await updateDoc(doc(db, 'users', uid, 'orders', order.id), {
      items: merged,
      subtotal,
      taxAmount,
      totalAmount,
      unpaidAmount,
      paymentStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function voidOrder(uid: string, orderId: string, reason: string): Promise<void> {
  const path = `users/${uid}/orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'orders', orderId), {
      paymentStatus: 'void',
      notes: clampStr(reason || 'Voided by manager', VALIDATION_LIMITS.NOTES_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrder(uid: string, orderId: string): Promise<void> {
  const path = `users/${uid}/orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createInventoryItem(
  uid: string,
  input: {
    name: string;
    category: string;
    quantity: number;
    unit: string;
    minThreshold: number;
    unitCost: number;
    supplier: string;
  }
): Promise<void> {
  const stockId = generateSafeId('stk');
  const path = `users/${uid}/inventory/${stockId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'inventory', stockId), {
      ownerId: uid,
      name: clampStr(input.name, VALIDATION_LIMITS.ITEM_NAME_MAX) || 'Stock Item',
      category: clampStr(input.category, VALIDATION_LIMITS.CATEGORY_NAME_MAX) || 'Pantry',
      quantity: clampNum(input.quantity, 0, VALIDATION_LIMITS.PRICE_MAX),
      unit: clampStr(input.unit, VALIDATION_LIMITS.UNIT_MAX) || 'pcs',
      minThreshold: clampNum(input.minThreshold, 0, VALIDATION_LIMITS.PRICE_MAX),
      unitCost: clampNum(input.unitCost, 0, VALIDATION_LIMITS.PRICE_MAX),
      supplier: clampStr(input.supplier, VALIDATION_LIMITS.SUPPLIER_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adjustInventoryQuantity(
  uid: string,
  stockId: string,
  nextQuantity: number
): Promise<void> {
  const path = `users/${uid}/inventory/${stockId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'inventory', stockId), {
      quantity: clampNum(nextQuantity, 0, VALIDATION_LIMITS.PRICE_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInventoryItem(uid: string, stockId: string): Promise<void> {
  const path = `users/${uid}/inventory/${stockId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'inventory', stockId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createExpense(
  uid: string,
  input: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    paidBy: ExpensePayMethod;
    notes: string;
    expenseDate: string;
  }
): Promise<void> {
  const expenseId = generateSafeId('exp');
  const path = `users/${uid}/expenses/${expenseId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'expenses', expenseId), {
      ownerId: uid,
      title: clampStr(input.title, VALIDATION_LIMITS.EXPENSE_TITLE_MAX) || 'Expense',
      category: input.category,
      amount: clampNum(input.amount, 0.01, VALIDATION_LIMITS.ORDER_TOTAL_MAX),
      paidBy: input.paidBy,
      notes: clampStr(input.notes, VALIDATION_LIMITS.NOTES_MAX),
      expenseDate: clampStr(input.expenseDate, 20) || new Date().toISOString().slice(0, 10),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteExpense(uid: string, expenseId: string): Promise<void> {
  const path = `users/${uid}/expenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function formatMoney(amount: number, symbol: string): string {
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
  if (symbol === 'ብር') {
    return `${formatted} ብር`;
  }
  return `${symbol} ${formatted}`;
}
