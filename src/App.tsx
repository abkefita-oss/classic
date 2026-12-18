import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import {
  ChefHat,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Settings,
  ShoppingBag,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InventoryExpensesView } from './components/InventoryExpensesView';
import { MenuPricingView } from './components/MenuPricingView';
import { OverviewView } from './components/OverviewView';
import { PosOrderView } from './components/PosOrderView';
import { SettingsView } from './components/SettingsView';
import { UnpaidOrdersView } from './components/UnpaidOrdersView';
import { DEFAULT_STORE_SETTINGS } from './constants/validation';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { ensureUserAndSettings } from './services/erpService';
import type { Expense, InventoryItem, MenuItem, Order, StoreSettings } from './types/erp';

type NavTab = 'overview' | 'pos' | 'orders' | 'menu' | 'inventory' | 'settings';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'pos', label: 'Counter POS', icon: ShoppingBag },
  { id: 'orders', label: 'Unpaid & Orders', icon: CreditCard },
  { id: 'menu', label: 'Menu & Prices', icon: UtensilsCrossed },
  { id: 'inventory', label: 'Kitchen & Expenses', icon: Package },
  { id: 'settings', label: 'Default Settings', icon: Settings },
];

function ClassicErpShell() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [targetOrderId, setTargetOrderId] = useState<string | null>(null);

  const [settings, setSettings] = useState<StoreSettings>({
    ...DEFAULT_STORE_SETTINGS,
    ownerId: '',
  });
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        await ensureUserAndSettings(
          nextUser.uid,
          nextUser.displayName || '',
          nextUser.email || ''
        );
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid) {
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    const settingsPath = `users/${uid}/settings/general`;
    const menuPath = `users/${uid}/menuItems`;
    const ordersPath = `users/${uid}/orders`;
    const inventoryPath = `users/${uid}/inventory`;
    const expensesPath = `users/${uid}/expenses`;

    const unsubSettings = onSnapshot(
      doc(db, 'users', uid, 'settings', 'general'),
      (snap) => {
        if (snap.exists()) {
          setSettings(snap.data() as StoreSettings);
        }
        setDataLoading(false);
      },
      (err) => handleFirestoreError(err, OperationType.GET, settingsPath)
    );

    const unsubMenu = onSnapshot(
      query(collection(db, menuPath), orderBy('category', 'asc'), limit(250)),
      (snap) => {
        setMenuItems(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MenuItem, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, menuPath)
    );

    const unsubOrders = onSnapshot(
      query(collection(db, ordersPath), orderBy('createdAt', 'desc'), limit(100)),
      (snap) => {
        setOrders(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, ordersPath)
    );

    const unsubInventory = onSnapshot(
      query(collection(db, inventoryPath), orderBy('name', 'asc'), limit(100)),
      (snap) => {
        setInventory(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InventoryItem, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, inventoryPath)
    );

    const unsubExpenses = onSnapshot(
      query(collection(db, expensesPath), orderBy('createdAt', 'desc'), limit(100)),
      (snap) => {
        setExpenses(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Expense, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, expensesPath)
    );

    return () => {
      unsubSettings();
      unsubMenu();
      unsubOrders();
      unsubInventory();
      unsubExpenses();
    };
  }, [authReady, uid]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAF5E8] flex items-center justify-center p-6">
        <div className="space-y-3 text-center">
          <div className="w-8 h-8 border-2 border-[#171412] border-t-[#F4B41A] rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[#5C5449]">Loading Classic ERP...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  const unpaidCount = orders.filter(
    (o) => o.paymentStatus === 'unpaid' || o.paymentStatus === 'partial'
  ).length;

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  const handleNavClick = (tab: NavTab) => {
    if (tab !== 'pos') {
      setTargetOrderId(null);
    }
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleAddToOrder = (orderId: string) => {
    setTargetOrderId(orderId);
    setActiveTab('pos');
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF5E8] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-[#171412] text-[#FFFDF7] shrink-0">
        <div className="h-16 px-5 border-b border-[#2D2723] flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#991B1B] text-[#F4B41A] flex items-center justify-center shrink-0">
            <ChefHat className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#FFFDF7] truncate">
              {settings.storeName}
            </p>
            <p className="text-xs text-[#C7BBA0] truncate">{settings.tagline}</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                  active
                    ? 'bg-[#F4B41A] text-[#171412] font-semibold'
                    : 'text-[#E7DEC8] hover:text-[#FFFDF7] hover:bg-[#26211D]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'orders' && unpaidCount > 0 && (
                  <span
                    className={`font-mono text-xs tabular-nums font-bold ${
                      active ? 'text-[#991B1B]' : 'text-[#F4B41A]'
                    }`}
                  >
                    {unpaidCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#2D2723] space-y-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#FFFDF7] truncate">
              {user.displayName || 'Shop Manager'}
            </p>
            <p className="text-xs text-[#C7BBA0] truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#E7DEC8] border border-[#3A322D] rounded-lg hover:bg-[#26211D] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-[#171412]/50 flex">
          <div className="w-64 bg-[#171412] text-[#FFFDF7] h-full flex flex-col">
            <div className="h-16 px-4 border-b border-[#2D2723] flex items-center justify-between">
              <span className="text-sm font-bold text-[#FFFDF7]">{settings.storeName}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-[#C7BBA0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg ${
                      active ? 'bg-[#F4B41A] text-[#171412] font-semibold' : 'text-[#E7DEC8] hover:bg-[#26211D]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'orders' && unpaidCount > 0 && (
                      <span className="font-mono text-xs">{unpaidCount}</span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#2D2723]">
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#E7DEC8] border border-[#3A322D] rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-[#FFFDF7] border-b border-[#E7DEC8] px-4 sm:px-6 flex items-center justify-between gap-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#171412]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#5C5449] whitespace-nowrap shrink-0 truncate max-w-[180px] sm:max-w-none">
                {settings.storeName}
              </span>
              <span className="text-[#C7BBA0]" aria-hidden="true">/</span>
              <h1 className="text-base font-semibold text-[#171412] truncate">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleNavClick(activeTab === 'pos' ? 'orders' : 'pos')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#171412] bg-[#F4B41A] rounded-lg hover:bg-[#E5A714] transition-colors whitespace-nowrap shrink-0"
          >
            {activeTab === 'pos' ? (
              <span>Open Tabs ({unpaidCount})</span>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>Fast Order</span>
              </>
            )}
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {dataLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-5 h-28 animate-pulse"
                />
              ))}
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewView
                  uid={user.uid}
                  settings={settings}
                  menuItems={menuItems}
                  orders={orders}
                  inventory={inventory}
                  expenses={expenses}
                  onNavigate={handleNavClick}
                  onAddToOrder={handleAddToOrder}
                />
              )}
              {activeTab === 'pos' && (
                <PosOrderView
                  uid={user.uid}
                  settings={settings}
                  menuItems={menuItems}
                  orders={orders}
                  targetOrderId={targetOrderId}
                  onClearTargetOrder={() => setTargetOrderId(null)}
                  onOrderCreated={() => {}}
                  onGoToMenu={() => handleNavClick('menu')}
                />
              )}
              {activeTab === 'orders' && (
                <UnpaidOrdersView
                  uid={user.uid}
                  settings={settings}
                  orders={orders}
                  onNewOrder={() => handleNavClick('pos')}
                  onAddToOrder={handleAddToOrder}
                />
              )}
              {activeTab === 'menu' && (
                <MenuPricingView
                  uid={user.uid}
                  settings={settings}
                  menuItems={menuItems}
                />
              )}
              {activeTab === 'inventory' && (
                <InventoryExpensesView
                  uid={user.uid}
                  settings={settings}
                  inventory={inventory}
                  expenses={expenses}
                />
              )}
              {activeTab === 'settings' && (
                <SettingsView uid={user.uid} settings={settings} />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ClassicErpShell />
    </ErrorBoundary>
  );
}
