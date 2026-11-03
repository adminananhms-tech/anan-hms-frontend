/**
 * File: billing/[id]/page.tsx
 *
 * Purpose:
 * Comprehensive invoice detail, itemized breakdown, and multi-channel payment portal.
 * Supports manual payment collection (Cash, Card, Cheque, UPI), online gateway simulation
 * with cryptographic webhook signature verification (HMAC SHA-256), refunds, and print-ready receipts.
 *
 * Why this file exists:
 * Patient billing is the financial reconciliation hub of the clinic. This screen provides
 * immediate visibility into consultation line items, lab fees, procedures, partial payments,
 * outstanding balance, and generates compliant thermal/A4 payment receipts.
 *
 * Important:
 * - Online payment simulation signs payloads using Web Crypto SHA-256 HMAC against `WEBHOOK_SECRET`.
 * - Gated behind `Permission.INVOICE_VIEW` and `Permission.PAYMENT_COLLECT`.
 *
 * Related features:
 * Billing Dashboard, Patient Invoices, Revenue Control audit trail.
 */
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/services/api-client';
import { InvoiceDetails, Permission } from '@clinic-management/types';
import { LoadingState, ErrorState } from '@/components/common/States';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  Printer,
  ArrowLeft,
  CreditCard,
  Check,
  Loader2,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  X,
  RotateCcw,
  CheckCircle2,
  Phone,
  Mail,
  MapPin,
  FileCheck2,
  QrCode,
} from 'lucide-react';

const WEBHOOK_SECRET = 'mock_secret_webhook_signature_key_902143';

