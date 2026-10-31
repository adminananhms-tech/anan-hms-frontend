'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/services/api-client';
import { InvoiceDetails, PatientDetails, Permission } from '@clinic-management/types';
import { LoadingState } from '@/components/common/States';
import { AppLayout } from '@/components/layout/AppLayout';
import { Search, Plus, X, Receipt, AlertCircle, FileText, CheckCircle, RefreshCw, Loader2 } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';

interface BillingItemInput {
  name: string;
  price: number;
  quantity: number;
  type: string;
}

export default function BillingCenterPage() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<InvoiceDetails[]>([]);
  const [patients, setPatients] = useState<PatientDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filters
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const debouncedSearch = useDebounce(searchQuery, 300);

  // Invoice creation modal state
  const [showModal, setShowModal] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [discount, setDiscount] = useState<number>(0);
  const [taxRate, setTaxRate] = useState<number>(0); // as percentage or absolute
  const [dueDate, setDueDate] = useState('');
  
  // Dynamic line items
  const [lineItems, setLineItems] = useState<BillingItemInput[]>([
    { name: 'Consultation Fee', price: 50, quantity: 1, type: 'CONSULTATION' }
  ]);
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState<number>(0);
  const [newItemQty, setNewItemQty] = useState<number>(1);
  const [newItemType, setNewItemType] = useState('CONSULTATION');

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchInvoices = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, string> = {};
      if (filterStatus !== 'all') {
        params.status = filterStatus;
      }
      if (debouncedSearch) {
        params.search = debouncedSearch;
      }
      const response = await api.getWithCache<InvoiceDetails[]>('invoices', { params });
      setInvoices(response.data || []);
    } catch (err) {
      console.error('Error fetching invoices:', err);
    } finally {
      setIsLoading(false);
    }
  }, [filterStatus, debouncedSearch]);

  const fetchPatients = useCallback(async () => {
    try {
      const response = await api.getWithCache<PatientDetails[]>('patients');
      setPatients(response.data || []);
    } catch (err) {
      console.error('Error fetching patients:', err);
    }
  }, []);

  useEffect(() => {
    fetchInvoices();
    fetchPatients();
  }, [fetchInvoices, fetchPatients]);

  const handleAddLineItem = () => {
    if (!newItemName || newItemPrice <= 0) return;
    setLineItems([
      ...lineItems,
      { name: newItemName, price: newItemPrice, quantity: newItemQty, type: newItemType }
    ]);
    setNewItemName('');
    setNewItemPrice(0);
    setNewItemQty(1);
  };

  const handleRemoveLineItem = (idx: number) => {
    setLineItems(lineItems.filter((_, i) => i !== idx));
  };

  // Calculate totals on the fly
  const subtotal = lineItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const calculatedTax = parseFloat((subtotal * (taxRate / 100)).toFixed(2));
  const total = Math.max(0, subtotal - discount + calculatedTax);

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId || lineItems.length === 0) {
      setErrorMsg('Please select a patient and add at least one line item.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const response = await api.post<InvoiceDetails>('invoices', {
        patientId: selectedPatientId,
        items: lineItems,
        subtotal,
        discount,
        tax: calculatedTax,
        total,
        dueDate: dueDate || undefined,
      });

      setSuccessMsg(`Invoice ${response.data.invoiceNumber} created successfully!`);
      setShowModal(false);
      // Reset form states
      setSelectedPatientId('');
      setDiscount(0);
      setTaxRate(0);
      setDueDate('');
      setLineItems([{ name: 'Consultation Fee', price: 50, quantity: 1, type: 'CONSULTATION' }]);
      fetchInvoices();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string | string[] } } };
      const msg = error.response?.data?.message || 'Failed to generate invoice.';
      setErrorMsg(Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PAID':
        return <span className="bg-success/15 text-success border border-success/30 px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">PAID</span>;
      case 'PENDING':
        return <span className="bg-warning/15 text-warning border border-warning/30 px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">PENDING</span>;
      case 'PARTIALLY_PAID':
        return <span className="bg-info/15 text-info border border-info/30 px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">PARTIAL</span>;
      case 'CANCELLED':
        return <span className="bg-text-secondary/10 text-text-secondary border border-border px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">CANCELLED</span>;
      default:
        return <span className="bg-surface border border-border px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">{status}</span>;
    }
  };

  return (
    <AppLayout permission={Permission.INVOICE_VIEW}>
      <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-6">
        {/* Header Block */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-surface border border-border rounded-2xl p-6 shadow-sm">
          <div className="space-y-1">
            <h1 className="text-xl md:text-2xl font-black text-text-primary tracking-tight flex items-center space-x-2">
              <Receipt className="w-6 h-6 text-primary" />
              <span>Billing & Invoices Hub</span>
            </h1>
            <p className="text-xs text-text-secondary">
              Track clinical services payments, issue receipts, and manage outstanding balances.
            </p>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="flex items-center space-x-2 bg-primary hover:bg-primary-hover text-background text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Generate New Invoice</span>
          </button>
        </div>

        {/* Status Alerts */}
        {successMsg && (
          <div className="p-4 bg-success/10 border border-success/20 rounded-xl text-xs text-success flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="p-4 bg-error/10 border border-error/20 rounded-xl text-xs text-error flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Filter Toolbar */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center bg-surface border border-border rounded-xl p-4 shadow-sm">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by invoice number or patient name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-background border border-border focus:border-primary !pl-11 pr-4 py-2 text-xs rounded-lg outline-none text-text-primary transition-all"
            />
          </div>

          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full bg-background border border-border focus:border-primary px-3 py-2 text-xs rounded-lg outline-none text-text-primary"
            >
              <option value="all">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="PAID">PAID</option>
              <option value="PARTIALLY_PAID">PARTIALLY PAID</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>

          <button
            onClick={fetchInvoices}
            className="flex items-center justify-center space-x-1.5 text-xs text-text-secondary hover:text-text-primary transition-colors py-2 px-4 border border-border rounded-lg bg-background font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        {/* Invoices List Card Grid */}
        {isLoading ? (
          <LoadingState message="Retrieving clinic ledger records..." />
        ) : invoices.length === 0 ? (
          <div className="glass-card p-12 text-center text-text-secondary text-xs">
            No ledger entries found matching your query criteria.
          </div>
        ) : (
          <div className="border border-border rounded-2xl overflow-hidden bg-surface shadow-sm">
            <div className="overflow-x-auto table-responsive-container">
              <table className="w-full min-w-[750px] text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border bg-surface-hover text-text-secondary font-bold">
                    <th className="p-4">Invoice No</th>
                    <th className="p-4">Patient Code / Name</th>
                    <th className="p-4">Created Date</th>
                    <th className="p-4">Due Date</th>
                    <th className="p-4">Total</th>
                    <th className="p-4">Paid</th>
                    <th className="p-4">Outstanding</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {invoices.map((inv) => {
                    const patName = inv.patient ? `${inv.patient.firstName} ${inv.patient.lastName}` : 'N/A';
                    return (
                      <tr key={inv.id} className="text-text-primary hover:bg-surface/30 transition-colors">
                        <td className="p-4 font-bold font-mono text-primary flex items-center space-x-1">
                          <FileText className="w-3.5 h-3.5 text-text-secondary" />
                          <span>{inv.invoiceNumber}</span>
                        </td>
                        <td className="p-4">
                          <span className="font-semibold">{patName}</span>
                          <span className="block text-xxs text-text-secondary font-mono">{inv.patient?.patientCode}</span>
                        </td>
                        <td className="p-4 text-text-secondary">
                          {new Date(inv.createdAt).toLocaleDateString()}
                        </td>
                        <td className="p-4 text-text-secondary">
                          {inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="p-4 font-bold">${inv.total.toFixed(2)}</td>
                        <td className="p-4 text-success font-semibold">${inv.paid.toFixed(2)}</td>
                        <td className="p-4 text-error font-semibold">${inv.outstanding.toFixed(2)}</td>
                        <td className="p-4">{getStatusBadge(inv.status)}</td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => router.push(`/billing/${inv.id}`)}
                            className="text-xs bg-primary/10 hover:bg-primary/20 text-primary px-3 py-1.5 rounded-lg transition-colors border border-primary/20 font-bold"
                          >
                            Checkout / View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Generate Invoice Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
              {/* Modal Header */}
              <div className="border-b border-border p-4 flex justify-between items-center bg-surface-hover">
                <h3 className="font-black text-sm text-text-primary uppercase tracking-wider flex items-center space-x-2">
                  <Receipt className="w-5 h-5 text-primary" />
                  <span>Generate Invoice</span>
                </h3>
                <button onClick={() => setShowModal(false)} className="p-1 hover:bg-surface rounded-full text-text-secondary hover:text-text-primary transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <form onSubmit={handleCreateInvoice} className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
                {/* Patient selection */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-semibold text-text-secondary uppercase">Select Patient</label>
                    <select
                      value={selectedPatientId}
                      onChange={(e) => setSelectedPatientId(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                      required
                    >
                      <option value="">Choose a Patient File...</option>
                      {patients.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.firstName} {p.lastName} ({p.patientCode})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-text-secondary uppercase">Due Date</label>
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                    />
                  </div>
                </div>

                {/* Line Items Builder */}
                <div className="space-y-3">
                  <span className="font-black text-text-secondary uppercase tracking-wider block">Add Billing Line Item</span>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-surface/30 p-3 border border-border rounded-xl">
                    <div className="md:col-span-2">
                      <input
                        type="text"
                        placeholder="Item Description (e.g. CBC Test)"
                        value={newItemName}
                        onChange={(e) => setNewItemName(e.target.value)}
                        className="w-full bg-background border border-border focus:border-primary px-3 py-1.5 rounded outline-none text-text-primary"
                      />
                    </div>
                    <div>
                      <input
                        type="number"
                        placeholder="Price"
                        value={newItemPrice || ''}
                        onChange={(e) => setNewItemPrice(Number(e.target.value) || 0)}
                        className="w-full bg-background border border-border focus:border-primary px-3 py-1.5 rounded outline-none text-text-primary"
                      />
                    </div>
                    <div>
                      <select
                        value={newItemType}
                        onChange={(e) => setNewItemType(e.target.value)}
                        className="w-full bg-background border border-border focus:border-primary px-3 py-1.5 rounded outline-none text-text-primary"
                      >
                        <option value="CONSULTATION">CONSULTATION</option>
                        <option value="LAB">LAB</option>
                        <option value="ROOM">ROOM</option>
                        <option value="PROCEDURE">PROCEDURE</option>
                        <option value="OTHER">OTHER SERVICES</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddLineItem}
                      className="md:col-span-4 bg-primary text-background font-bold hover:bg-primary-hover py-1.5 rounded transition-colors flex items-center justify-center space-x-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Item</span>
                    </button>
                  </div>
                </div>

                {/* Current Items Table */}
                <div className="border border-border rounded-xl overflow-hidden bg-background">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-border bg-surface/30 text-text-secondary font-bold">
                        <th className="p-3">Description</th>
                        <th className="p-3">Type</th>
                        <th className="p-3">Qty</th>
                        <th className="p-3">Unit Price</th>
                        <th className="p-3 text-right">Total</th>
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {lineItems.map((item, idx) => (
                        <tr key={idx} className="text-text-primary">
                          <td className="p-3 font-semibold">{item.name}</td>
                          <td className="p-3 text-xxs text-text-secondary">{item.type}</td>
                          <td className="p-3">{item.quantity}</td>
                          <td className="p-3">${item.price.toFixed(2)}</td>
                          <td className="p-3 text-right font-bold">${(item.price * item.quantity).toFixed(2)}</td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveLineItem(idx)}
                              className="text-error hover:text-error/80"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Discounts, Taxes & Subtotals */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border">
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="font-semibold text-text-secondary uppercase">Discount Amount ($)</label>
                      <input
                        type="number"
                        min="0"
                        value={discount || ''}
                        onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))}
                        className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-text-secondary uppercase">Tax Rate (%)</label>
                      <input
                        type="number"
                        min="0"
                        value={taxRate || ''}
                        onChange={(e) => setTaxRate(Math.max(0, Number(e.target.value) || 0))}
                        className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                      />
                    </div>
                  </div>

                  <div className="bg-surface/30 p-4 border border-border rounded-xl space-y-3 flex flex-col justify-center">
                    <div className="flex justify-between items-center text-text-secondary">
                      <span>Subtotal</span>
                      <span className="font-semibold">${subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center text-text-secondary">
                      <span>Discount</span>
                      <span className="font-semibold text-success">-${discount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center text-text-secondary">
                      <span>Tax ({taxRate}%)</span>
                      <span className="font-semibold text-error">+${calculatedTax.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm font-black text-text-primary pt-2 border-t border-border">
                      <span>Invoice Total</span>
                      <span className="text-primary">${total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* Submit action */}
                <div className="flex justify-end pt-4 border-t border-border">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center space-x-2 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-background px-6 py-2.5 rounded-xl font-bold transition-all shadow-sm"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        <span>Generate Invoice</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
