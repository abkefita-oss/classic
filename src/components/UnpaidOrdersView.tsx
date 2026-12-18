import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { SETTLEMENT_METHODS } from '../constants/validation';
import {
  deleteOrder,
  formatMoney,
  recordOrderPayment,
  voidOrder,
} from '../services/erpService';
import type { Order, PaymentMethod, StoreSettings } from '../types/erp';

interface UnpaidOrdersViewProps {
  uid: string;
  settings: StoreSettings;
  orders: Order[];
  onNewOrder: () => void;
  onAddToOrder: (orderId: string) => void;
}

export function UnpaidOrdersView({
  uid,
  settings,
  orders,
  onNewOrder,
  onAddToOrder,
}: UnpaidOrdersViewProps) {
  const [filter, setFilter] = useState<'all' | 'unpaid_only' | 'paid' | 'void'>('unpaid_only');
  const [search, setSearch] = useState('');
  const [collectingOrder, setCollectingOrder] = useState<Order | null>(null);
  const [collectAmount, setCollectAmount] = useState('');
  const [collectMethod, setCollectMethod] = useState<PaymentMethod>('Cash');
  const [savingPayment, setSavingPayment] = useState(false);
  const [quickSettling, setQuickSettling] = useState<string | null>(null);
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);

  const sym = settings.currencySymbol;

  const activeOrders = useMemo(
    () => orders.filter((o) => o.paymentStatus !== 'void'),
    [orders]
  );

  const totalCollected = useMemo(
    () => activeOrders.reduce((acc, o) => acc + o.paidAmount, 0),
    [activeOrders]
  );
  const totalUnpaid = useMemo(
    () => activeOrders.reduce((acc, o) => acc + o.unpaidAmount, 0),
    [activeOrders]
  );
  const unpaidCount = useMemo(
    () => activeOrders.filter((o) => o.unpaidAmount > 0.01).length,
    [activeOrders]
  );

  const cashTotal = useMemo(
    () => activeOrders.filter((o) => o.paymentMethod === 'Cash').reduce((a, o) => a + o.paidAmount, 0),
    [activeOrders]
  );
  const telebirrTotal = useMemo(
    () => activeOrders.filter((o) => o.paymentMethod === 'Telebirr').reduce((a, o) => a + o.paidAmount, 0),
    [activeOrders]
  );
  const cbeTotal = useMemo(
    () => activeOrders.filter((o) => o.paymentMethod === 'CBE').reduce((a, o) => a + o.paidAmount, 0),
    [activeOrders]
  );

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (filter === 'unpaid_only' && !(o.paymentStatus === 'unpaid' || o.paymentStatus === 'partial')) {
        return false;
      }
      if (filter === 'paid' && o.paymentStatus !== 'paid') return false;
      if (filter === 'void' && o.paymentStatus !== 'void') return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          o.customerName.toLowerCase().includes(q) ||
          o.orderNumber.toLowerCase().includes(q) ||
          o.tableNumber.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, filter, search]);

  const openCollectModal = (order: Order) => {
    setCollectingOrder(order);
    setCollectAmount(String(order.unpaidAmount));
    setCollectMethod('Cash');
  };

  const handleQuickPay = async (order: Order, method: PaymentMethod) => {
    setQuickSettling(`${order.id}_${method}`);
    try {
      await recordOrderPayment(uid, order, order.unpaidAmount, method);
    } finally {
      setQuickSettling(null);
    }
  };

  const handleCollectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectingOrder) return;
    const amt = Number(collectAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;

    setSavingPayment(true);
    try {
      await recordOrderPayment(uid, collectingOrder, amt, collectMethod);
      setCollectingOrder(null);
    } finally {
      setSavingPayment(false);
    }
  };

  const handleVoid = async (order: Order) => {
    await voidOrder(uid, order.id, 'Voided from orders ledger');
  };

  const handleDelete = async (order: Order) => {
    await deleteOrder(uid, order.id);
  };

  const renderStatus = (status: Order['paymentStatus']) => {
    if (status === 'paid') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Paid
        </span>
      );
    }
    if (status === 'partial') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B45309]">
          <Clock className="w-3.5 h-3.5" />
          Partial
        </span>
      );
    }
    if (status === 'void') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#786F62]">
          <Ban className="w-3.5 h-3.5" />
          Void
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#991B1B]">
        <AlertCircle className="w-3.5 h-3.5" />
        Unpaid Tab
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Unpaid & Channel Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-[#5C5449]">Total Unpaid (Open Tabs)</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-[#991B1B]">
            {formatMoney(totalUnpaid, sym)}
          </p>
          <p className="text-xs text-[#5C5449]">{unpaidCount} customers eating / pending</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-[#5C5449]">Cash Collected</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-[#171412]">
            {formatMoney(cashTotal, sym)}
          </p>
          <p className="text-xs text-[#5C5449]">In register drawer</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-[#5C5449]">Telebirr Collected</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-[#171412]">
            {formatMoney(telebirrTotal, sym)}
          </p>
          <p className="text-xs text-[#5C5449]">Mobile wallet receipts</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-[#5C5449]">CBE Collected</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-[#171412]">
            {formatMoney(cbeTotal, sym)}
          </p>
          <p className="text-xs text-[#5C5449]">Total paid: {formatMoney(totalCollected, sym)}</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#E7DEC8] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-[#F3ECDA] rounded-lg overflow-x-auto">
            {(
              [
                { id: 'unpaid_only', label: `Unpaid & Open (${unpaidCount})` },
                { id: 'all', label: `All (${orders.length})` },
                { id: 'paid', label: 'Paid' },
                { id: 'void', label: 'Void' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab.id
                    ? 'bg-[#171412] text-[#FFFDF7]'
                    : 'text-[#5C5449] hover:text-[#171412]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#786F62] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search table, guest, ticket #..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF5E8] border border-[#E7DEC8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#171412]"
            />
          </div>
        </div>

        {/* Orders Table */}
        {filteredOrders.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-[#171412]">
              {filter === 'unpaid_only'
                ? 'No open unpaid tabs right now'
                : 'No matching orders yet'}
            </p>
            <p className="text-xs text-[#5C5449]">
              {filter === 'unpaid_only'
                ? 'All customers have paid. New orders start here until settled.'
                : 'Create a new order from Counter POS to see it listed here.'}
            </p>
            <button
              type="button"
              onClick={onNewOrder}
              className="px-4 py-2 text-xs font-semibold text-[#171412] bg-[#F4B41A] rounded-lg hover:bg-[#E5A714]"
            >
              Take Fast Order
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E7DEC8] bg-[#F3ECDA] text-xs font-semibold text-[#5C5449]">
                  <th className="py-3 px-4">Ticket</th>
                  <th className="py-3 px-4">Customer / Table</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Unpaid</th>
                  <th className="py-3 px-4">Status / Method</th>
                  <th className="py-3 px-4 text-right">Fast Settle & Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7D4] text-sm">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#FAF5E8] transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-medium text-[#5C5449] whitespace-nowrap">
                      {order.orderNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#171412]">{order.customerName}</p>
                      <p className="text-xs text-[#5C5449]">
                        {order.orderType}
                        {order.tableNumber ? ` · ${order.tableNumber}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5C5449] max-w-xs truncate">
                      {order.items.map((it) => `${it.quantity}× ${it.name}`).join(', ')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#171412] whitespace-nowrap">
                      {formatMoney(order.totalAmount, sym)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                        order.unpaidAmount > 0 ? 'text-[#991B1B]' : 'text-[#786F62]'
                      }`}
                    >
                      {formatMoney(order.unpaidAmount, sym)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="space-y-0.5">
                        {renderStatus(order.paymentStatus)}
                        {order.paymentStatus === 'paid' && (
                          <p className="text-xs text-[#5C5449]">{order.paymentMethod}</p>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {(order.paymentStatus === 'unpaid' || order.paymentStatus === 'partial') && (
                          <>
                            <button
                              type="button"
                              onClick={() => onAddToOrder(order.id)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#171412] bg-[#F3ECDA] rounded-md hover:bg-[#E7DEC8]"
                              title="Add more food or drinks to this tab"
                            >
                              <Plus className="w-3 h-3" />
                              Add
                            </button>
                            {SETTLEMENT_METHODS.map((method) => (
                              <button
                                key={method}
                                type="button"
                                onClick={() => handleQuickPay(order, method)}
                                disabled={quickSettling !== null}
                                className="px-2 py-1 text-xs font-semibold text-[#FFFDF7] bg-[#171412] rounded-md hover:bg-[#2C2623] disabled:opacity-60"
                                title={`Settle full balance via ${method}`}
                              >
                                {quickSettling === `${order.id}_${method}` ? '...' : method}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => openCollectModal(order)}
                              className="p-1.5 text-[#171412] bg-[#F4B41A] rounded-md hover:bg-[#E5A714]"
                              title="Custom or partial payment"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setViewingOrder(order)}
                          className="p-1.5 text-[#5C5449] hover:text-[#171412] rounded-md hover:bg-[#F3ECDA]"
                          title="View ticket details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {(order.paymentStatus === 'unpaid' || order.paymentStatus === 'partial') && (
                          <button
                            type="button"
                            onClick={() => handleVoid(order)}
                            className="p-1.5 text-[#786F62] hover:text-[#B45309] rounded-md hover:bg-[#F3ECDA]"
                            title="Void order"
                          >
                            <Ban className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(order)}
                          className="p-1.5 text-[#786F62] hover:text-[#991B1B] rounded-md hover:bg-[#F3ECDA]"
                          title="Delete record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Custom / Partial Payment Modal */}
      {collectingOrder && (
        <div className="fixed inset-0 z-50 bg-[#171412]/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCollectSubmit}
            className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-[#171412]">
                  Collect Payment · {collectingOrder.orderNumber}
                </h3>
                <p className="text-xs text-[#5C5449]">
                  {collectingOrder.customerName} · Remaining:{' '}
                  <span className="font-mono font-semibold text-[#991B1B]">
                    {formatMoney(collectingOrder.unpaidAmount, sym)}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCollectingOrder(null)}
                className="p-1 text-[#786F62] hover:text-[#171412]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5449] mb-1">
                Amount Received ({sym})
              </label>
              <input
                type="number"
                required
                min="0.01"
                max={collectingOrder.unpaidAmount}
                step="any"
                value={collectAmount}
                onChange={(e) => setCollectAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E7DEC8] rounded-lg bg-white"
              />
              <div className="flex items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setCollectAmount(String(collectingOrder.unpaidAmount))}
                  className="text-xs font-medium text-[#171412] underline"
                >
                  Full balance ({formatMoney(collectingOrder.unpaidAmount, sym)})
                </button>
                <span className="text-[#C7BBA0]">·</span>
                <button
                  type="button"
                  onClick={() =>
                    setCollectAmount(String(Math.round((collectingOrder.unpaidAmount / 2) * 100) / 100))
                  }
                  className="text-xs font-medium text-[#171412] underline"
                >
                  50% partial
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                Payment Method Used
              </label>
              <div className="grid grid-cols-3 gap-2">
                {SETTLEMENT_METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCollectMethod(m)}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-colors ${
                      collectMethod === m
                        ? 'bg-[#F4B41A] border-[#F4B41A] text-[#171412]'
                        : 'bg-white border-[#E7DEC8] text-[#171412] hover:bg-[#FAF5E8]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCollectingOrder(null)}
                className="px-4 py-2 text-xs font-medium text-[#171412] border border-[#E7DEC8] rounded-lg hover:bg-[#F3ECDA]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingPayment}
                className="px-4 py-2 text-xs font-semibold text-[#FFFDF7] bg-[#171412] rounded-lg hover:bg-[#2C2623] disabled:opacity-60"
              >
                {savingPayment ? 'Recording...' : `Confirm ${collectMethod} Payment`}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Receipt / Ticket Detail Modal */}
      {viewingOrder && (
        <div className="fixed inset-0 z-50 bg-[#171412]/50 flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E7DEC8] pb-3">
              <div>
                <h3 className="text-base font-semibold text-[#171412]">
                  {settings.storeName} · {viewingOrder.orderNumber}
                </h3>
                <p className="text-xs text-[#5C5449]">
                  {viewingOrder.customerName} · {viewingOrder.orderType}
                  {viewingOrder.tableNumber ? ` · ${viewingOrder.tableNumber}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingOrder(null)}
                className="p-1 text-[#786F62] hover:text-[#171412]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-sm">
              {viewingOrder.items.map((item, idx) => (
                <div key={`${item.itemId}_${idx}`} className="flex justify-between gap-4">
                  <span className="text-[#171412]">
                    {item.quantity}× {item.name}
                  </span>
                  <span className="font-mono tabular-nums text-[#171412]">
                    {formatMoney(item.lineTotal, sym)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-[#E7DEC8] pt-3 space-y-1 text-sm">
              <div className="flex justify-between text-[#5C5449]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatMoney(viewingOrder.subtotal, sym)}</span>
              </div>
              {viewingOrder.taxAmount > 0 && (
                <div className="flex justify-between text-[#5C5449]">
                  <span>Tax & Service</span>
                  <span className="font-mono tabular-nums">{formatMoney(viewingOrder.taxAmount, sym)}</span>
                </div>
              )}
              {viewingOrder.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="font-mono tabular-nums">-{formatMoney(viewingOrder.discountAmount, sym)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-[#171412] pt-1">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatMoney(viewingOrder.totalAmount, sym)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Paid ({viewingOrder.paymentMethod})</span>
                <span className="font-mono tabular-nums">{formatMoney(viewingOrder.paidAmount, sym)}</span>
              </div>
              <div className="flex justify-between font-semibold text-[#991B1B]">
                <span>Unpaid Balance</span>
                <span className="font-mono tabular-nums">{formatMoney(viewingOrder.unpaidAmount, sym)}</span>
              </div>
            </div>

            {viewingOrder.notes && (
              <p className="text-xs text-[#5C5449] bg-[#FAF5E8] p-2.5 rounded-lg border border-[#E7DEC8]">
                Note: {viewingOrder.notes}
              </p>
            )}

            {settings.receiptNote && (
              <p className="text-xs text-center text-[#5C5449] pt-1">{settings.receiptNote}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