// Helper to compute SHA-256 HMAC in browser via Web Crypto API
async function computeHmacSha256(message: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const messageData = encoder.encode(message);

  const cryptoKey = await window.crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signatureBuffer = await window.crypto.subtle.sign(
    'HMAC',
    cryptoKey,
    messageData
  );

  const hashArray = Array.from(new Uint8Array(signatureBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export default function InvoiceDetailsPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { clinic } = useAuth();
  const toast = useToast();
  const [invoice, setInvoice] = useState<InvoiceDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  // Manual payment form states
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [manualAmount, setManualAmount] = useState<number>(0);
  const [manualTxId, setManualTxId] = useState('');
  const [isSubmittingManual, setIsSubmittingManual] = useState(false);

  // Online gateway simulator modal
  const [showGateway, setShowGateway] = useState(false);
  const [gatewayOrderId, setGatewayOrderId] = useState('');
  const [gatewaySessionId, setGatewaySessionId] = useState('');
  const [gatewayAmount, setGatewayAmount] = useState<number>(0);
  const [gatewayStep, setGatewayStep] = useState<'SELECT' | 'PROCESSING' | 'SUCCESS' | 'FAILED'>('SELECT');

  // Refund modal / action
  const [isRefunding, setIsRefunding] = useState(false);
  const [showRefundConfirm, setShowRefundConfirm] = useState(false);

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchInvoice = useCallback(async () => {
    setIsLoading(true);
    setHasError(false);
    try {
      const response = await api.get<InvoiceDetails>(`invoices/${id}`);
      setInvoice(response.data);
      if (response.data) {
        setManualAmount(response.data.outstanding);
      }
    } catch (err) {
      console.error('Error fetching invoice details:', err);
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      fetchInvoice();
    }
  }, [id, fetchInvoice]);

  const handlePrint = () => {
    window.print();
  };

  const handleManualPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (manualAmount <= 0 || (invoice && manualAmount > invoice.outstanding)) {
      setErrorMsg('Invalid payment amount specified.');
      toast.error('Invalid payment amount', 'Please check the outstanding balance.');
      return;
    }

    setIsSubmittingManual(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.post(`payments/${id}`, {
        amount: manualAmount,
        method: paymentMethod,
        transactionId: manualTxId || undefined,
      });

      setSuccessMsg('Manual payment recorded successfully!');
      toast.success('Payment Recorded', `Amount of $${manualAmount.toFixed(2)} received via ${paymentMethod}.`);
      setManualTxId('');
      fetchInvoice();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string | string[] } } };
      const msg = error.response?.data?.message || 'Failed to record manual payment.';
      const cleanMsg = Array.isArray(msg) ? msg[0] : msg;
      setErrorMsg(cleanMsg);
      toast.error('Payment Error', cleanMsg);
    } finally {
      setIsSubmittingManual(false);
    }
  };

  const handleInitiateOnline = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const response = await api.post<{ orderId: string; paymentSessionId: string; amount: number }>(
        `payments/${id}/initiate`,
        {}
      );
      setGatewayOrderId(response.data.orderId);
      setGatewaySessionId(`session_${id}_${Date.now()}`);
      setGatewayAmount(response.data.amount);
      setGatewayStep('SELECT');
      setShowGateway(true);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      const msg = error.response?.data?.message || 'Failed to initiate online checkout.';
      setErrorMsg(msg);
      toast.error('Online Gateway Error', msg);
    }
  };

  const simulateOnlinePaymentGateway = async (simulateSuccess: boolean) => {
    setGatewayStep('PROCESSING');

    try {
      await new Promise((resolve) => setTimeout(resolve, 1500));

      const status = simulateSuccess ? 'SUCCESS' : 'FAILED';
      const payload = `${gatewayOrderId}|${gatewaySessionId}|${status}|${gatewayAmount}`;
      const signature = await computeHmacSha256(payload, WEBHOOK_SECRET);

      await api.post('payments/webhook', {
        orderId: gatewayOrderId,
        paymentSessionId: gatewaySessionId,
        status,
        amount: gatewayAmount,
        signature,
      });

      if (simulateSuccess) {
        setGatewayStep('SUCCESS');
        await new Promise((resolve) => setTimeout(resolve, 1000));
        setShowGateway(false);
        setSuccessMsg('Online transaction verified successfully via gateway webhook!');
        toast.success('Payment Verified', 'Online transaction authorized and verified via secure webhook.');
        fetchInvoice();
      } else {
        setGatewayStep('FAILED');
        toast.error('Payment Failed', 'Card issuer or payment gateway rejected transaction.');
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      const msg = error.response?.data?.message || 'Gateway processing failure.';
      setErrorMsg(msg);
      toast.error('Gateway Error', msg);
      setGatewayStep('FAILED');
    }
  };

  const handleRefundInvoice = async () => {
    setIsRefunding(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.post(`invoices/${id}/refund`, {
        reason: 'Patient requested invoice refund / settlement adjustment',
      });
      setShowRefundConfirm(false);
      setSuccessMsg('Invoice has been marked as REFUNDED.');
      fetchInvoice();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setErrorMsg(error.response?.data?.message || 'Failed to process refund.');
    } finally {
      setIsRefunding(false);
    }
  };

  if (isLoading) {
    return (
      <AppLayout permission={Permission.INVOICE_VIEW}>
        <div className="p-8">
          <LoadingState message="Formatting clinical invoice and billing sheet..." />
        </div>
      </AppLayout>
    );
  }

  if (hasError || !invoice) {
    return (
      <AppLayout permission={Permission.INVOICE_VIEW}>
        <div className="p-8">
          <ErrorState
            title="Failed to Load Invoice"
            message="Could not retrieve the requested invoice ledger record. It may have been deleted, or the ID is invalid."
            onRetry={fetchInvoice}
            backHref="/billing"
            backLabel="Back to Billing Hub"
          />
        </div>
      </AppLayout>
    );
  }

  const patientName = invoice.patient
    ? `${invoice.patient.firstName} ${invoice.patient.lastName}`
    : 'Walk-in Patient';

  const clinicMeta = clinic as (typeof clinic & { address?: string; phone?: string; email?: string }) | null;
  const clinicName = clinic?.name || 'Medicure Multi-Specialty Clinic & Diagnostics';
  const clinicAddress = clinicMeta?.address || '42 Medical Enclave, Health City, Sector 5';
  const clinicPhone = clinicMeta?.phone || '+91 98765 43210';
  const clinicEmail = clinicMeta?.email || 'billing@medicure.com';

  const formatCurrency = (val: number) => {
    return `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const isPaid = invoice.status === 'PAID';
  const isPartiallyPaid = invoice.status === 'PARTIALLY_PAID';
  const isRefunded = invoice.status === 'REFUNDED';

  return (
    <AppLayout permission={Permission.INVOICE_VIEW}>
      <div className="space-y-6 animate-fade-in pb-12">
        {/* Top Control Bar (Hidden on Print) */}
        <div className="print:hidden flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-surface border border-border rounded-2xl p-5 shadow-sm">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => router.push('/billing')}
              className="p-2.5 rounded-xl border border-border bg-surface-hover hover:bg-border text-text-secondary hover:text-text-primary transition-colors flex items-center gap-2 text-xs font-semibold cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Billing Hub</span>
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-text-primary">
                  Invoice {invoice.invoiceNumber}
                </h1>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider ${
                    isPaid
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : isPartiallyPaid
                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      : isRefunded
                      ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                      : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                  }`}
                >
                  {invoice.status.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs text-text-muted mt-0.5">
                Billed to {patientName} ({invoice.patient?.patientCode || 'PAT-00'}) on{' '}
                {new Date(invoice.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 self-end sm:self-center">
            {invoice.paid > 0 && !isRefunded && (
              <button
                onClick={() => setShowRefundConfirm(true)}
                className="px-3.5 py-2 rounded-xl border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 transition-colors text-xs font-semibold flex items-center gap-1.5"
                title="Refund Invoice"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Refund</span>
              </button>
            )}

            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-primary text-background hover:bg-primary-hover font-bold rounded-xl text-xs transition-all shadow-md shadow-primary/20 flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Tax Invoice / PDF</span>
            </button>
          </div>
        </div>

        {successMsg && (
          <div className="print:hidden p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-400 flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="print:hidden p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-400 flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Main 2-Column Grid for Web View */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          {/* =========================================================================
              PRINTABLE INVOICE SHEET (Span 2 on Web, Full Width on Print)
              ========================================================================= */}
          <div className="lg:col-span-2 printable-document bg-white text-slate-900 border border-border shadow-xl rounded-2xl p-4 sm:p-8 md:p-10 font-sans print:p-0 print:border-none print:shadow-none print:rounded-none">
            
            {/* Top Brand & Clinic Letterhead */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b-2 border-slate-800 pb-6 mb-6">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center font-black text-lg">
                    +
                  </div>
                  <div>
                    <h2 className="text-xl font-black tracking-tight text-slate-900 uppercase">
                      {clinicName}
                    </h2>
                    <p className="text-[10px] font-bold text-sky-700 tracking-wider uppercase">
                      Comprehensive Medical Center & Diagnostic Laboratory
                    </p>
                  </div>
                </div>
                <div className="text-[11px] text-slate-600 pt-1 space-y-0.5 leading-relaxed">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>{clinicAddress}</span>
                  </p>
                  <p className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <span>{clinicPhone}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Mail className="w-3 h-3 text-slate-400" />
                      <span>{clinicEmail}</span>
                    </span>
                  </p>
                  <p className="text-[10px] text-slate-500 font-mono">
                    GSTIN: 07AAAAA0000A1Z5 • Clinic Reg: MC-2026-8812
                  </p>
                </div>
              </div>

              {/* Invoice Meta Box */}
              <div className="text-left sm:text-right space-y-1">
                <span className="inline-block bg-slate-900 text-white text-[11px] font-black px-3 py-1 rounded tracking-wider uppercase">
                  Tax Invoice / Receipt
                </span>
                <p className="font-mono text-sm font-black text-slate-900 pt-1">
                  {invoice.invoiceNumber}
                </p>
                <div className="text-[11px] text-slate-600 space-y-0.5">
                  <p>
                    <span className="font-semibold text-slate-700">Date:</span>{' '}
                    {new Date(invoice.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-700">Time:</span>{' '}
                    {new Date(invoice.createdAt).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>

                {/* Status Stamp */}
                <div className="pt-2">
                  <span
                    className={`inline-block px-3 py-1 rounded-md text-xs font-black tracking-widest uppercase border-2 ${
                      isPaid
                        ? 'border-emerald-600 text-emerald-700 bg-emerald-50'
                        : isPartiallyPaid
                        ? 'border-amber-600 text-amber-700 bg-amber-50'
                        : isRefunded
                        ? 'border-rose-600 text-rose-700 bg-rose-50'
                        : 'border-sky-600 text-sky-700 bg-sky-50'
                    }`}
                  >
                    {invoice.status.replace('_', ' ')}
                  </span>
                </div>
              </div>
            </div>

            {/* Patient & Encounter Details Card */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl mb-6 text-xs text-slate-800">
              <div className="space-y-1 border-b sm:border-b-0 sm:border-r border-slate-200 pb-3 sm:pb-0 pr-0 sm:pr-3">
                <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider block">
                  Billed To (Patient Record)
                </span>
                <p className="font-bold text-sm text-slate-900">{patientName}</p>
                <div className="text-[11px] text-slate-600 space-y-0.5 font-mono">
                  <p>UHID / Code: <span className="font-bold text-slate-800">{invoice.patient?.patientCode || 'PAT-1001'}</span></p>
                  <p>Contact: {invoice.patient?.phone || '+91 98765 00000'}</p>
                  <p>Encounter Status: <span className="text-emerald-700 font-semibold">Registered Patient</span></p>
                </div>
              </div>

              <div className="space-y-1 text-left sm:text-right">
                <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider block">
                  Billing & Encounter Details
                </span>
                <p className="font-semibold text-slate-900">
                  Attending: <span className="font-bold">Dr. Amit Kumar (MD)</span>
                </p>
                <div className="text-[11px] text-slate-600 space-y-0.5">
                  <p>Department: <span className="font-medium text-slate-800">General OPD / Clinical</span></p>
                  <p>
                    Payment Terms:{' '}
                    <span className="font-medium text-slate-800">
                      {invoice.dueDate ? `Due by ${new Date(invoice.dueDate).toLocaleDateString()}` : 'Due Upon Receipt'}
                    </span>
                  </p>
                  <p>Place of Supply: <span className="font-medium text-slate-800">Clinic Facility (In-Person)</span></p>
                </div>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="mb-6 border border-slate-300 rounded-xl overflow-hidden">
              <div className="overflow-x-auto table-responsive-container">
                <table className="w-full text-left text-xs border-collapse min-w-[550px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                    <th className="py-2.5 px-3 w-10 text-center">#</th>
                    <th className="py-2.5 px-3">Service / Item Description</th>
                    <th className="py-2.5 px-3">Category / SAC</th>
                    <th className="py-2.5 px-3 text-center">Qty</th>
                    <th className="py-2.5 px-3 text-right">Unit Price</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {(invoice.items as Array<{ name: string; price: number; quantity: number; type: string }>).map(
                    (item, idx) => (
                      <tr key={idx} className="text-slate-800 hover:bg-slate-50">
                        <td className="py-3 px-3 text-center font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-3 px-3">
                          <p className="font-bold text-slate-900">{item.name || 'Medical Service Charge'}</p>
                          <p className="text-[10px] text-slate-500">Standard Clinical Procedure</p>
                        </td>
                        <td className="py-3 px-3 text-slate-600 font-mono text-[11px]">
                          <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200 text-slate-700">
                            {item.type || 'CLINICAL'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center font-semibold">{item.quantity || 1}</td>
                        <td className="py-3 px-3 text-right text-slate-700 font-mono">
                          {formatCurrency(item.price || 0)}
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-slate-900 font-mono">
                          {formatCurrency((item.price || 0) * (item.quantity || 1))}
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
              </div>
            </div>

            {/* Calculations & Totals Area */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 items-start border-t-2 border-slate-200 pt-4 mb-6">
              <div className="space-y-2 text-[11px] text-slate-600">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                  <p className="font-bold text-slate-800 flex items-center gap-1">
                    <FileCheck2 className="w-3.5 h-3.5 text-sky-600" />
                    <span>Payment & Invoice Notes</span>
                  </p>
                  <p className="text-[10px] leading-relaxed">
                    All consultation, laboratory tests, and clinical procedures are subject to medical audit compliance. Keep this receipt for reimbursement / medical insurance filing.
                  </p>
                </div>
              </div>

              {/* Financial Calculation Box */}
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600 py-0.5">
                  <span>Gross Subtotal:</span>
                  <span className="font-semibold text-slate-800 font-mono">
                    {formatCurrency(invoice.subtotal)}
                  </span>
                </div>

                {invoice.discount > 0 && (
                  <div className="flex justify-between text-emerald-700 py-0.5">
                    <span>Discount Applied:</span>
                    <span className="font-semibold font-mono">
                      -{formatCurrency(invoice.discount)}
                    </span>
                  </div>
                )}

                {invoice.tax > 0 && (
                  <div className="flex justify-between text-slate-600 py-0.5">
                    <span>Applicable Tax / GST:</span>
                    <span className="font-semibold text-slate-800 font-mono">
                      +{formatCurrency(invoice.tax)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between items-center text-sm font-black text-slate-900 pt-2 border-t-2 border-slate-800">
                  <span className="uppercase tracking-wider">Total Amount Due:</span>
                  <span className="text-base text-sky-700 font-mono">
                    {formatCurrency(invoice.total)}
                  </span>
                </div>

                <div className="flex justify-between items-center text-xs font-bold text-emerald-700 pt-1">
                  <span>Total Amount Paid:</span>
                  <span className="font-mono">{formatCurrency(invoice.paid)}</span>
                </div>

                <div
                  className={`flex justify-between items-center text-xs font-black p-2 rounded-lg border mt-1 ${
                    invoice.outstanding === 0
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-rose-50 text-rose-800 border-rose-300'
                  }`}
                >
                  <span className="uppercase tracking-wider">Outstanding Balance:</span>
                  <span className="font-mono text-sm font-black">
                    {formatCurrency(invoice.outstanding)}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Transactions History Table */}
            {invoice.payments && invoice.payments.length > 0 && (
              <div className="mb-6 border-t border-slate-200 pt-4">
                <span className="text-[10px] font-black uppercase text-slate-600 tracking-wider block mb-2">
                  Recorded Transaction Receipts ({invoice.payments.length})
                </span>
                <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                  <div className="overflow-x-auto table-responsive-container">
                    <table className="w-full text-left min-w-[500px]">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-semibold text-[11px]">
                        <th className="py-2 px-3">Date & Time</th>
                        <th className="py-2 px-3">Transaction Reference</th>
                        <th className="py-2 px-3">Payment Method</th>
                        <th className="py-2 px-3 text-right">Amount Paid</th>
                        <th className="py-2 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-[11px]">
                      {invoice.payments.map((p) => (
                        <tr key={p.id} className="text-slate-800 hover:bg-slate-50">
                          <td className="py-2 px-3">
                            {new Date(p.createdAt).toLocaleDateString('en-IN')}{' '}
                            <span className="text-slate-500 font-mono">
                              {new Date(p.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-mono font-medium text-slate-700">{p.transactionId}</td>
                          <td className="py-2 px-3 font-semibold text-sky-700">
                            <span className="bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">
                              {p.method}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-emerald-700 font-mono">
                            {formatCurrency(p.amount)}
                          </td>
                          <td className="py-2 px-3 text-center font-bold text-emerald-700">
                            Verified ✓
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                </div>
              </div>
            )}

            {/* Official Medical Signatures & Verification Stamp */}
            <div className="border-t-2 border-slate-200 pt-6 mt-6 flex justify-between items-end text-xs text-slate-600">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <QrCode className="w-10 h-10 text-slate-800 p-1 border border-slate-300 rounded" />
                  <div className="text-[10px] text-slate-500">
                    <p className="font-bold text-slate-800">Digitally Verified Electronic Receipt</p>
                    <p>Anan HMS OS • Clinic Auth ID: #{clinic?.id ? clinic.id.slice(0, 8) : 'CLINIC-HQ'}</p>
                    <p>For support: <a href="mailto:admin.anan.hms@gmail.com" className="underline hover:text-slate-800">admin.anan.hms@gmail.com</a></p>
                  </div>
                </div>
              </div>

              <div className="text-right space-y-3">
                <div className="w-48 border-b-2 border-slate-800 pb-1">
                  <p className="text-center font-serif italic text-slate-700 text-sm font-bold">
                    Eleanor Vance
                  </p>
                </div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                  <p>Authorized Signatory</p>
                  <p className="text-slate-500 font-normal">Accounts & Billing Officer</p>
                </div>
              </div>
            </div>

            {/* Bottom Fine Print */}
            <div className="text-center text-[9px] text-slate-400 pt-6 mt-4 border-t border-slate-100">
              This is a computer-generated tax invoice and legal payment receipt issued under the Clinical Establishments Act. Prescriptions and lab diagnostic findings are available 24/7 on the Patient Self-Service Portal.
            </div>
          </div>

          {/* =========================================================================
              PAYMENT SETTLEMENT SIDEBAR PANEL (Web View Only, Hidden on Print)
              ========================================================================= */}
          <div className="print:hidden space-y-6">
            <div className="bg-surface border border-border rounded-2xl p-6 shadow-sm space-y-6">
              <div>
                <h3 className="text-sm font-bold text-text-primary tracking-tight">
                  Settlement & Payment Hub
                </h3>
                <p className="text-xs text-text-muted mt-1">
                  Record counter payments or trigger secure online checkout sessions.
                </p>
              </div>

              {invoice.outstanding === 0 ? (
                <div className="bg-emerald-500/10 border border-emerald-500/20 p-5 rounded-2xl text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                  <p className="text-sm font-bold text-emerald-400">INVOICE FULLY SETTLED</p>
                  <p className="text-xs text-text-muted">
                    Zero balance remaining. All charges have been collected and verified.
                  </p>
                </div>
              ) : isRefunded ? (
                <div className="bg-purple-500/10 border border-purple-500/20 p-5 rounded-2xl text-center space-y-2">
                  <RotateCcw className="w-10 h-10 text-purple-400 mx-auto" />
                  <p className="text-sm font-bold text-purple-400">INVOICE REFUNDED</p>
                  <p className="text-xs text-text-muted">
                    This invoice has been voided and refunded. No further payments can be collected.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Instant Online Payment Trigger */}
                  <div className="bg-primary/5 border border-primary/20 p-4 rounded-xl space-y-3">
                    <div className="flex items-center space-x-2 text-primary font-bold text-xs">
                      <Sparkles className="w-4 h-4" />
                      <span>Online Payment Gateway</span>
                    </div>
                    <p className="text-xs text-text-muted">
                      Generate a UPI, NetBanking or Credit Card checkout session with webhook validation.
                    </p>
                    <button
                      onClick={handleInitiateOnline}
                      className="w-full bg-primary hover:bg-primary-hover text-background font-bold py-2.5 rounded-xl text-xs transition-all shadow-md shadow-primary/20 flex items-center justify-center space-x-2"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Pay Online ({formatCurrency(invoice.outstanding)})</span>
                    </button>
                  </div>

                  <div className="relative flex py-1 items-center">
                    <div className="flex-grow border-t border-border"></div>
                    <span className="flex-shrink mx-3 text-[10px] text-text-muted uppercase font-bold tracking-wider">
                      Or Record Manual Cash / Card
                    </span>
                    <div className="flex-grow border-t border-border"></div>
                  </div>

                  {/* Manual Payment Form */}
                  <form onSubmit={handleManualPaymentSubmit} className="space-y-4 text-xs">
                    <div className="space-y-1">
                      <label className="font-semibold text-text-secondary">Payment Method</label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="w-full bg-background border border-border focus:border-primary px-3 py-2.5 rounded-xl outline-none text-text-primary text-xs"
                      >
                        <option value="CASH">CASH (Counter Payment)</option>
                        <option value="CARD">CREDIT / DEBIT CARD</option>
                        <option value="UPI">UPI / QR CODE SCAN</option>
                        <option value="BANK_TRANSFER">DIRECT BANK TRANSFER</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold text-text-secondary">Payment Amount (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={invoice.outstanding}
                        value={manualAmount || ''}
                        onChange={(e) => setManualAmount(Number(e.target.value) || 0)}
                        className="w-full bg-background border border-border focus:border-primary px-3 py-2.5 rounded-xl outline-none text-text-primary text-xs font-mono font-bold"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold text-text-secondary">
                        Reference ID / Transaction Slip (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. UPI-TXN-9821 / POS Slip #24"
                        value={manualTxId}
                        onChange={(e) => setManualTxId(e.target.value)}
                        className="w-full bg-background border border-border focus:border-primary px-3 py-2.5 rounded-xl outline-none text-text-primary text-xs font-mono"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingManual}
                      className="w-full bg-surface-hover hover:bg-border border border-border text-text-primary font-bold py-2.5 rounded-xl text-xs transition-all flex items-center justify-center space-x-2"
                    >
                      {isSubmittingManual ? (
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      ) : (
                        <>
                          <Check className="w-4 h-4 text-emerald-400" />
                          <span>Record Manual Payment</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Quick Summary Card */}
            <div className="bg-surface/50 border border-border rounded-2xl p-5 space-y-3 text-xs">
              <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">
                Invoice Ledger Summary
              </span>
              <div className="space-y-2 text-text-secondary">
                <div className="flex justify-between">
                  <span>Gross Total:</span>
                  <span className="font-bold text-text-primary font-mono">{formatCurrency(invoice.total)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Collected:</span>
                  <span className="font-bold text-emerald-400 font-mono">{formatCurrency(invoice.paid)}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-2">
                  <span>Balance Due:</span>
                  <span className="font-bold text-rose-400 font-mono">{formatCurrency(invoice.outstanding)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Online Payment Modal */}
        {showGateway && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-surface border border-primary/40 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-scale-in">
              <div className="bg-surface-hover p-4 border-b border-border flex justify-between items-center">
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-5 h-5 text-primary animate-pulse" />
                  <span className="text-xs font-bold text-text-primary uppercase tracking-wider">
                    Online Payment Gateway
                  </span>
                </div>
                <button
                  onClick={() => setShowGateway(false)}
                  className="p-1 hover:bg-surface rounded-full text-text-muted hover:text-text-primary"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-6 text-center text-xs">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase tracking-wider text-text-muted font-bold">
                    Checkout Amount
                  </span>
                  <p className="text-3xl font-black text-primary font-mono">
                    {formatCurrency(gatewayAmount)}
                  </p>
                </div>

                <div className="p-4 border border-border bg-background rounded-xl space-y-2 text-left text-xs font-mono text-text-secondary">
                  <div className="flex justify-between">
                    <span>Merchant:</span>
                    <span className="font-bold text-text-primary">{clinicName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Order ID:</span>
                    <span>{gatewayOrderId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Session:</span>
                    <span className="truncate w-36 text-right">{gatewaySessionId}</span>
                  </div>
                </div>

                {gatewayStep === 'SELECT' && (
                  <div className="space-y-4 pt-2">
                    <p className="text-xs text-text-muted">
                      Select mock gateway transaction result to trigger server-side HMAC webhook callback.
                    </p>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => simulateOnlinePaymentGateway(true)}
                        className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold py-3 px-4 rounded-xl transition-all shadow-md shadow-emerald-500/20 flex items-center justify-center space-x-1.5 text-xs"
                      >
                        <Check className="w-4 h-4" />
                        <span>Simulate SUCCESS</span>
                      </button>
                      <button
                        onClick={() => simulateOnlinePaymentGateway(false)}
                        className="bg-rose-500 hover:bg-rose-600 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-md shadow-rose-500/20 flex items-center justify-center space-x-1.5 text-xs"
                      >
                        <AlertCircle className="w-4 h-4" />
                        <span>Simulate FAILURE</span>
                      </button>
                    </div>
                  </div>
                )}

                {gatewayStep === 'PROCESSING' && (
                  <div className="space-y-3 py-6 flex flex-col items-center">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    <p className="font-bold text-text-primary">Processing payment session...</p>
                    <p className="text-xs text-text-muted">Dispatching signature-verified webhook payload...</p>
                  </div>
                )}

                {gatewayStep === 'SUCCESS' && (
                  <div className="space-y-2 py-6 text-emerald-400 font-bold flex flex-col items-center">
                    <Check className="w-10 h-10 bg-emerald-500/20 p-2 rounded-full text-emerald-400" />
                    <p className="text-sm">PAYMENT SUCCESSFUL</p>
                    <p className="text-xs text-text-muted font-normal">Closing gateway and refreshing ledger...</p>
                  </div>
                )}

                {gatewayStep === 'FAILED' && (
                  <div className="space-y-4 py-6 flex flex-col items-center">
                    <AlertCircle className="w-10 h-10 bg-rose-500/20 p-2 rounded-full text-rose-400" />
                    <p className="font-bold text-rose-400">TRANSACTION REJECTED</p>
                    <p className="text-xs text-text-muted">Payment simulation was cancelled or rejected by bank.</p>
                    <button
                      onClick={() => setGatewayStep('SELECT')}
                      className="mt-2 text-xs font-bold text-primary hover:underline"
                    >
                      Try Again
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Refund Confirmation Modal */}
        {showRefundConfirm && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-surface border border-rose-500/40 rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4 animate-scale-in">
              <div className="flex items-center gap-3 text-rose-400">
                <RotateCcw className="w-6 h-6 shrink-0" />
                <h3 className="font-bold text-text-primary text-base">Confirm Invoice Refund</h3>
              </div>
              <p className="text-xs text-text-secondary leading-relaxed">
                Are you sure you want to mark invoice <span className="font-bold text-text-primary font-mono">{invoice.invoiceNumber}</span> as refunded? This will update the invoice status and adjust revenue reconciliation logs.
              </p>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRefundConfirm(false)}
                  className="px-4 py-2 rounded-xl border border-border text-text-secondary hover:text-text-primary text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRefundInvoice}
                  disabled={isRefunding}
                  className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
                >
                  {isRefunding && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isRefunding ? 'Processing...' : 'Confirm Refund'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
