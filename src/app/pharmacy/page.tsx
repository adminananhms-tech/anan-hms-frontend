/**
 * File: page.tsx
 *
 * Purpose:
 * Hospital Pharmacy & Formulary Hub for medication management, FEFO batch tracking,
 * supplier registry, inwarding, and counter dispensing.
 *
 * Why this file exists:
 * Hospitals require continuous medication inventory oversight to prevent stockouts of life-saving
 * drugs, block dispensing of expired batches (FEFO), and eliminate transcription errors by streaming
 * completed doctor e-prescriptions directly to the dispensing workstation.
 *
 * Important:
 * - Protected by ProtectedRoute requiring `PHARMACY_VIEW`.
 * - Visual warning banners highlight expiring-soon (<90 days) and expired batches.
 * - Enforces FEFO (First-Expiry, First-Out) by sorting active batches by earliest expiry date.
 *
 * Related features:
 * Consultation E-Prescriptions, IPD Nursing MAR, Patient Billing Ledger
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '@/services/api-client';
import {
  PharmacyItemDetails,
  PharmacyBatchDetails,
  PharmacySupplierDetails,
  PharmacyDispenseDetails,
  Permission,
} from '@clinic-management/types';
import { LoadingState } from '@/components/common/States';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import {
  Pill,
  Package,
  AlertTriangle,
  Clock,
  Plus,
  Search,
  RefreshCw,
  X,
  CheckCircle,
  Truck,
  ShoppingCart,
  Receipt,
  AlertCircle,
} from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';

type PharmacyTab = 'inventory' | 'batches' | 'dispense' | 'queue' | 'suppliers' | 'history';

export default function PharmacyPage() {
  const [activeTab, setActiveTab] = useState<PharmacyTab>('inventory');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Data states
  const [items, setItems] = useState<PharmacyItemDetails[]>([]);
  const [batches, setBatches] = useState<PharmacyBatchDetails[]>([]);
  const [suppliers, setSuppliers] = useState<PharmacySupplierDetails[]>([]);
  const [dispenses, setDispenses] = useState<PharmacyDispenseDetails[]>([]);
  const [rxQueue, setRxQueue] = useState<any[]>([]);

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [batchStatusFilter, setBatchStatusFilter] = useState<'all' | 'active' | 'expiring_soon' | 'expired'>('all');
  const debouncedSearch = useDebounce(searchQuery, 300);

  // Modals
  const [showItemModal, setShowItemModal] = useState(false);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [showDispenseModal, setShowDispenseModal] = useState(false);

  // New Item Form
  const [newItemName, setNewItemName] = useState('');
  const [newItemGeneric, setNewItemGeneric] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('TABLET');
  const [newItemSchedule, setNewItemSchedule] = useState('NORMAL');
  const [newItemUnit, setNewItemUnit] = useState('STRIP');
  const [newItemReorderLevel, setNewItemReorderLevel] = useState(20);
  const [newItemTax, setNewItemTax] = useState(0);

  // New Batch Form
  const [batchItemId, setBatchItemId] = useState('');
  const [batchSupplierId, setBatchSupplierId] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [batchExpiry, setBatchExpiry] = useState('');
  const [batchPurchaseRate, setBatchPurchaseRate] = useState<number>(0);
  const [batchMrp, setBatchMrp] = useState<number>(0);
  const [batchSalePrice, setBatchSalePrice] = useState<number>(0);
  const [batchStock, setBatchStock] = useState<number>(100);

  // New Supplier Form
  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supContact, setSupContact] = useState('');
  const [supDl, setSupDl] = useState('');
  const [supGstin, setSupGstin] = useState('');
  const [supCreditDays, setSupCreditDays] = useState(30);

  // Dispense Form
  const [dispensePatientId, setDispensePatientId] = useState('');
  const [dispenseConsultationId, setDispenseConsultationId] = useState('');
  const [dispenseNotes, setDispenseNotes] = useState('');
  const [dispenseLines, setDispenseLines] = useState<
    { itemId: string; batchId: string; quantity: number; unitPrice: number; name: string }[]
  >([]);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Fetch all core pharmacy data
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [itemsRes, batchesRes, suppliersRes, dispensesRes, queueRes] = await Promise.all([
        api.get<PharmacyItemDetails[]>('/pharmacy/items', { skipCache: true }),
        api.get<PharmacyBatchDetails[]>('/pharmacy/batches', { skipCache: true }),
        api.get<PharmacySupplierDetails[]>('/pharmacy/suppliers', { skipCache: true }),
        api.get<PharmacyDispenseDetails[]>('/pharmacy/dispenses', { skipCache: true }),
        api.get<any[]>('/pharmacy/prescriptions-queue', { skipCache: true }),
      ]);

      if (itemsRes?.data) setItems(itemsRes.data);
      if (batchesRes?.data) setBatches(batchesRes.data);
      if (suppliersRes?.data) setSuppliers(suppliersRes.data);
      if (dispensesRes?.data) setDispenses(dispensesRes.data);
      if (queueRes?.data) setRxQueue(queueRes.data);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load pharmacy data.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Aggregate stats
  const stats = useMemo(() => {
    const totalItems = items.length;
    const lowStockCount = items.filter((i) => i.isLowStock).length;
    const totalBatches = batches.length;
    const expiredCount = batches.filter((b) => b.isExpired).length;
    const expiringSoonCount = batches.filter((b) => b.isExpiringSoon).length;
    const todayDispensedAmount = dispenses.reduce((acc, d) => acc + (d.netAmount || 0), 0);

    return {
      totalItems,
      lowStockCount,
      totalBatches,
      expiredCount,
      expiringSoonCount,
      todayDispensedAmount,
    };
  }, [items, batches, dispenses]);

  // Filtered Items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchSearch =
        !debouncedSearch ||
        item.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        item.genericName.toLowerCase().includes(debouncedSearch.toLowerCase());
      const matchCategory = categoryFilter === 'ALL' || item.category === categoryFilter;
      return matchSearch && matchCategory;
    });
  }, [items, debouncedSearch, categoryFilter]);

  // Filtered Batches
  const filteredBatches = useMemo(() => {
    return batches.filter((b) => {
      if (batchStatusFilter === 'expired') return b.isExpired;
      if (batchStatusFilter === 'expiring_soon') return b.isExpiringSoon;
      if (batchStatusFilter === 'active') return !b.isExpired && !b.isExpiringSoon;
      return true;
    });
  }, [batches, batchStatusFilter]);

  // Submit New Item
  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim() || !newItemGeneric.trim()) {
      showToast('Medicine name and generic molecule are required.', 'error');
      return;
    }

    try {
      setIsSubmitting(true);
      await api.post('/pharmacy/items', {
        name: newItemName.trim(),
        genericName: newItemGeneric.trim(),
        category: newItemCategory,
        scheduleType: newItemSchedule,
        unit: newItemUnit,
        reorderLevel: Number(newItemReorderLevel),
        taxRatePercent: Number(newItemTax),
      });

      showToast(`Added "${newItemName}" to formulary.`);
      setShowItemModal(false);
      setNewItemName('');
      setNewItemGeneric('');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to create item.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Inward Batch
  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchItemId || !batchNumber.trim() || !batchExpiry) {
      showToast('Item, Batch Number, and Expiry Date are mandatory.', 'error');
      return;
    }

    try {
      setIsSubmitting(true);
      await api.post('/pharmacy/batches', {
        itemId: batchItemId,
        supplierId: batchSupplierId || undefined,
        batchNumber: batchNumber.trim(),
        expiryDate: new Date(batchExpiry).toISOString(),
        purchaseRate: Number(batchPurchaseRate),
        mrp: Number(batchMrp),
        salePrice: Number(batchSalePrice),
        currentStock: Number(batchStock),
      });

      showToast(`Inwarded batch "${batchNumber}" successfully.`);
      setShowBatchModal(false);
      setBatchNumber('');
      setBatchExpiry('');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to inward batch.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Supplier
  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim() || !supPhone.trim()) {
      showToast('Supplier name and contact phone are required.', 'error');
      return;
    }

    try {
      setIsSubmitting(true);
      await api.post('/pharmacy/suppliers', {
        name: supName.trim(),
        contactName: supContact.trim() || undefined,
        phone: supPhone.trim(),
        dlNumber: supDl.trim() || undefined,
        gstin: supGstin.trim() || undefined,
        creditDays: Number(supCreditDays),
      });

      showToast(`Registered supplier "${supName}".`);
      setShowSupplierModal(false);
      setSupName('');
      setSupPhone('');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to register supplier.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Auto-Fill Dispense from Prescription Queue
  const handleLoadPrescriptionToDispense = (entry: any) => {
    setDispensePatientId(entry.patient?.id || '');
    setDispenseConsultationId(entry.consultationId || '');
    setDispenseNotes(`Prescribed by Dr. ${entry.doctor?.firstName || ''} ${entry.doctor?.lastName || ''}`);

    const lines: typeof dispenseLines = [];
    if (Array.isArray(entry.prescription)) {
      entry.prescription.forEach((rx: any) => {
        const matchingItem = items.find(
          (it) => it.name.toLowerCase().includes((rx.medicineName || '').toLowerCase()) ||
                  (rx.medicineName || '').toLowerCase().includes(it.name.toLowerCase())
        );

        if (matchingItem && matchingItem.batches && matchingItem.batches.length > 0) {
          // FEFO: Take earliest active batch
          const fefoBatch = matchingItem.batches[0];
          lines.push({
            itemId: matchingItem.id,
            batchId: fefoBatch.id,
            quantity: 10,
            unitPrice: fefoBatch.salePrice,
            name: matchingItem.name,
          });
        }
      });
    }

    setDispenseLines(lines);
    setShowDispenseModal(true);
  };

  // Submit Dispense
  const handleExecuteDispense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (dispenseLines.length === 0) {
      showToast('No medicine items selected for dispensing.', 'error');
      return;
    }

    try {
      setIsSubmitting(true);
      await api.post('/pharmacy/dispense', {
        patientId: dispensePatientId || undefined,
        consultationId: dispenseConsultationId || undefined,
        items: dispenseLines.map((l) => ({
          itemId: l.itemId,
          batchId: l.batchId,
          quantity: Number(l.quantity),
          unitPrice: Number(l.unitPrice),
        })),
        notes: dispenseNotes || undefined,
      });

      showToast('Medications dispensed with atomic FEFO deduction.');
      setShowDispenseModal(false);
      setDispenseLines([]);
      setDispensePatientId('');
      setDispenseConsultationId('');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to dispense medication.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ProtectedRoute permission={Permission.PHARMACY_VIEW}>
      <div className="min-h-screen bg-slate-50/60 p-4 md:p-6 lg:p-8 space-y-6">
        {/* Toast Alert */}
        {toastMessage && (
          <div
            className={`fixed top-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium animate-in fade-in slide-in-from-top-2 ${
              toastMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {toastMessage.type === 'success' ? <CheckCircle className="w-5 h-5 text-emerald-600" /> : <AlertCircle className="w-5 h-5 text-rose-600" />}
            {toastMessage.text}
          </div>
        )}

        {/* Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-teal-50 text-teal-600 rounded-xl border border-teal-100">
              <Pill className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Hospital Pharmacy & Formulary</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800">
                  FEFO Live
                </span>
              </div>
              <p className="text-sm text-slate-500 mt-0.5">
                Batch expiration tracking, doctor prescription streaming, and counter dispensing.
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2.5">
            <button
              onClick={loadData}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            <button
              onClick={() => setShowItemModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Molecule
            </button>

            <button
              onClick={() => setShowBatchModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-xl transition-colors"
            >
              <Package className="w-4 h-4" />
              Inward Batch (GRN)
            </button>
          </div>
        </div>

        {/* Operational KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Molecules</span>
              <Pill className="w-4 h-4 text-slate-400" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">{stats.totalItems}</div>
            <div className="text-xs text-slate-400 mt-1">Formulary catalog</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Stock Batches</span>
              <Package className="w-4 h-4 text-teal-500" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">{stats.totalBatches}</div>
            <div className="text-xs text-slate-400 mt-1">Across all items</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-amber-600">Low Stock Alert</span>
              <AlertTriangle className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-amber-600 mt-2">{stats.lowStockCount}</div>
            <div className="text-xs text-amber-500 mt-1">Below reorder point</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-amber-600">Expiring Soon</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-amber-600 mt-2">{stats.expiringSoonCount}</div>
            <div className="text-xs text-amber-500 mt-1">Within 90 days</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-rose-600">Expired Batches</span>
              <AlertCircle className="w-4 h-4 text-rose-500" />
            </div>
            <div className="text-2xl font-bold text-rose-600 mt-2">{stats.expiredCount}</div>
            <div className="text-xs text-rose-500 mt-1">Locked from dispensing</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Rx Queue</span>
              <ShoppingCart className="w-4 h-4 text-teal-500" />
            </div>
            <div className="text-2xl font-bold text-teal-600 mt-2">{rxQueue.length}</div>
            <div className="text-xs text-slate-400 mt-1">Awaiting dispense</div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1.5 border-b border-slate-200 pb-1 overflow-x-auto whitespace-nowrap">
          <button
            onClick={() => setActiveTab('inventory')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === 'inventory'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Pill className="w-4 h-4" />
            Medicine Formulary ({items.length})
          </button>

          <button
            onClick={() => setActiveTab('batches')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === 'batches'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Package className="w-4 h-4" />
            FEFO Batch Matrix ({batches.length})
          </button>

          <button
            onClick={() => setActiveTab('queue')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === 'queue'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            Doctor Rx Queue
            {rxQueue.length > 0 && (
              <span className="px-2 py-0.5 text-xs rounded-full bg-amber-400 text-amber-950 font-bold">
                {rxQueue.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('suppliers')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === 'suppliers'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Truck className="w-4 h-4" />
            Suppliers & Vendors ({suppliers.length})
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === 'history'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Receipt className="w-4 h-4" />
            Dispense Ledger
          </button>
        </div>

        {/* Loading Indicator */}
        {isLoading && (
          <div className="py-16">
            <LoadingState message="Loading hospital pharmacy inventory..." />
          </div>
        )}

        {/* Tab 1: Formulary Inventory */}
        {!isLoading && activeTab === 'inventory' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-3.5 rounded-xl border border-slate-200">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search brand or generic molecule..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full sm:w-auto px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-teal-500 font-medium text-slate-700"
                >
                  <option value="ALL">All Categories</option>
                  <option value="TABLET">Tablets</option>
                  <option value="CAPSULE">Capsules</option>
                  <option value="SYRUP">Syrups</option>
                  <option value="INJECTION">Injections</option>
                  <option value="OINTMENT">Ointments</option>
                  <option value="CONSUMABLE">Consumables</option>
                  <option value="IV_FLUID">IV Fluids</option>
                </select>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-semibold">
                    <tr>
                      <th className="px-5 py-3.5">Medicine / Brand</th>
                      <th className="px-4 py-3.5">Generic Molecule</th>
                      <th className="px-4 py-3.5">Category</th>
                      <th className="px-4 py-3.5">Schedule</th>
                      <th className="px-4 py-3.5 text-center">Unit</th>
                      <th className="px-4 py-3.5 text-right">Available Stock</th>
                      <th className="px-4 py-3.5 text-center">Status</th>
                      <th className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredItems.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-5 py-12 text-center text-slate-400">
                          No medications found matching current filters.
                        </td>
                      </tr>
                    ) : (
                      filteredItems.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-5 py-3.5 font-semibold text-slate-900">{item.name}</td>
                          <td className="px-4 py-3.5 text-slate-600 font-mono text-xs">{item.genericName}</td>
                          <td className="px-4 py-3.5">
                            <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
                              {item.category}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
                                item.scheduleType === 'SCHEDULE_H1' || item.scheduleType === 'SCHEDULE_X'
                                  ? 'bg-rose-100 text-rose-800'
                                  : item.scheduleType === 'SCHEDULE_H'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {item.scheduleType || 'NORMAL'}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-center text-xs">{item.unit}</td>
                          <td className="px-4 py-3.5 text-right font-bold text-slate-900">
                            {item.totalStock ?? 0}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            {item.isLowStock ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                Low Stock
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                In Stock
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              onClick={() => {
                                setBatchItemId(item.id);
                                setShowBatchModal(true);
                              }}
                              className="px-3 py-1.5 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
                            >
                              + Inward Batch
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: FEFO Batch Matrix */}
        {!isLoading && activeTab === 'batches' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-3.5 rounded-xl border border-slate-200">
              <div className="text-sm font-semibold text-slate-700">
                Sorted by FEFO (Earliest Expiring First)
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setBatchStatusFilter('all')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                    batchStatusFilter === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All ({batches.length})
                </button>
                <button
                  onClick={() => setBatchStatusFilter('active')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                    batchStatusFilter === 'active'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  Active
                </button>
                <button
                  onClick={() => setBatchStatusFilter('expiring_soon')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                    batchStatusFilter === 'expiring_soon'
                      ? 'bg-amber-600 text-white'
                      : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                  }`}
                >
                  Expiring Soon ({stats.expiringSoonCount})
                </button>
                <button
                  onClick={() => setBatchStatusFilter('expired')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                    batchStatusFilter === 'expired'
                      ? 'bg-rose-600 text-white'
                      : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                  }`}
                >
                  Expired ({stats.expiredCount})
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-semibold">
                    <tr>
                      <th className="px-5 py-3.5">Batch Number</th>
                      <th className="px-4 py-3.5">Medicine</th>
                      <th className="px-4 py-3.5">Expiry Date</th>
                      <th className="px-4 py-3.5 text-right">Purchase Rate</th>
                      <th className="px-4 py-3.5 text-right">MRP</th>
                      <th className="px-4 py-3.5 text-right">Sale Price</th>
                      <th className="px-4 py-3.5 text-right">Stock</th>
                      <th className="px-5 py-3.5 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredBatches.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-5 py-12 text-center text-slate-400">
                          No batches found for this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredBatches.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-5 py-3.5 font-mono font-bold text-slate-900">{b.batchNumber}</td>
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-slate-800">{b.item?.name}</div>
                            <div className="text-xs text-slate-400 font-mono">{b.item?.genericName}</div>
                          </td>
                          <td className="px-4 py-3.5 font-medium text-slate-700">
                            {new Date(b.expiryDate).toLocaleDateString('en-US', {
                              month: 'short',
                              year: 'numeric',
                              day: '2-digit',
                            })}
                          </td>
                          <td className="px-4 py-3.5 text-right">₹{b.purchaseRate?.toFixed(2)}</td>
                          <td className="px-4 py-3.5 text-right text-slate-400">₹{b.mrp?.toFixed(2)}</td>
                          <td className="px-4 py-3.5 text-right font-semibold text-slate-900">
                            ₹{b.salePrice?.toFixed(2)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-bold text-slate-900">{b.currentStock}</td>
                          <td className="px-5 py-3.5 text-center">
                            {b.isExpired ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
                                Expired (Locked)
                              </span>
                            ) : b.isExpiringSoon ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                                Expiring Soon
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                                Active Valid
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Doctor Prescription Queue */}
        {!isLoading && activeTab === 'queue' && (
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <h2 className="text-base font-bold text-slate-900">Doctor E-Prescriptions Awaiting Dispensation</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Streamed directly from doctor consultation cabins. 1-click matches available FEFO batches.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {rxQueue.length === 0 ? (
                <div className="col-span-full bg-white p-12 text-center text-slate-400 rounded-xl border border-slate-200">
                  <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-2 opacity-50" />
                  All doctor prescriptions have been dispensed! No pending queue.
                </div>
              ) : (
                rxQueue.map((entry) => (
                  <div key={entry.consultationId} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                        <span className="text-xs font-mono font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md">
                          {entry.patient?.patientCode || 'Walk-in'}
                        </span>
                        <span className="text-xs text-slate-400">
                          {new Date(entry.consultedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <div className="mt-3">
                        <h3 className="font-bold text-slate-900">
                          {entry.patient?.firstName} {entry.patient?.lastName}
                        </h3>
                        <p className="text-xs text-slate-500">
                          Dr. {entry.doctor?.firstName} {entry.doctor?.lastName}
                        </p>
                      </div>

                      <div className="mt-3.5 space-y-1.5 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                        <span className="text-xs font-semibold text-slate-600 block mb-1">Prescribed Regimen:</span>
                        {Array.isArray(entry.prescription) &&
                          entry.prescription.map((med: any, idx: number) => (
                            <div key={idx} className="text-xs text-slate-800 flex items-center justify-between">
                              <span className="font-medium">• {med.medicineName || med.name}</span>
                              <span className="text-slate-500 font-mono text-[11px]">{med.dosage || med.frequency || '1 tab'}</span>
                            </div>
                          ))}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100">
                      <button
                        onClick={() => handleLoadPrescriptionToDispense(entry)}
                        className="w-full py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors flex items-center justify-center gap-1.5"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        Fill & Dispense (FEFO)
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 4: Suppliers */}
        {!isLoading && activeTab === 'suppliers' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-white p-3.5 rounded-xl border border-slate-200">
              <span className="text-sm font-semibold text-slate-700">Verified Drug Vendors & Wholesalers</span>
              <button
                onClick={() => setShowSupplierModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg shadow-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Vendor
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {suppliers.length === 0 ? (
                <div className="col-span-full bg-white p-12 text-center text-slate-400 rounded-xl border border-slate-200">
                  No suppliers registered yet.
                </div>
              ) : (
                suppliers.map((s) => (
                  <div key={s.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-slate-900">{s.name}</h3>
                      <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700">
                        Active
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                      <div><strong className="text-slate-700">Phone:</strong> {s.phone}</div>
                      {s.contactName && <div><strong className="text-slate-700">Contact:</strong> {s.contactName}</div>}
                      {s.dlNumber && <div><strong className="text-slate-700">Drug License:</strong> {s.dlNumber}</div>}
                      {s.gstin && <div><strong className="text-slate-700">GSTIN:</strong> {s.gstin}</div>}
                      <div><strong className="text-slate-700">Credit Days:</strong> {s.creditDays} days</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 5: Dispense Records */}
        {!isLoading && activeTab === 'history' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-semibold">
                  <tr>
                    <th className="px-5 py-3.5">Dispense No</th>
                    <th className="px-4 py-3.5">Patient</th>
                    <th className="px-4 py-3.5">Items Dispensed</th>
                    <th className="px-4 py-3.5 text-right">Net Amount</th>
                    <th className="px-4 py-3.5">Dispensed By</th>
                    <th className="px-5 py-3.5">Date & Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dispenses.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                        No dispensation records recorded yet.
                      </td>
                    </tr>
                  ) : (
                    dispenses.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3.5 font-mono font-bold text-teal-700">{d.dispenseNumber}</td>
                        <td className="px-4 py-3.5 font-medium text-slate-800">
                          {d.patient ? `${d.patient.firstName} ${d.patient.lastName}` : 'Walk-in Cash'}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {d.items?.map((it) => `${it.item?.name || 'Med'} (x${it.quantity})`).join(', ')}
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold text-slate-900">₹{d.netAmount?.toFixed(2)}</td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {d.dispensedByUser?.firstName} {d.dispensedByUser?.lastName}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500">
                          {new Date(d.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Modal: New Item */}
        {showItemModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-900">Add Medication Molecule</h3>
                <button onClick={() => setShowItemModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateItem} className="mt-4 space-y-3.5 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Brand / Trade Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Augmentin 625mg"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Generic Molecule *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Amoxicillin + Clavulanic Acid"
                    value={newItemGeneric}
                    onChange={(e) => setNewItemGeneric(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                    <select
                      value={newItemCategory}
                      onChange={(e) => setNewItemCategory(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="TABLET">Tablet</option>
                      <option value="CAPSULE">Capsule</option>
                      <option value="SYRUP">Syrup</option>
                      <option value="INJECTION">Injection</option>
                      <option value="OINTMENT">Ointment</option>
                      <option value="CONSUMABLE">Consumable</option>
                      <option value="IV_FLUID">IV Fluid</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Schedule</label>
                    <select
                      value={newItemSchedule}
                      onChange={(e) => setNewItemSchedule(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="NORMAL">Normal</option>
                      <option value="SCHEDULE_H">Schedule H</option>
                      <option value="SCHEDULE_H1">Schedule H1</option>
                      <option value="SCHEDULE_X">Schedule X</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Unit</label>
                    <select
                      value={newItemUnit}
                      onChange={(e) => setNewItemUnit(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="STRIP">Strip</option>
                      <option value="VIAL">Vial</option>
                      <option value="BOTTLE">Bottle</option>
                      <option value="PIECE">Piece</option>
                      <option value="TUBE">Tube</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Reorder Point</label>
                    <input
                      type="number"
                      min="0"
                      value={newItemReorderLevel}
                      onChange={(e) => setNewItemReorderLevel(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">GST Tax %</label>
                    <input
                      type="number"
                      min="0"
                      value={newItemTax}
                      onChange={(e) => setNewItemTax(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowItemModal(false)}
                    className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg disabled:opacity-50"
                  >
                    {isSubmitting ? 'Saving...' : 'Add to Formulary'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Inward Batch */}
        {showBatchModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-900">Inward Stock Batch (GRN)</h3>
                <button onClick={() => setShowBatchModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateBatch} className="mt-4 space-y-3.5 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Select Medicine *</label>
                  <select
                    required
                    value={batchItemId}
                    onChange={(e) => setBatchItemId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="">-- Choose Medicine --</option>
                    {items.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.name} ({it.genericName})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Batch Number *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. AUG-2026-09"
                      value={batchNumber}
                      onChange={(e) => setBatchNumber(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg uppercase font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry Date *</label>
                    <input
                      type="date"
                      required
                      value={batchExpiry}
                      onChange={(e) => setBatchExpiry(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Purchase Rate</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={batchPurchaseRate}
                      onChange={(e) => setBatchPurchaseRate(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">MRP</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={batchMrp}
                      onChange={(e) => setBatchMrp(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Sale Price</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={batchSalePrice}
                      onChange={(e) => setBatchSalePrice(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Inward Quantity</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={batchStock}
                      onChange={(e) => setBatchStock(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Supplier</label>
                    <select
                      value={batchSupplierId}
                      onChange={(e) => setBatchSupplierId(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="">-- Direct Stock / None --</option>
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBatchModal(false)}
                    className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg disabled:opacity-50"
                  >
                    {isSubmitting ? 'Inwarding...' : 'Inward to Stock'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: New Supplier */}
        {showSupplierModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-900">Register Pharmaceutical Vendor</h3>
                <button onClick={() => setShowSupplierModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateSupplier} className="mt-4 space-y-3.5 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Company / Supplier Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Pharma Distributors"
                    value={supName}
                    onChange={(e) => setSupName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Person</label>
                    <input
                      type="text"
                      value={supContact}
                      onChange={(e) => setSupContact(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Phone *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 9876543210"
                      value={supPhone}
                      onChange={(e) => setSupPhone(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Drug License (DL)</label>
                    <input
                      type="text"
                      placeholder="DL-XXXX"
                      value={supDl}
                      onChange={(e) => setSupDl(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">GSTIN</label>
                    <input
                      type="text"
                      placeholder="27AAAAA0000A1Z5"
                      value={supGstin}
                      onChange={(e) => setSupGstin(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Credit Days</label>
                    <input
                      type="number"
                      min="0"
                      value={supCreditDays}
                      onChange={(e) => setSupCreditDays(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSupplierModal(false)}
                    className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg disabled:opacity-50"
                  >
                    {isSubmitting ? 'Registering...' : 'Register Vendor'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Dispense Order */}
        {showDispenseModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-xl w-full p-6 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-teal-600" />
                  <h3 className="font-bold text-slate-900">Dispense Medications (FEFO Deduction)</h3>
                </div>
                <button onClick={() => setShowDispenseModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleExecuteDispense} className="mt-4 space-y-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Dispensing Items</label>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                    {dispenseLines.map((line, idx) => (
                      <div key={idx} className="p-3 bg-slate-50/50 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-bold text-slate-900">{line.name}</div>
                          <div className="text-slate-400 font-mono text-[11px]">Batch: {line.batchId.slice(0, 8)}...</div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div>
                            <span className="text-[11px] text-slate-500 mr-1.5">Qty:</span>
                            <input
                              type="number"
                              min="1"
                              value={line.quantity}
                              onChange={(e) => {
                                const newLines = [...dispenseLines];
                                newLines[idx].quantity = Number(e.target.value);
                                setDispenseLines(newLines);
                              }}
                              className="w-16 px-2 py-1 border border-slate-200 rounded-md font-bold bg-white text-center"
                            />
                          </div>
                          <div className="font-bold text-slate-900 min-w-16 text-right">
                            ₹{(line.unitPrice * line.quantity).toFixed(2)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Staff Dispensing Notes</label>
                  <input
                    type="text"
                    placeholder="e.g. Instructions given to patient"
                    value={dispenseNotes}
                    onChange={(e) => setDispenseNotes(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>

                <div className="p-3 bg-teal-50 rounded-xl border border-teal-100 flex items-center justify-between text-sm">
                  <span className="font-medium text-teal-900">Total Payable Amount:</span>
                  <span className="font-extrabold text-teal-900 text-lg">
                    ₹{dispenseLines.reduce((acc, l) => acc + l.unitPrice * l.quantity, 0).toFixed(2)}
                  </span>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDispenseModal(false)}
                    className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg disabled:opacity-50"
                  >
                    {isSubmitting ? 'Dispensing...' : 'Confirm & Dispense'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
