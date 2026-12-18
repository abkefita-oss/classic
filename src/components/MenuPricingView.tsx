import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Edit3,
  FileSpreadsheet,
  Percent,
  Plus,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { DISH_IMAGES, STATIONS } from '../constants/validation';
import {
  bulkAdjustCategoryPrices,
  createMenuItem,
  deleteMenuItem,
  formatMoney,
  importFullClassicMenu,
  toggleMenuItemAvailability,
  updateMenuItemFull,
  updateMenuItemPrice,
} from '../services/erpService';
import type { MenuItem, StationType, StoreSettings } from '../types/erp';
import { DishThumbnail } from './DishThumbnail';

interface MenuPricingViewProps {
  uid: string;
  settings: StoreSettings;
  menuItems: MenuItem[];
}

export function MenuPricingView({ uid, settings, menuItems }: MenuPricingViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [inlinePriceId, setInlinePriceId] = useState<string | null>(null);
  const [inlinePriceVal, setInlinePriceVal] = useState('');
  const [savingInline, setSavingInline] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(settings.defaultCategories[0] || 'የጾም ምሳ (Fasting Lunch)');
  const [price, setPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [unit, setUnit] = useState('Plate');
  const [station, setStation] = useState<StationType>('Shiro Kitchen');
  const [available, setAvailable] = useState(true);
  const [imageKey, setImageKey] = useState('');
  const [savingItem, setSavingItem] = useState(false);

  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkCategory, setBulkCategory] = useState('All');
  const [bulkMode, setBulkMode] = useState<'percent' | 'fixed'>('percent');
  const [bulkAmount, setBulkAmount] = useState('10');
  const [savingBulk, setSavingBulk] = useState(false);
  const [importingMenu, setImportingMenu] = useState(false);

  const handleImportPrinted = async () => {
    setImportingMenu(true);
    try {
      await importFullClassicMenu(uid);
    } finally {
      setImportingMenu(false);
    }
  };

  const sym = settings.currencySymbol;

  const categories = useMemo(() => {
    const set = new Set<string>(settings.defaultCategories);
    menuItems.forEach((m) => set.add(m.category));
    return Array.from(set);
  }, [settings.defaultCategories, menuItems]);

  const filtered = useMemo(() => {
    return menuItems.filter((item) => {
      const catOk = categoryFilter === 'All' || item.category === categoryFilter;
      const searchOk =
        !search.trim() ||
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.category.toLowerCase().includes(search.toLowerCase()) ||
        item.station.toLowerCase().includes(search.toLowerCase());
      return catOk && searchOk;
    });
  }, [menuItems, categoryFilter, search]);

  const openAddModal = () => {
    setEditingItem(null);
    setName('');
    setCategory(settings.defaultCategories[0] || 'የጾም ምሳ (Fasting Lunch)');
    setPrice('');
    setCostPrice('0');
    setUnit('Plate');
    setStation('Shiro Kitchen');
    setAvailable(true);
    setImageKey('');
    setModalOpen(true);
  };

  const openEditModal = (item: MenuItem) => {
    setEditingItem(item);
    setName(item.name);
    setCategory(item.category);
    setPrice(String(item.price));
    setCostPrice(String(item.costPrice));
    setUnit(item.unit);
    setStation(item.station);
    setAvailable(item.available);
    setImageKey(item.imageKey);
    setModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingItem(true);
    try {
      const payload = {
        name,
        category,
        price: Number(price) || 0,
        costPrice: Number(costPrice) || 0,
        unit,
        station,
        available,
        imageKey,
      };
      if (editingItem) {
        await updateMenuItemFull(uid, editingItem.id, payload);
      } else {
        await createMenuItem(uid, payload);
      }
      setModalOpen(false);
    } finally {
      setSavingItem(false);
    }
  };

  const startInlinePrice = (item: MenuItem) => {
    setInlinePriceId(item.id);
    setInlinePriceVal(String(item.price));
  };

  const commitInlinePrice = async (item: MenuItem) => {
    const parsed = Number(inlinePriceVal);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setInlinePriceId(null);
      return;
    }
    if (parsed === item.price) {
      setInlinePriceId(null);
      return;
    }
    setSavingInline(true);
    try {
      await updateMenuItemPrice(uid, item.id, parsed);
      setInlinePriceId(null);
    } finally {
      setSavingInline(false);
    }
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetItems =
      bulkCategory === 'All'
        ? menuItems
        : menuItems.filter((m) => m.category === bulkCategory);
    if (targetItems.length === 0) return;

    setSavingBulk(true);
    try {
      await bulkAdjustCategoryPrices(uid, targetItems, bulkMode, Number(bulkAmount) || 0);
      setBulkOpen(false);
    } finally {
      setSavingBulk(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#786F62] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter foods or stations..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF5E8] border border-[#E7DEC8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#171412]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F3ECDA] rounded-lg overflow-x-auto max-w-full">
            {['All', ...categories].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-[#171412] text-[#FFFDF7]'
                    : 'text-[#5C5449] hover:text-[#171412]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {menuItems.length < 78 && (
            <button
              type="button"
              onClick={handleImportPrinted}
              disabled={importingMenu}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#171412] bg-[#F4B41A] rounded-lg hover:bg-[#E5A714] whitespace-nowrap disabled:opacity-60"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              {importingMenu ? 'Importing 78 Items...' : 'Import Printed Menu (78)'}
            </button>
          )}
          {menuItems.length > 0 && (
            <button
              type="button"
              onClick={() => setBulkOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#171412] bg-[#FFFDF7] border border-[#E7DEC8] rounded-lg hover:bg-[#F3ECDA] whitespace-nowrap"
            >
              <Percent className="w-3.5 h-3.5" />
              Bulk Price Update
            </button>
          )}
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#FFFDF7] bg-[#171412] rounded-lg hover:bg-[#2C2623] whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#F4B41A]" />
            Add Food Item
          </button>
        </div>
      </div>

      {/* Menu Price Table */}
      <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-[#171412]">
              No food items in this view
            </p>
            <p className="text-xs text-[#5C5449]">
              Import the 78-item Classic printed menu or add custom dishes and adjust selling prices anytime.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="px-4 py-2 text-xs font-semibold text-[#171412] bg-[#F4B41A] rounded-lg hover:bg-[#E5A714]"
            >
              Add First Food Item
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E7DEC8] bg-[#F3ECDA] text-xs font-semibold text-[#5C5449]">
                  <th className="py-3 px-4">Food / Drink</th>
                  <th className="py-3 px-4">Category & Station</th>
                  <th className="py-3 px-4 text-right">Selling Price (Click to Edit)</th>
                  <th className="py-3 px-4 text-right">Cost</th>
                  <th className="py-3 px-4 text-right">Margin</th>
                  <th className="py-3 px-4">Availability</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7D4] text-sm">
                {filtered.map((item) => {
                  const margin = item.price - item.costPrice;
                  const marginPct =
                    item.price > 0 ? Math.round((margin / item.price) * 100) : 0;

                  return (
                    <tr key={item.id} className="hover:bg-[#FAF5E8] transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <DishThumbnail imageKey={item.imageKey} alt={item.name} size="sm" />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#171412] truncate">{item.name}</p>
                            <p className="text-xs text-[#5C5449]">Per {item.unit}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-xs text-[#5C5449]">
                        <p className="font-medium text-[#171412]">{item.category}</p>
                        <p>{item.station}</p>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {inlinePriceId === item.id ? (
                          <div className="inline-flex items-center gap-1 justify-end">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              autoFocus
                              value={inlinePriceVal}
                              onChange={(e) => setInlinePriceVal(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') void commitInlinePrice(item);
                                if (e.key === 'Escape') setInlinePriceId(null);
                              }}
                              className="w-24 px-2 py-1 text-right font-mono tabular-nums text-sm border border-[#171412] rounded-md bg-white focus:outline-none"
                            />
                            <span className="text-xs font-mono text-[#5C5449]">{sym}</span>
                            <button
                              type="button"
                              disabled={savingInline}
                              onClick={() => commitInlinePrice(item)}
                              className="p-1 text-emerald-700 hover:bg-emerald-50 rounded"
                              title="Save price"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setInlinePriceId(null)}
                              className="p-1 text-[#786F62] hover:bg-[#F3ECDA] rounded"
                              title="Cancel"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startInlinePrice(item)}
                            className="inline-flex items-center gap-1.5 font-mono tabular-nums font-bold text-[#171412] px-2.5 py-1 rounded-md hover:bg-[#FEF6DC] transition-colors"
                            title="Click to edit price"
                          >
                            <span>{formatMoney(item.price, sym)}</span>
                            <Edit3 className="w-3 h-3 text-[#786F62]" />
                          </button>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#5C5449] whitespace-nowrap">
                        {item.costPrice > 0 ? formatMoney(item.costPrice, sym) : '—'}
                      </td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs whitespace-nowrap">
                        {item.costPrice > 0 ? (
                          <span className={margin >= 0 ? 'text-emerald-700 font-medium' : 'text-[#991B1B] font-medium'}>
                            {formatMoney(margin, sym)} ({marginPct}%)
                          </span>
                        ) : (
                          <span className="text-[#786F62]">—</span>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => toggleMenuItemAvailability(uid, item.id, !item.available)}
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            item.available ? 'text-emerald-700' : 'text-[#786F62]'
                          }`}
                        >
                          {item.available ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Available
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5" />
                              Sold Out
                            </>
                          )}
                        </button>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="px-2.5 py-1 text-xs font-medium text-[#171412] border border-[#E7DEC8] rounded-md hover:bg-[#F3ECDA]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteMenuItem(uid, item.id)}
                            className="p-1.5 text-[#786F62] hover:text-[#991B1B] rounded-md hover:bg-[#F3ECDA]"
                            title="Delete item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Food Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#171412]/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveItem}
            className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#171412]">
                {editingItem ? `Edit ${editingItem.name}` : 'Add Food / Drink Item'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#786F62] hover:text-[#171412]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#5C5449] mb-1">
                  Food Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. ተጋቢኖ ሽሮ"
                  className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">
                  Prep Station
                </label>
                <select
                  value={station}
                  onChange={(e) => setStation(e.target.value as StationType)}
                  className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
                >
                  {STATIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">
                  Selling Price ({sym})
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="any"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="300"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E7DEC8] rounded-lg bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">
                  Ingredient Cost ({sym})
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E7DEC8] rounded-lg bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">
                  Serving Unit
                </label>
                <input
                  type="text"
                  required
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="Plate / Claypot / Wrap"
                  className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">
                  Dish Photo Style
                </label>
                <select
                  value={imageKey}
                  onChange={(e) => setImageKey(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
                >
                  <option value="">No photo (Icon)</option>
                  {Object.entries(DISH_IMAGES).map(([key, info]) => (
                    <option key={key} value={key}>
                      {info.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 flex items-center gap-2 pt-1">
                <input
                  id="item-available"
                  type="checkbox"
                  checked={available}
                  onChange={(e) => setAvailable(e.target.checked)}
                  className="rounded border-[#E7DEC8]"
                />
                <label htmlFor="item-available" className="text-sm text-[#171412]">
                  Available for ordering right now
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-[#171412] border border-[#E7DEC8] rounded-lg hover:bg-[#F3ECDA]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingItem}
                className="px-4 py-2 text-xs font-semibold text-[#171412] bg-[#F4B41A] rounded-lg hover:bg-[#E5A714] disabled:opacity-60"
              >
                {savingItem ? 'Saving...' : editingItem ? 'Save Changes' : 'Add to Menu'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk Price Update Modal */}
      {bulkOpen && (
        <div className="fixed inset-0 z-50 bg-[#171412]/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleBulkSubmit}
            className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-[#171412]">
                  Bulk Price Adjustment
                </h3>
                <p className="text-xs text-[#5C5449]">
                  Update prices across a category in one step
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="p-1 text-[#786F62] hover:text-[#171412]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5449] mb-1">
                Target Category
              </label>
              <select
                value={bulkCategory}
                onChange={(e) => setBulkCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
              >
                <option value="All">All Menu Items ({menuItems.length})</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">
                  Adjustment Type
                </label>
                <select
                  value={bulkMode}
                  onChange={(e) => setBulkMode(e.target.value as 'percent' | 'fixed')}
                  className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="fixed">Fixed Amount ({sym})</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5449] mb-1">
                  Amount (+/-)
                </label>
                <input
                  type="number"
                  required
                  step="any"
                  value={bulkAmount}
                  onChange={(e) => setBulkAmount(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E7DEC8] rounded-lg bg-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="px-4 py-2 text-xs font-medium text-[#171412] border border-[#E7DEC8] rounded-lg hover:bg-[#F3ECDA]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingBulk}
                className="px-4 py-2 text-xs font-semibold text-[#171412] bg-[#F4B41A] rounded-lg hover:bg-[#E5A714] disabled:opacity-60"
              >
                {savingBulk ? 'Updating...' : 'Apply New Prices'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
