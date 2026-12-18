import { useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Package,
  Plus,
} from 'lucide-react';
import { SETTLEMENT_METHODS } from '../constants/validation';
import { formatMoney, importFullClassicMenu, recordOrderPayment } from '../services/erpService';
import type { Expense, InventoryItem, MenuItem, Order, PaymentMethod, StoreSettings } from '../types/erp';

interface OverviewViewProps {
  uid: string;
  settings: StoreSettings;
  menuItems: MenuItem[];
  orders: Order[];
  inventory: InventoryItem[];
  expenses: Expense[];
  onNavigate: (tab: 'overview' | 'pos' | 'orders' | 'menu' | 'inventory' | 'settings') => void;
  onAddToOrder: (orderId: string) => void;
}

export function OverviewView({
  uid,
  settings,
  menuItems,
  orders,
  inventory,
  expenses,
  onNavigate,
  onAddToOrder,
}: OverviewViewProps) {
  const [seeding, setSeeding] = useState(false);
  const [settlingKey, setSettlingKey] = useState<string | null>(null);

  const sym = settings.currencySymbol;
  const activeOrders = orders.filter((o) => o.paymentStatus !== 'void');
  const totalCollected = activeOrders.reduce((acc, o) => acc + o.paidAmount, 0);
  const totalUnpaid = activeOrders.reduce((acc, o) => acc + o.unpaidAmount, 0);
  const unpaidOrders = activeOrders.filter((o) => o.unpaidAmount > 0.01);
  const totalExpenses = expenses.reduce((acc, e) => acc + e.amount, 0);
  const netCash = totalCollected - totalExpenses;
  const lowStockItems = inventory.filter((i) => i.quantity <= i.minThreshold);

  const cashTotal = activeOrders
    .filter((o) => o.paymentMethod === 'Cash')
    .reduce((acc, o) => acc + o.paidAmount, 0);
  const telebirrTotal = activeOrders
    .filter((o) => o.paymentMethod === 'Telebirr')
    .reduce((acc, o) => acc + o.paidAmount, 0);
  const cbeTotal = activeOrders
    .filter((o) => o.paymentMethod === 'CBE')
    .reduce((acc, o) => acc + o.paidAmount, 0);

  const handleImportFullMenu = async () => {
    setSeeding(true);
    try {
      await importFullClassicMenu(uid);
    } finally {
      setSeeding(false);
    }
  };

  const handleQuickSettle = async (order: Order, method: PaymentMethod) => {
    setSettlingKey(`${order.id}_${method}`);
    try {
      await recordOrderPayment(uid, order, order.unpaidAmount, method);
    } finally {
      setSettlingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      {menuItems.length < 20 && (
        <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[#171412]">
              Load Classic Printed Menu (78 Items · ETB / ብር)
            </h2>
            <p className="text-sm text-[#5C5449]">
              Import all 78 foods and drinks from the Classic Fast Food & Shiro price list across all 7 categories.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleImportFullMenu}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#171412] bg-[#F4B41A] rounded-lg hover:bg-[#E5A714] transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <FileSpreadsheet className="w-4 h-4" />
              {seeding ? 'Importing 78 Items...' : 'Import Full Menu (78)'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#171412] bg-[#FFFDF7] border border-[#E7DEC8] rounded-lg hover:bg-[#F3ECDA] transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Manage Menu
            </button>
          </div>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-5 space-y-2">
          <p className="text-xs font-medium text-[#5C5449]">Collected Sales</p>
          <p className="text-2xl font-semibold text-[#171412] font-mono tabular-nums">
            {formatMoney(totalCollected, sym)}
          </p>
          <p className="text-xs text-[#5C5449] font-mono tabular-nums">
            Cash {formatMoney(cashTotal, sym)} · Telebirr {formatMoney(telebirrTotal, sym)} · CBE {formatMoney(cbeTotal, sym)}
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#5C5449]">Unpaid Open Tabs</p>
            {unpaidOrders.length > 0 && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#991B1B]">
                <AlertCircle className="w-3.5 h-3.5" />
                {unpaidOrders.length} open
              </span>
            )}
          </div>
          <p
            className={`text-2xl font-semibold font-mono tabular-nums ${
              totalUnpaid > 0 ? 'text-[#991B1B]' : 'text-[#171412]'
            }`}
          >
            {formatMoney(totalUnpaid, sym)}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#171412] hover:underline"
          >
            Settle open tabs
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-5 space-y-2">
          <p className="text-xs font-medium text-[#5C5449]">Menu Catalog</p>
          <p className="text-2xl font-semibold text-[#171412] font-mono tabular-nums">
            {menuItems.length}
          </p>
          <p className="text-xs text-[#5C5449]">
            {menuItems.filter((m) => m.available).length} available · {settings.defaultCategories.length} categories
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-5 space-y-2">
          <p className="text-xs font-medium text-[#5C5449]">Net Cash (Sales - Expenses)</p>
          <p
            className={`text-2xl font-semibold font-mono tabular-nums ${
              netCash < 0 ? 'text-[#991B1B]' : 'text-[#171412]'
            }`}
          >
            {formatMoney(netCash, sym)}
          </p>
          <p className="text-xs text-[#5C5449] font-mono tabular-nums">
            Expenses: {formatMoney(totalExpenses, sym)}
          </p>
        </div>
      </div>

      {/* Main Two-Column Operational Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Unpaid Tabs Requiring Collection */}
        <section className="lg:col-span-7 bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#E7DEC8] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#171412]">
                Active Dining Tabs (Pay After Eating)
              </h2>
              <p className="text-xs text-[#5C5449]">
                Tap Cash, Telebirr, or CBE to settle immediately when guests finish
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="text-xs font-semibold text-[#171412] hover:underline whitespace-nowrap"
            >
              View all orders
            </button>
          </div>

          {unpaidOrders.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-700 mx-auto" />
              <p className="text-sm font-medium text-[#171412]">No open unpaid tabs right now</p>
              <p className="text-xs text-[#5C5449]">
                New orders taken at Counter POS start as open tabs until the customer pays.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('pos')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#171412] bg-[#F4B41A] rounded-lg hover:bg-[#E5A714]"
              >
                <Plus className="w-3.5 h-3.5" />
                Take Fast Order
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#EFE7D4]">
              {unpaidOrders.slice(0, 8).map((order) => (
                <div
                  key={order.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF5E8] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#171412]">
                      <span className="truncate">{order.customerName}</span>
                      <span className="text-[#C7BBA0]" aria-hidden="true">·</span>
                      <span className="font-mono text-xs text-[#5C5449]">{order.orderNumber}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#5C5449] mt-0.5">
                      <span>{order.orderType}</span>
                      {order.tableNumber && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{order.tableNumber}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-medium text-[#B45309]">
                        <Clock className="w-3 h-3" />
                        {order.paymentStatus === 'partial' ? 'Partial' : 'Eating / Open'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="text-right mr-2">
                      <p className="text-sm font-semibold font-mono tabular-nums text-[#991B1B]">
                        {formatMoney(order.unpaidAmount, sym)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddToOrder(order.id)}
                      className="px-2.5 py-1.5 text-xs font-medium text-[#171412] bg-[#F3ECDA] rounded-md hover:bg-[#E7DEC8] whitespace-nowrap"
                    >
                      + Items
                    </button>
                    {SETTLEMENT_METHODS.map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => handleQuickSettle(order, method)}
                        disabled={settlingKey !== null}
                        className="px-2.5 py-1.5 text-xs font-semibold text-[#FFFDF7] bg-[#171412] rounded-md hover:bg-[#2C2623] transition-colors whitespace-nowrap disabled:opacity-60"
                      >
                        {settlingKey === `${order.id}_${method}` ? '...' : method}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Kitchen Pantry Alerts */}
        <section className="lg:col-span-5 bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#E7DEC8] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#171412]">
                Kitchen Stock Alerts
              </h2>
              <p className="text-xs text-[#5C5449]">
                Ingredients at or below minimum threshold
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="text-xs font-semibold text-[#171412] hover:underline whitespace-nowrap"
            >
              Open pantry
            </button>
          </div>

          {inventory.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Package className="w-6 h-6 text-[#786F62] mx-auto" />
              <p className="text-sm font-medium text-[#171412]">No pantry items tracked yet</p>
              <p className="text-xs text-[#5C5449]">
                Add shiro flour, injera, cooking oil, or beef patties in Kitchen & Expenses.
              </p>
            </div>
          ) : lowStockItems.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <CheckCircle2 className="w-6 h-6 text-emerald-700 mx-auto" />
              <p className="text-sm font-medium text-[#171412]">Pantry levels healthy</p>
              <p className="text-xs text-[#5C5449]">
                All {inventory.length} tracked ingredients are above reorder thresholds.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EFE7D4]">
              {lowStockItems.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#171412] truncate">{item.name}</p>
                    <p className="text-xs text-[#5C5449]">
                      {item.category} · Min {item.minThreshold} {item.unit}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold font-mono tabular-nums text-[#B45309]">
                      {item.quantity} {item.unit}
                    </p>
                    <p className="text-xs text-[#B45309] font-medium">Low stock</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
