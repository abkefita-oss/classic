import { useEffect, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Plus, X } from 'lucide-react';
import { CURRENCY_PRESETS, VALIDATION_LIMITS } from '../constants/validation';
import { importFullClassicMenu, updateStoreSettings } from '../services/erpService';
import type { StoreSettings } from '../types/erp';

interface SettingsViewProps {
  uid: string;
  settings: StoreSettings;
}

export function SettingsView({ uid, settings }: SettingsViewProps) {
  const [storeName, setStoreName] = useState(settings.storeName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [currencyCode, setCurrencyCode] = useState(settings.currencyCode);
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol);
  const [taxRate, setTaxRate] = useState(String(settings.taxRate));
  const [serviceChargeRate, setServiceChargeRate] = useState(String(settings.serviceChargeRate));
  const [categories, setCategories] = useState<string[]>(settings.defaultCategories);
  const [newCatInput, setNewCatInput] = useState('');
  const [receiptNote, setReceiptNote] = useState(settings.receiptNote);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    setStoreName(settings.storeName);
    setTagline(settings.tagline);
    setCurrencyCode(settings.currencyCode);
    setCurrencySymbol(settings.currencySymbol);
    setTaxRate(String(settings.taxRate));
    setServiceChargeRate(String(settings.serviceChargeRate));
    setCategories(settings.defaultCategories);
    setReceiptNote(settings.receiptNote);
  }, [settings]);

  const handleCurrencyPreset = (presetKey: string) => {
    const found = CURRENCY_PRESETS.find((c) => c.code === presetKey);
    if (found) {
      setCurrencyCode(found.code === 'ETB_BR' ? 'ETB' : found.code);
      setCurrencySymbol(found.symbol);
    }
  };

  const handleAddCategory = () => {
    const clean = newCatInput.trim().slice(0, VALIDATION_LIMITS.CATEGORY_NAME_MAX);
    if (!clean) return;
    if (categories.includes(clean)) {
      setNewCatInput('');
      return;
    }
    if (categories.length >= VALIDATION_LIMITS.CATEGORIES_MAX) return;
    setCategories([...categories, clean]);
    setNewCatInput('');
  };

  const handleRemoveCategory = (cat: string) => {
    if (categories.length <= 1) return;
    setCategories(categories.filter((c) => c !== cat));
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await updateStoreSettings(uid, {
        storeName,
        tagline,
        currencyCode,
        currencySymbol,
        taxRate: Number(taxRate) || 0,
        serviceChargeRate: Number(serviceChargeRate) || 0,
        defaultCategories: categories,
        receiptNote,
        starterSeeded: settings.starterSeeded,
      });
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  const handleSeedStarter = async () => {
    setSeeding(true);
    try {
      await importFullClassicMenu(uid);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <form
        onSubmit={handleSaveSettings}
        className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-6 space-y-6"
      >
        <div className="border-b border-[#E7DEC8] pb-4">
          <h2 className="text-base font-semibold text-[#171412]">
            Generalized Food House Defaults
          </h2>
          <p className="text-xs text-[#5C5449] mt-0.5">
            Configure Classic’s currency, tax rates, receipt message, and default menu categories used across POS and pricing.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#5C5449] mb-1">
              Food House Name
            </label>
            <input
              type="text"
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5449] mb-1">
              Tagline / Specialty
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5449] mb-1">
              Currency Preset
            </label>
            <select
              value={
                CURRENCY_PRESETS.find(
                  (p) =>
                    (p.code === 'ETB_BR' ? 'ETB' : p.code) === currencyCode &&
                    p.symbol === currencySymbol
                )?.code || 'CUSTOM'
              }
              onChange={(e) => handleCurrencyPreset(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
            >
              {CURRENCY_PRESETS.map((preset) => (
                <option key={preset.code} value={preset.code}>
                  {preset.label}
                </option>
              ))}
              <option value="CUSTOM">Custom Currency</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#5C5449] mb-1">
                Code
              </label>
              <input
                type="text"
                required
                value={currencyCode}
                onChange={(e) => setCurrencyCode(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-[#E7DEC8] rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5449] mb-1">
                Symbol
              </label>
              <input
                type="text"
                required
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-[#E7DEC8] rounded-lg bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5449] mb-1">
              Default Tax / VAT (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              step="any"
              value={taxRate}
              onChange={(e) => setTaxRate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E7DEC8] rounded-lg bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5449] mb-1">
              Default Service Charge (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              step="any"
              value={serviceChargeRate}
              onChange={(e) => setServiceChargeRate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E7DEC8] rounded-lg bg-white"
            />
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-[#E7DEC8]">
          <label className="block text-xs font-medium text-[#5C5449]">
            Default Menu Categories ({categories.length}/{VALIDATION_LIMITS.CATEGORIES_MAX})
          </label>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <div
                key={cat}
                className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#F3ECDA] border border-[#E7DEC8] rounded-lg text-xs font-medium text-[#171412]"
              >
                <span>{cat}</span>
                {categories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveCategory(cat)}
                    className="text-[#786F62] hover:text-[#991B1B]"
                    title={`Remove ${cat}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 max-w-md pt-1">
            <input
              type="text"
              value={newCatInput}
              onChange={(e) => setNewCatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCategory();
                }
              }}
              placeholder="Add category..."
              className="flex-1 px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
            />
            <button
              type="button"
              onClick={handleAddCategory}
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium text-[#171412] border border-[#E7DEC8] rounded-lg hover:bg-[#F3ECDA] whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>

        <div className="pt-2 border-t border-[#E7DEC8]">
          <label className="block text-xs font-medium text-[#5C5449] mb-1">
            Receipt Footer Note (Phone & Location)
          </label>
          <input
            type="text"
            value={receiptNote}
            onChange={(e) => setReceiptNote(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-[#E7DEC8] rounded-lg bg-white"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <div>
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                Default settings saved
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 text-xs font-semibold text-[#171412] bg-[#F4B41A] rounded-lg hover:bg-[#E5A714] disabled:opacity-60"
          >
            {saving ? 'Saving Settings...' : 'Save Default Settings'}
          </button>
        </div>
      </form>

      <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-[#171412]">
            Classic Fast Food & Shiro Printed Menu (78 Items)
          </h3>
          <p className="text-xs text-[#5C5449]">
            Import or restore all 78 items from the printed Classic Fast Food & Shiro menu with official Birr (ብር) prices and shop details.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSeedStarter}
          disabled={seeding}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#FFFDF7] bg-[#171412] rounded-lg hover:bg-[#2C2623] whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          <FileSpreadsheet className="w-4 h-4 text-[#F4B41A]" />
          {seeding ? 'Importing 78 Items...' : 'Import Full Menu (78 Items)'}
        </button>
      </div>
    </div>
  );
}
