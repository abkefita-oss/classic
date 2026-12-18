import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileSpreadsheet,
  Minus,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { ORDER_TYPES, QUICK_TABLES, SETTLEMENT_METHODS } from '../constants/validation';
import {
  appendItemsToOrder,
  createOrder,
  formatMoney,
  importFullClassicMenu,
} from '../services/erpService';
import type {
  MenuItem,
  Order,
  OrderLineItem,
  OrderType,
  PaymentMethod,
  StoreSettings,
} from '../types/erp';

interface PosOrderViewProps {
  uid: string;
  settings: StoreSettings;
  menuItems: MenuItem[];
  orders: Order[];
  targetOrderId: string | null;
  onClearTargetOrder: () => void;
  onOrderCreated: () => void;
  onGoToMenu: () => void;
}

export function PosOrderView({
  uid,
  settings,
  menuItems,
  orders,
  targetOrderId,
  onClearTargetOrder,
  onOrderCreated,
  onGoToMenu,
}: PosOrderViewProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [cart, setCart] = useState<OrderLineItem[]>([]);
  const [customerName, setCustomerName] = useState('Table 1');
  const [orderType, setOrderType] = useState<OrderType>('Dine-In');
  const [tableNumber, setTableNumber] = useState('T1');
  const [discountInput, setDiscountInput] = useState('0');

  // Default to Pay After Eating ('unpaid') for restaurant workflow
  const [settlementMode, setSettlementMode] = useState<'unpaid' | 'paid' | 'partial'>('unpaid');
  const [partialPaidInput, setPartialPaidInput] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [importingMenu, setImportingMenu] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [appendOrderId, setAppendOrderId] = useState<string | null>(targetOrderId);

  useEffect(() => {
    setAppendOrderId(targetOrderId);
  }, [targetOrderId]);

  const openTabs = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'unpaid' || o.paymentStatus === 'partial'),
    [orders]
  );

  const selectedOpenOrder = useMemo(
    () => openTabs.find((o) => o.id === appendOrderId) || null,
    [openTabs, appendOrderId]
  );

  const handleImportPrinted = async () => {
    setImportingMenu(true);
    try {
      await importFullClassicMenu(uid);
    } finally {
      setImportingMenu(false);
    }
  };

  const sym = settings.currencySymbol;
  const availableItems = useMemo(
    () => menuItems.filter((item) => item.available),
    [menuItems]
  );

  const categories = useMemo(() => {
    const cats = new Set<string>(settings.defaultCategories);
    availableItems.forEach((m) => cats.add(m.category));
    return ['All', ...Array.from(cats)];
  }, [availableItems, settings.defaultCategories]);

  const filteredItems = useMemo(() => {
    return availableItems.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch =
        !search.trim() ||
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.category.toLowerCase().includes(search.toLowerCase());
      return matchesCat && matchesSearch;
    });
  }, [availableItems, selectedCategory, search]);

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    cart.forEach((c) => map.set(c.itemId, c.quantity));
    return map;
  }, [cart]);

  const addToCart = (item: MenuItem) => {
    setFeedback(null);
    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === item.id);
      if (existing) {
        return prev.map((c) =>
          c.itemId === item.id
            ? {
                ...c,
                quantity: c.quantity + 1,
                lineTotal: Math.round((c.quantity + 1) * c.price * 100) / 100,
              }
            : c
        );
      }
      return [
        ...prev,
        {
          itemId: item.id,
          name: item.name,
          price: item.price,
          quantity: 1,
          lineTotal: item.price,
        },
      ];
    });
  };

  const updateQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.itemId !== itemId) return c;
          const nextQty = c.quantity + delta;
          if (nextQty <= 0) return null;
          return {
            ...c,
            quantity: nextQty,
            lineTotal: Math.round(nextQty * c.price * 100) / 100,
          };
        })
        .filter((c): c is OrderLineItem => c !== null)
    );
  };

  const handleQuickTable = (tableCode: string) => {
    setAppendOrderId(null);
    onClearTargetOrder();
    if (tableCode === 'Takeaway') {
      setOrderType('Takeaway');
      setTableNumber('');
      setCustomerName('Takeaway Guest');
    } else {
      setOrderType('Dine-In');
      setTableNumber(tableCode);
      setCustomerName(`Table ${tableCode.replace('T', '')}`);
    }
  };

  const subtotal = useMemo(
    () => cart.reduce((acc, c) => acc + c.lineTotal, 0),
    [cart]
  );

  const combinedTaxPct = (settings.taxRate + settings.serviceChargeRate) / 100;
  const taxAmount = Math.round(subtotal * combinedTaxPct * 100) / 100;
  const discountAmount = Math.max(0, Math.min(subtotal + taxAmount, Number(discountInput) || 0));
  const totalAmount = Math.max(0, Math.round((subtotal + taxAmount - discountAmount) * 100) / 100);

  const effectivePaidAmount =
    settlementMode === 'paid'
      ? totalAmount
      : settlementMode === 'unpaid'
        ? 0
        : Math.max(0, Math.min(totalAmount, Number(partialPaidInput) || 0));

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      if (selectedOpenOrder) {
        await appendItemsToOrder(
          uid,
          selectedOpenOrder,
          cart,
          settings.taxRate + settings.serviceChargeRate
        );
        setFeedback(`Added items to ${selectedOpenOrder.customerName} (${selectedOpenOrder.orderNumber}).`);
        setAppendOrderId(null);
        onClearTargetOrder();
      } else {
        await createOrder(uid, {
          customerName: customerName.trim() || 'Walk-in Guest',
          orderType,
          tableNumber,
          items: cart,
          subtotal,
          taxAmount,
          discountAmount,
          totalAmount,
          paidAmount: effectivePaidAmount,
          paymentMethod: settlementMode === 'unpaid' ? 'Tab / Pending' : paymentMethod,
          notes,
        });
        setFeedback(
          settlementMode === 'unpaid'
            ? `Open tab saved for ${customerName || 'Guest'} (Pay after eating).`
            : `Order recorded & paid via ${paymentMethod}.`
        );
      }

      setCart([]);
      setDiscountInput('0');
      setPartialPaidInput('0');
      setNotes('');
      setSettlementMode('unpaid');
      onOrderCreated();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Fast Rush-Hour Menu Grid */}
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#786F62] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Fast search: ሽሮ, ፉል, እርጥብ, ሻይ, ቡና..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF5E8] border border-[#E7DEC8] rounded-lg text-[#171412] focus:outline-none focus:ring-2 focus:ring-[#171412]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-[#171412] text-[#FFFDF7]'
                    : 'bg-[#F3ECDA] text-[#5C5449] hover:text-[#171412]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {availableItems.length === 0 ? (
          <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-8 text-center space-y-3">
            <ShoppingBag className="w-6 h-6 text-[#786F62] mx-auto" />
            <p className="text-sm font-semibold text-[#171412]">No available menu items</p>
            <p className="text-xs text-[#5C5449]">
              Import the 78-item Classic menu or add dishes in Menu & Prices to start taking orders.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleImportPrinted}
                disabled={importingMenu}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#171412] bg-[#F4B41A] rounded-lg hover:bg-[#E5A714] disabled:opacity-60"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                {importingMenu ? 'Importing 78 Items...' : 'Import Full Menu (78)'}
              </button>
              <button
                type="button"
                onClick={onGoToMenu}
                className="px-4 py-2 text-xs font-medium text-[#171412] border border-[#E7DEC8] rounded-lg hover:bg-[#F3ECDA]"
              >
                Go to Menu & Prices
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {filteredItems.map((item) => {
              const inCartQty = cartQtyMap.get(item.id) || 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => addToCart(item)}
                  className={`border rounded-xl p-3.5 text-left transition-colors flex items-center justify-between gap-3 ${
                    inCartQty > 0
                      ? 'bg-[#FEF6DC] border-[#F4B41A]'
                      : 'bg-[#FFFDF7] border-[#E7DEC8] hover:border-[#171412]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#171412] truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-[#5C5449] truncate">
                      {item.unit} · {item.station}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold font-mono tabular-nums text-[#171412]">
                      {formatMoney(item.price, sym)}
                    </p>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#991B1B]">
                      {inCartQty > 0 ? `×${inCartQty} added` : '+ Tap'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Fast Order Ticket Panel */}
      <form
        onSubmit={handleSubmitOrder}
        className="lg:col-span-5 bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl overflow-hidden lg:sticky lg:top-4"
      >
        <div className="px-5 py-3.5 border-b border-[#E7DEC8] bg-[#171412] text-[#FFFDF7] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#F4B41A]" />
            <h2 className="text-sm font-semibold">
              {selectedOpenOrder
                ? `Add to ${selectedOpenOrder.customerName}`
                : 'Fast Order Ticket'}
            </h2>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => setCart([])}
              className="text-xs font-medium text-[#F4B41A] hover:underline"
            >
              Clear
            </button>
          )}
        </div>

        <div className="p-4 space-y-4">
          {feedback && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-medium text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Add to Existing Open Tab Selector (for repeat orders before paying) */}
          {openTabs.length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#5C5449]">
                New Ticket or Add to Open Table Tab
              </label>
              <select
                value={appendOrderId || ''}
                onChange={(e) => {
                  const val = e.target.value || null;
                  setAppendOrderId(val);
                  if (!val) onClearTargetOrder();
                }}
                className="w-full px-3 py-2 text-xs font-medium border border-[#E7DEC8] rounded-lg bg-[#FAF5E8] text-[#171412]"
              >
                <option value="">+ Start New Customer / Table Order</option>
                {openTabs.map((tab) => (
                  <option key={tab.id} value={tab.id}>
                    Add to: {tab.customerName} ({tab.orderNumber} · {formatMoney(tab.unpaidAmount, sym)} open)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 1-Tap Table & Channel Chips (hidden when appending to existing tab) */}
          {!selectedOpenOrder && (
            <>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#5C5449]">
                  1-Tap Table / Takeaway
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_TABLES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => handleQuickTable(t)}
                      className={`px-2.5 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors ${
                        tableNumber === t && orderType === 'Dine-In'
                          ? 'bg-[#F4B41A] text-[#171412]'
                          : 'bg-[#F3ECDA] text-[#171412] hover:bg-[#E7DEC8]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleQuickTable('Takeaway')}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      orderType === 'Takeaway'
                        ? 'bg-[#F4B41A] text-[#171412]'
                        : 'bg-[#F3ECDA] text-[#171412] hover:bg-[#E7DEC8]'
                    }`}
                  >
                    Takeaway
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[#5C5449] mb-1">
                    Customer / Table
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Table 1 or Name"
                    className="w-full px-3 py-1.5 text-sm border border-[#E7DEC8] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#171412]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5C5449] mb-1">
                    Channel
                  </label>
                  <select
                    value={orderType}
                    onChange={(e) => setOrderType(e.target.value as OrderType)}
                    className="w-full px-3 py-1.5 text-sm border border-[#E7DEC8] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#171412]"
                  >
                    {ORDER_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          {/* Cart Items */}
          <div className="border-t border-b border-[#E7DEC8] py-3 space-y-2.5 max-h-56 overflow-y-auto">
            {cart.length === 0 ? (
              <p className="text-xs text-[#5C5449] py-4 text-center">
                Tap dishes on the left to build the order fast.
              </p>
            ) : (
              cart.map((line) => (
                <div key={line.itemId} className="flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[#171412] truncate">{line.name}</p>
                    <p className="text-xs font-mono tabular-nums text-[#5C5449]">
                      {formatMoney(line.price, sym)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateQty(line.itemId, -1)}
                      className="w-7 h-7 flex items-center justify-center border border-[#E7DEC8] rounded-md hover:bg-[#F3ECDA]"
                      aria-label={`Decrease ${line.name}`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center font-mono tabular-nums text-xs font-bold">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(line.itemId, 1)}
                      className="w-7 h-7 flex items-center justify-center border border-[#E7DEC8] rounded-md hover:bg-[#F3ECDA]"
                      aria-label={`Increase ${line.name}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="w-20 text-right font-mono tabular-nums font-semibold text-[#171412] shrink-0">
                    {formatMoney(line.lineTotal, sym)}
                  </div>
                  <button
                    type="button"
                    onClick={() => updateQty(line.itemId, -line.quantity)}
                    className="p-1 text-[#786F62] hover:text-[#991B1B]"
                    aria-label={`Remove ${line.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Totals */}
          <div className="space-y-1 text-sm">
            {!selectedOpenOrder && (
              <div className="flex items-center justify-between gap-2 pb-1">
                <span className="text-xs text-[#5C5449]">Discount ({sym})</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                  className="w-24 px-2 py-1 text-right text-xs font-mono tabular-nums border border-[#E7DEC8] rounded-md bg-white"
                />
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-[#171412]">
              <span>{selectedOpenOrder ? 'Added Items Total' : 'Order Total'}</span>
              <span className="font-mono tabular-nums">{formatMoney(totalAmount, sym)}</span>
            </div>
          </div>

          {/* Pay-After-Eat Default Toggle (only for new orders) */}
          {!selectedOpenOrder && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#F3ECDA] rounded-lg">
                {(
                  [
                    { id: 'unpaid', label: 'Pay Later (Tab)' },
                    { id: 'paid', label: 'Paid Now' },
                    { id: 'partial', label: 'Partial' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setSettlementMode(mode.id)}
                    className={`py-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      settlementMode === mode.id
                        ? 'bg-[#171412] text-[#FFFDF7]'
                        : 'text-[#5C5449] hover:text-[#171412]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {settlementMode !== 'unpaid' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-1.5">
                    {SETTLEMENT_METHODS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPaymentMethod(m)}
                        className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                          paymentMethod === m
                            ? 'bg-[#F4B41A] border-[#F4B41A] text-[#171412]'
                            : 'bg-white border-[#E7DEC8] text-[#171412] hover:bg-[#FAF5E8]'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>

                  {settlementMode === 'partial' && (
                    <div>
                      <label className="block text-xs font-medium text-[#5C5449] mb-1">
                        Paid Now ({sym})
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={totalAmount}
                        step="any"
                        value={partialPaidInput}
                        onChange={(e) => setPartialPaidInput(e.target.value)}
                        className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-[#E7DEC8] rounded-lg bg-white"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {!selectedOpenOrder && (
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Kitchen note (e.g. spicy, no onion)"
              className="w-full px-3 py-1.5 text-xs border border-[#E7DEC8] rounded-lg bg-white"
            />
          )}

          <button
            type="submit"
            disabled={cart.length === 0 || submitting}
            className="w-full py-3 px-4 text-sm font-bold text-[#171412] bg-[#F4B41A] rounded-lg hover:bg-[#E5A714] transition-colors disabled:opacity-50"
          >
            {submitting
              ? 'Sending Order...'
              : selectedOpenOrder
                ? `Add ${cart.length} Item(s) to Tab (${formatMoney(totalAmount, sym)})`
                : settlementMode === 'unpaid'
                  ? `Send Order · Pay After Eating (${formatMoney(totalAmount, sym)})`
                  : `Complete & Paid via ${paymentMethod} (${formatMoney(totalAmount, sym)})`}
          </button>
        </div>
      </form>
    </div>
  );
}
