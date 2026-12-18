import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Minus, Plus, Trash2, X } from 'lucide-react';
import { EXPENSE_CATEGORIES, EXPENSE_PAY_METHODS } from '../constants/validation';
import {
  adjustInventoryQuantity,
  createExpense,
  createInventoryItem,
  deleteExpense,
  deleteInventoryItem,
  formatMoney,
} from '../services/erpService';
import type {
  Expense,
  ExpenseCategory,
  ExpensePayMethod,
  InventoryItem,
  StoreSettings,
} from '../types/erp';

interface InventoryExpensesViewProps {
  uid: string;
  settings: StoreSettings;
  inventory: InventoryItem[];
  expenses: Expense[];
}

export function InventoryExpensesView({
  uid,
  settings,
  inventory,
  expenses,
}: InventoryExpensesViewProps) {
  const [subTab, setSubTab] = useState<'stock' | 'expenses'>('stock');

  const [stockModal, setStockModal] = useState(false);
  const [stkName, setStkName] = useState('');
  const [stkCat, setStkCat] = useState('Dry Pantry');
  const [stkQty, setStkQty] = useState('10');
  const [stkUnit, setStkUnit] = useState('kg');
  const [stkMin, setStkMin] = useState('5');
  const [stkCost, setStkCost] = useState('0');
  const [stkSupplier, setStkSupplier] = useState('');
  const [savingStock, setSavingStock] = useState(false);

  const [expModal, setExpModal] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expCat, setExpCat] = useState<ExpenseCategory>('Ingredients');
  const [expAmount, setExpAmount] = useState('');
  const [expPaidBy, setExpPaidBy] = useState<ExpensePayMethod>('Cash');
  const [expDate, setExpDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expNotes, setExpNotes] = useState('');
  const [savingExp, setSavingExp] = useState(false);

  const sym = settings.currencySymbol;
  const totalExpenses = expenses.reduce((acc, e) => acc + e.amount, 0);
  const lowStockCount = inventory.filter((i) => i.quantity <= i.minThreshold).length;

  const handleAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingStock(true);
    try {
      await createInventoryItem(uid, {
        name: stkName,
        category: stkCat,
        quantity: Number(stkQty) || 0,
        unit: stkUnit,
        minThreshold: Number(stkMin) || 0,
        unitCost: Number(stkCost) || 0,
        supplier: stkSupplier,
      });
      setStkName('');
      setStkSupplier('');
      setStockModal(false);
    } finally {
      setSavingStock(false);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingExp(true);
    try {
      await createExpense(uid, {
        title: expTitle,
        category: expCat,
        amount: Number(expAmount) || 0,
        paidBy: expPaidBy,
        expenseDate: expDate,
        notes: expNotes,
      });
      setExpTitle('');
      setExpAmount('');
      setExpNotes('');
      setExpModal(false);
    } finally {
      setSavingExp(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#F3ECDA] rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setSubTab('stock')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              subTab === 'stock'
                ? 'bg-[#171412] text-[#FFFDF7]'
                : 'text-[#5C5449] hover:text-[#171412]'
            }`}
          >
            Kitchen Pantry ({inventory.length})
            {lowStockCount > 0 ? ` · ${lowStockCount} Low` : ''}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('expenses')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              subTab === 'expenses'
                ? 'bg-[#171412] text-[#FFFDF7]'
                : 'text-[#5C5449] hover:text-[#171412]'
            }`}
          >
            Daily Expenses ({formatMoney(totalExpenses, sym)})
          </button>
        </div>

        <button
          type="button"
          onClick={() => (subTab === 'stock' ? setStockModal(true) : setExpModal(true))}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#171412] bg-[#F4B41A] rounded-lg hover:bg-[#E5A714] whitespace-nowrap w-fit"
        >
          <Plus className="w-4 h-4" />
          {subTab === 'stock' ? 'Add Stock Item' : 'Record Expense'}
        </button>
      </div>

      {subTab === 'stock' ? (
        <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl overflow-hidden">
          {inventory.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-[#171412]">No ingredients tracked yet</p>
              <p className="text-xs text-[#5C5449]">
                Keep track of shiro flour, injera, oil, beef patties, and packaging supplies.
              </p>
              <button
                type="button"
                onClick={() => setStockModal(true)}
                className="px-4 py-2 text-xs font-semibold text-[#171412] bg-[#F4B41A] rounded-lg hover:bg-[#E5A714]"
              >
                Add First Stock Item
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E7DEC8] bg-[#F3ECDA] text-xs font-semibold text-[#5C5449]">
                    <th className="py-3 px-4">Ingredient / Supply</th>
                    <th className="py-3 px-4">Category & Supplier</th>
                    <th className="py-3 px-4 text-right">On Hand</th>
                    <th className="py-3 px-4 text-right">Reorder At</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Quick Adjust</th>
                    <th className="py-3 px-4 text-right">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE7D4] text-sm">
                  {inventory.map((item) => {
                    const isLow = item.quantity <= item.minThreshold;
                    return (
                      <tr key={item.id} className="hover:bg-[#FAF5E8] transition-colors">
                        <td className="py-3 px-4 font-semibold text-[#171412]">
                          {item.name}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#5C5449]">
                          <p>{item.category}</p>
                          {item.supplier && <p className="text-[#786F62]">{item.supplier}</p>}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#171412]">
                          {item.quantity} {item.unit}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-[#5C5449]">
                          {item.minThreshold} {item.unit}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {isLow ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Low Stock
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              In Stock
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                adjustInventoryQuantity(uid, item.id, Math.max(0, item.quantity - 1))
                              }
                              className="w-7 h-7 inline-flex items-center justify-center border border-[#E7DEC8] rounded-md hover:bg-[#F3ECDA]"
                              title="Use 1 unit"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                adjustInventoryQuantity(uid, item.id, item.quantity + 1)
                              }
                              className="w-7 h-7 inline-flex items-center justify-center border border-[#E7DEC8] rounded-md hover:bg-[#F3ECDA]"
                              title="Add 1 unit"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                adjustInventoryQuantity(uid, item.id, item.quantity + 5)
                              }
                              className="px-2 h-7 text-xs font-mono border border-[#E7DEC8] rounded-md hover:bg-[#F3ECDA]"
                            >
                              +5
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => deleteInventoryItem(uid, item.id)}
                            className="p-1.5 text-[#786F62] hover:text-[#991B1B] rounded-md hover:bg-[#F3ECDA]"
                            title="Delete item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl overflow-hidden">
          {expenses.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-[#171412]">No expenses logged yet</p>
              <p className="text-xs text-[#5C5449]">
                Record market runs, cooking gas, staff wages, and utilities to track net cash flow.
              </p>
              <button
                type="button"
                onClick={() => setExpModal(true)}
                className="px-4 py-2 text-xs font-semibold text-[#171412] bg-[#F4B41A] rounded-lg hover:bg-[#E5A714]"
              >
                Log First Expense
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E7DEC8] bg-[#F3ECDA] text-xs font-semibold text-[#5C5449]">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Expense</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Paid By</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE7D4] text-sm">
                  {expenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-[#FAF5E8] transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-[#5C5449] whitespace-nowrap">
                        {exp.expenseDate}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#171412]">{exp.title}</p>
                        {exp.notes && <p className="text-xs text-[#5C5449]">{exp.notes}</p>}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#5C5449]">{exp.category}</td>
                      <td className="py-3 px-4 text-xs text-[#5C5449]">{exp.paidBy}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#171412] whitespace-nowrap">
                        {formatMoney(exp.amount, sym)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => deleteExpense(uid, exp.id)}
                          className="p-1.5 text-[#786F62] hover:text-[#991B1B] rounded-md hover:bg-[#F3ECDA]"
                          title="Delete expense"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {stockModal && (
        <div className="fixed inset-0 z-50 bg-[#171412]/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddStock}
            className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#171412]">Add Pantry Stock</h3>
              <button
                type="button"
                onClick={() => setStockModal(false)}
                className="p-1 text-[#786F62] hover:text-[#171412]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-[#5C5449] mb-1">Item Name</label>
                <input
                  type="text"
                  required
                  value={stkName}
                  onChange={(e) => setStkName(e.target.value)}
                  placeholder="e.g. Cooking Oil / Berbere"
                  className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">Category</label>
                <input
                  type="text"
                  required
                  value={stkCat}
                  onChange={(e) => setStkCat(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">Unit</label>
                <input
                  type="text"
                  required
                  value={stkUnit}
                  onChange={(e) => setStkUnit(e.target.value)}
                  placeholder="kg / L / pcs"
                  className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">Quantity</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="any"
                  value={stkQty}
                  onChange={(e) => setStkQty(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E7DEC8] rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">Min Alert Level</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="any"
                  value={stkMin}
                  onChange={(e) => setStkMin(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E7DEC8] rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">Unit Cost ({sym})</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={stkCost}
                  onChange={(e) => setStkCost(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E7DEC8] rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">Supplier</label>
                <input
                  type="text"
                  value={stkSupplier}
                  onChange={(e) => setStkSupplier(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStockModal(false)}
                className="px-4 py-2 text-xs font-medium text-[#171412] border border-[#E7DEC8] rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingStock}
                className="px-4 py-2 text-xs font-semibold text-[#171412] bg-[#F4B41A] rounded-lg hover:bg-[#E5A714]"
              >
                {savingStock ? 'Saving...' : 'Save Stock'}
              </button>
            </div>
          </form>
        </div>
      )}

      {expModal && (
        <div className="fixed inset-0 z-50 bg-[#171412]/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddExpense}
            className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#171412]">Record Daily Expense</h3>
              <button
                type="button"
                onClick={() => setExpModal(false)}
                className="p-1 text-[#786F62] hover:text-[#171412]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-[#5C5449] mb-1">Description</label>
                <input
                  type="text"
                  required
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="e.g. Morning tomato & onion purchase"
                  className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">Category</label>
                <select
                  value={expCat}
                  onChange={(e) => setExpCat(e.target.value as ExpenseCategory)}
                  className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">Amount ({sym})</label>
                <input
                  type="number"
                  required
                  min="0.01"
                  step="any"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E7DEC8] rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">Paid By</label>
                <select
                  value={expPaidBy}
                  onChange={(e) => setExpPaidBy(e.target.value as ExpensePayMethod)}
                  className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
                >
                  {EXPENSE_PAY_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-[#E7DEC8] rounded-lg bg-white"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-[#5C5449] mb-1">Notes</label>
                <input
                  type="text"
                  value={expNotes}
                  onChange={(e) => setExpNotes(e.target.value)}
                  placeholder="Optional receipt details"
                  className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setExpModal(false)}
                className="px-4 py-2 text-xs font-medium text-[#171412] border border-[#E7DEC8] rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingExp}
                className="px-4 py-2 text-xs font-semibold text-[#171412] bg-[#F4B41A] rounded-lg hover:bg-[#E5A714]"
              >
                {savingExp ? 'Saving...' : 'Save Expense'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
