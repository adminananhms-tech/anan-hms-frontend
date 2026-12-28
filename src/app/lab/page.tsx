'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/services/api-client';
import { LabTestDetails, LabOrderDetails, PatientDetails } from '@clinic-management/types';
import { LoadingState } from '@/components/common/States';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { Search, Plus, X, FlaskConical, Beaker, Check, Loader2, AlertCircle, FileText, CheckCircle, RefreshCw, ClipboardList, Database, Download } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';

export default function LaboratoryHubPage() {
  const [activeTab, setActiveTab] = useState<'queue' | 'catalog'>('queue');
  const [catalog, setCatalog] = useState<LabTestDetails[]>([]);
  const [queue, setQueue] = useState<LabOrderDetails[]>([]);
  const [patients, setPatients] = useState<PatientDetails[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filters
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const debouncedSearch = useDebounce(searchQuery, 300);

  // Catalog item creation states
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [testName, setTestName] = useState('');
  const [testPrice, setTestPrice] = useState<number>(0);
  const [testSample, setTestSample] = useState('Blood');
  const [testRange, setTestRange] = useState('');
  const [testUnits, setTestUnits] = useState('');

  // Queue item creation states (Manual order placement)
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [selectedTestName, setSelectedTestName] = useState('');

  // Result entry states
  const [showResultsModal, setShowResultsModal] = useState(false);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [resultValue, setResultValue] = useState('');
  const [reportFileName, setReportFileName] = useState('');
  const [staffNotes, setStaffNotes] = useState('');

  // View details modal state
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<LabOrderDetails | null>(null);

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      // Fetch catalog
      const catalogRes = await api.get<LabTestDetails[]>('labs/tests');
      setCatalog(catalogRes.data || []);

      // Fetch queue
      const params: Record<string, string> = {};
      if (filterStatus !== 'all') {
        params.status = filterStatus;
      }
      if (debouncedSearch) {
        params.search = debouncedSearch;
      }
      const queueRes = await api.get<LabOrderDetails[]>('labs/orders', { params });
      setQueue(queueRes.data || []);

      // Fetch patients (for manual ordering)
      const patientsRes = await api.get<PatientDetails[]>('patients');
      setPatients(patientsRes.data || []);
    } catch (err) {
      console.error('Error fetching laboratory data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [filterStatus, debouncedSearch]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Catalog item submit
  const handleCreateCatalogItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testName || testPrice <= 0) {
      setErrorMsg('Please specify a valid test name and price.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.post('labs/tests', {
        name: testName,
        price: testPrice,
        sampleType: testSample,
        normalRange: testRange,
        units: testUnits,
      });

      setSuccessMsg(`Test "${testName}" added to the clinic catalog.`);
      setShowCatalogModal(false);
      // Reset form
      setTestName('');
      setTestPrice(0);
      setTestSample('Blood');
      setTestRange('');
      setTestUnits('');
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setErrorMsg(error.response?.data?.message || 'Failed to add test catalog item.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete catalog item
  const handleDeleteCatalogItem = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}" from the catalog?`)) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.delete(`labs/tests/${id}`);
      setSuccessMsg(`Test "${name}" removed from the catalog.`);
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setErrorMsg(error.response?.data?.message || 'Failed to delete catalog item.');
    }
  };

  // Place manual order
  const handlePlaceManualOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId || !selectedTestName) {
      setErrorMsg('Please select a patient and lab test.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const response = await api.post<LabOrderDetails>('labs/orders', {
        patientId: selectedPatientId,
        testName: selectedTestName,
      });

      setSuccessMsg(`Order placed successfully for test "${response.data.testName}".`);
      setShowOrderModal(false);
      setSelectedPatientId('');
      setSelectedTestName('');
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setErrorMsg(error.response?.data?.message || 'Failed to place lab order.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Order status transitions
  const handleTransitionStatus = async (orderId: string, status: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.patch(`labs/orders/${orderId}`, { status });
      setSuccessMsg(`Order status updated to: ${status.replace('_', ' ')}.`);
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setErrorMsg(error.response?.data?.message || 'Failed to update order status.');
    }
  };

  // Open results modal
  const handleOpenResultsForm = (orderId: string) => {
    setActiveOrderId(orderId);
    setResultValue('');
    setReportFileName('CBC_Report.pdf');
    setStaffNotes('');
    setShowResultsModal(true);
  };

  // Submit results & complete test
  const handleSubmitResults = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrderId || !resultValue) {
      setErrorMsg('Please enter results values.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const reportFileUrl = reportFileName
        ? `file:///uploads/reports/${activeOrderId}/${Date.now()}_${reportFileName}`
        : undefined;

      await api.patch(`labs/orders/${activeOrderId}`, {
        status: 'COMPLETED',
        resultValue,
        notes: staffNotes || undefined,
        reportFileUrl,
      });

      setSuccessMsg('Laboratory test completed and results published!');
      setShowResultsModal(false);
      setActiveOrderId(null);
      fetchData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setErrorMsg(error.response?.data?.message || 'Failed to submit results.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open view details
  const handleViewDetails = (order: LabOrderDetails) => {
    setSelectedOrder(order);
    setShowDetailsModal(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ORDERED':
        return <span className="bg-warning/15 text-warning border border-warning/30 px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">ORDERED</span>;
      case 'SAMPLE_COLLECTED':
        return <span className="bg-info/15 text-info border border-info/30 px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">SAMPLE COLLECTED</span>;
      case 'PROCESSING':
        return <span className="bg-primary/15 text-primary border border-primary/30 px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">PROCESSING</span>;
      case 'COMPLETED':
        return <span className="bg-success/15 text-success border border-success/30 px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">COMPLETED</span>;
      default:
        return <span className="bg-surface border border-border px-2 py-0.5 rounded text-xxs font-bold uppercase tracking-wider">{status}</span>;
    }
  };

  return (
    <ProtectedRoute>
      <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-surface border border-border rounded-2xl p-6 shadow-sm">
          <div className="space-y-1">
            <h1 className="text-xl md:text-2xl font-black text-text-primary tracking-tight flex items-center space-x-2">
              <FlaskConical className="w-6 h-6 text-primary" />
              <span>Clinical Laboratory Portal</span>
            </h1>
            <p className="text-xs text-text-secondary">
              Configure configured catalog tests, track pending collections, and upload clinical results.
            </p>
          </div>

          <div className="flex space-x-3">
            <button
              onClick={() => setShowOrderModal(true)}
              className="flex items-center space-x-1.5 border border-border hover:bg-surface-hover text-text-primary text-xs font-bold px-3 py-2 rounded-xl transition-colors bg-background"
            >
              <Plus className="w-4 h-4 text-primary" />
              <span>Order Manual Test</span>
            </button>
            <button
              onClick={() => setShowCatalogModal(true)}
              className="flex items-center space-x-2 bg-primary hover:bg-primary-hover text-background text-xs font-bold px-4 py-2 rounded-xl shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Configure Catalog Test</span>
            </button>
          </div>
        </div>

        {/* Tab switchers */}
        <div className="flex border-b border-border space-x-6 pb-0.5">
          <button
            onClick={() => setActiveTab('queue')}
            className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 flex items-center space-x-2 ${
              activeTab === 'queue' ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>Lab Orders Queue ({queue.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('catalog')}
            className={`pb-3 font-semibold text-sm transition-all duration-200 border-b-2 flex items-center space-x-2 ${
              activeTab === 'catalog' ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Test Catalog Configuration ({catalog.length})</span>
          </button>
        </div>

        {/* Success/Error Banners */}
        {successMsg && (
          <div className="p-4 bg-success/10 border border-success/20 rounded-xl text-xs text-success flex items-center space-x-2 animate-fade-in">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="p-4 bg-error/10 border border-error/20 rounded-xl text-xs text-error flex items-center space-x-2 animate-fade-in">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Filter bar (Queue tab only) */}
        {activeTab === 'queue' && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center bg-surface border border-border rounded-xl p-4 shadow-sm">
            <div className="relative md:col-span-2">
              <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by test name or patient details..."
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
                <option value="all">All Queue Statuses</option>
                <option value="ORDERED">ORDERED</option>
                <option value="SAMPLE_COLLECTED">SAMPLE COLLECTED</option>
                <option value="PROCESSING">PROCESSING</option>
                <option value="COMPLETED">COMPLETED</option>
              </select>
            </div>

            <button
              onClick={fetchData}
              className="flex items-center justify-center space-x-1.5 text-xs text-text-secondary hover:text-text-primary transition-colors py-2 border border-border rounded-lg bg-background font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Queue</span>
            </button>
          </div>
        )}

        {/* Tab Body: Lab Orders Queue */}
        {activeTab === 'queue' && (
          isLoading ? (
            <LoadingState message="Fetching laboratory orders queue..." />
          ) : queue.length === 0 ? (
            <div className="glass-card p-12 text-center text-text-secondary text-xs">
              No laboratory orders logged in the current queue.
            </div>
          ) : (
            <div className="border border-border rounded-2xl overflow-hidden bg-surface shadow-sm text-xs">
              <div className="overflow-x-auto table-responsive-container">
                <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-border bg-surface-hover text-text-secondary font-bold">
                    <th className="p-4">Patient Code / Name</th>
                    <th className="p-4">Test Name</th>
                    <th className="p-4">Sample Type</th>
                    <th className="p-4">Ordered By</th>
                    <th className="p-4">Created Date</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Workflow Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {queue.map((order) => {
                    const patName = order.patient ? `${order.patient.firstName} ${order.patient.lastName}` : 'N/A';
                    const docName = order.doctor ? `Dr. ${order.doctor.firstName} ${order.doctor.lastName}` : 'N/A';
                    return (
                      <tr key={order.id} className="text-text-primary hover:bg-surface/30 transition-colors">
                        <td className="p-4">
                          <span className="font-bold">{patName}</span>
                          <span className="block text-xxs font-mono text-text-secondary">{order.patient?.patientCode}</span>
                        </td>
                        <td className="p-4 font-bold text-primary">{order.testName}</td>
                        <td className="p-4">{order.sampleType}</td>
                        <td className="p-4 text-text-secondary">{docName}</td>
                        <td className="p-4 text-text-secondary">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </td>
                        <td className="p-4">{getStatusBadge(order.status)}</td>
                        <td className="p-4 text-right space-x-2">
                          {order.status === 'ORDERED' && (
                            <button
                              onClick={() => handleTransitionStatus(order.id, 'SAMPLE_COLLECTED')}
                              className="bg-primary hover:bg-primary-hover text-background font-bold px-2.5 py-1.5 rounded transition-colors text-xxs"
                            >
                              Collect Sample
                            </button>
                          )}
                          {order.status === 'SAMPLE_COLLECTED' && (
                            <button
                              onClick={() => handleTransitionStatus(order.id, 'PROCESSING')}
                              className="bg-info hover:bg-info/90 text-background font-bold px-2.5 py-1.5 rounded transition-colors text-xxs"
                            >
                              Process Sample
                            </button>
                          )}
                          {order.status === 'PROCESSING' && (
                            <button
                              onClick={() => handleOpenResultsForm(order.id)}
                              className="bg-success hover:bg-success/90 text-background font-bold px-2.5 py-1.5 rounded transition-colors text-xxs"
                            >
                              Enter Results
                            </button>
                          )}
                          {order.status === 'COMPLETED' && (
                            <button
                              onClick={() => handleViewDetails(order)}
                              className="bg-surface border border-border hover:bg-surface-hover text-text-primary px-2.5 py-1.5 rounded transition-colors text-xxs font-semibold"
                            >
                              Review Report
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            </div>
          )
        )}

        {/* Tab Body: Lab Catalog Configurations */}
        {activeTab === 'catalog' && (
          isLoading ? (
            <LoadingState message="Fetching laboratory test definitions catalog..." />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Catalog Items Table */}
              <div className="lg:col-span-2 border border-border rounded-2xl overflow-hidden bg-surface shadow-sm text-xs">
                {catalog.length === 0 ? (
                  <div className="p-12 text-center text-text-secondary">
                    No configured tests in the catalog definitions. Add one using the catalog builder form.
                  </div>
                ) : (
                  <div className="overflow-x-auto table-responsive-container">
                    <table className="w-full text-left border-collapse min-w-[550px]">
                    <thead>
                      <tr className="border-b border-border bg-surface-hover text-text-secondary font-bold">
                        <th className="p-3">Test Name</th>
                        <th className="p-3">Sample Type</th>
                        <th className="p-3">Normal Range</th>
                        <th className="p-3">Units</th>
                        <th className="p-3">Price</th>
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-text-primary">
                      {catalog.map((item) => (
                        <tr key={item.id} className="hover:bg-surface/30 transition-colors">
                          <td className="p-3 font-bold text-primary">{item.name}</td>
                          <td className="p-3">{item.sampleType}</td>
                          <td className="p-3 font-mono">{item.normalRange}</td>
                          <td className="p-3 font-mono">{item.units}</td>
                          <td className="p-3 font-bold">${item.price.toFixed(2)}</td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => handleDeleteCatalogItem(item.id, item.name)}
                              className="text-error hover:text-error/80 p-1"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                )}
              </div>

              {/* Sidebar Quick Settings */}
              <div className="bg-surface border border-border rounded-2xl p-6 shadow-sm h-fit space-y-4 text-xs">
                <div className="space-y-1">
                  <h3 className="font-bold text-text-primary flex items-center space-x-1.5">
                    <Beaker className="w-4 h-4 text-primary" />
                    <span>Catalog Specifications</span>
                  </h3>
                  <p className="text-xxs text-text-secondary">
                    Configure normal physiological bounds and units to validate logs instantly.
                  </p>
                </div>
                <div className="p-3 border border-border bg-background rounded-xl space-y-2 text-xxs text-text-secondary">
                  <p><strong>ORDERED</strong>: Doctor requests test log from room.</p>
                  <p><strong>SAMPLE COLLECTED</strong>: Lab staff logs vial draw timestamp.</p>
                  <p><strong>PROCESSING</strong>: Analyzers running sample bounds check.</p>
                  <p><strong>COMPLETED</strong>: Final PDF report generated and pushed to feed.</p>
                </div>
              </div>
            </div>
          )
        )}

        {/* Modal: Configure Catalog Item */}
        {showCatalogModal && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="border-b border-border p-4 flex justify-between items-center bg-surface-hover">
                <h3 className="font-black text-xs text-text-primary uppercase tracking-wider flex items-center space-x-2">
                  <Beaker className="w-5 h-5 text-primary" />
                  <span>Configure Lab Test</span>
                </h3>
                <button onClick={() => setShowCatalogModal(false)} className="p-1 hover:bg-surface rounded-full text-text-secondary hover:text-text-primary transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateCatalogItem} className="p-6 space-y-4 text-xs">
                <div className="space-y-1">
                  <label className="font-semibold text-text-secondary uppercase">Test Name (e.g. CBC)</label>
                  <input
                    type="text"
                    required
                    value={testName}
                    onChange={(e) => setTestName(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-semibold text-text-secondary uppercase">Price ($)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={testPrice || ''}
                      onChange={(e) => setTestPrice(Number(e.target.value) || 0)}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-text-secondary uppercase">Sample Type</label>
                    <select
                      value={testSample}
                      onChange={(e) => setTestSample(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                    >
                      <option value="Blood">Blood</option>
                      <option value="Urine">Urine</option>
                      <option value="Saliva">Saliva</option>
                      <option value="Swab">Swab</option>
                      <option value="Stool">Stool</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-semibold text-text-secondary uppercase">Normal Range (e.g. 4.5-11.0)</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 12.0 - 16.0"
                      value={testRange}
                      onChange={(e) => setTestRange(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-text-secondary uppercase">Units (e.g. g/dL)</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. x10^3/uL"
                      value={testUnits}
                      onChange={(e) => setTestUnits(e.target.value)}
                      className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-border">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center space-x-2 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-background px-4 py-2 rounded-xl font-bold transition-all shadow-sm"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Add Definition</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Order Manual Test */}
        {showOrderModal && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="border-b border-border p-4 flex justify-between items-center bg-surface-hover">
                <h3 className="font-black text-xs text-text-primary uppercase tracking-wider flex items-center space-x-2">
                  <FlaskConical className="w-5 h-5 text-primary" />
                  <span>Order Lab Test</span>
                </h3>
                <button onClick={() => setShowOrderModal(false)} className="p-1 hover:bg-surface rounded-full text-text-secondary hover:text-text-primary transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handlePlaceManualOrder} className="p-6 space-y-4 text-xs">
                <div className="space-y-1">
                  <label className="font-semibold text-text-secondary uppercase">Select Patient</label>
                  <select
                    value={selectedPatientId}
                    onChange={(e) => setSelectedPatientId(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                    required
                  >
                    <option value="">Select a Patient File...</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.firstName} {p.lastName} ({p.patientCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-text-secondary uppercase">Choose Lab Test Catalog Item</label>
                  <select
                    value={selectedTestName}
                    onChange={(e) => setSelectedTestName(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                    required
                  >
                    <option value="">Select a test definition...</option>
                    {catalog.map(item => (
                      <option key={item.id} value={item.name}>
                        {item.name} (${item.price.toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end pt-4 border-t border-border">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center space-x-2 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-background px-4 py-2 rounded-xl font-bold transition-all shadow-sm"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Place Lab Order</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Enter Results Form */}
        {showResultsModal && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="border-b border-border p-4 flex justify-between items-center bg-surface-hover">
                <h3 className="font-black text-xs text-text-primary uppercase tracking-wider flex items-center space-x-2">
                  <ClipboardList className="w-5 h-5 text-primary" />
                  <span>Enter Test Results</span>
                </h3>
                <button onClick={() => setShowResultsModal(false)} className="p-1 hover:bg-surface rounded-full text-text-secondary hover:text-text-primary transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitResults} className="p-6 space-y-4 text-xs">
                <div className="space-y-1">
                  <label className="font-semibold text-text-secondary uppercase">Result Values (e.g. Hemoglobin: 14.5)</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Enter analytical result values and ranges..."
                    value={resultValue}
                    onChange={(e) => setResultValue(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-text-secondary uppercase">Upload Lab PDF Report filename</label>
                  <input
                    type="text"
                    value={reportFileName}
                    onChange={(e) => setReportFileName(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary font-mono"
                  />
                  <span className="text-xxs text-text-secondary block">Enter a hosted PDF link or filename for reference (direct cloud upload coming soon).</span>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-text-secondary uppercase">Notes / Diagnostic Comments</label>
                  <input
                    type="text"
                    placeholder="Optional diagnostic comments..."
                    value={staffNotes}
                    onChange={(e) => setStaffNotes(e.target.value)}
                    className="w-full bg-background border border-border focus:border-primary px-3 py-2 rounded-lg outline-none text-text-primary"
                  />
                </div>

                <div className="flex justify-end pt-4 border-t border-border">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center space-x-2 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-background px-4 py-2 rounded-xl font-bold transition-all shadow-sm"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Publish Lab Report</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: View Details / Review Report */}
        {showDetailsModal && selectedOrder && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-md overflow-hidden text-xs">
              <div className="border-b border-border p-4 flex justify-between items-center bg-surface-hover">
                <h3 className="font-black text-xs text-text-primary uppercase tracking-wider flex items-center space-x-2">
                  <FileText className="w-5 h-5 text-primary" />
                  <span>Lab Report Details</span>
                </h3>
                <button onClick={() => setShowDetailsModal(false)} className="p-1 hover:bg-surface rounded-full text-text-secondary hover:text-text-primary transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4 border-b border-border pb-4 font-sans text-xxs text-text-secondary">
                  <div>
                    <span className="uppercase font-bold tracking-wider">Patient Name</span>
                    <p className="font-bold text-xs text-text-primary">
                      {selectedOrder.patient ? `${selectedOrder.patient.firstName} ${selectedOrder.patient.lastName}` : 'N/A'}
                    </p>
                    <p className="font-mono">{selectedOrder.patient?.patientCode}</p>
                  </div>
                  <div className="text-right">
                    <span className="uppercase font-bold tracking-wider">Ordered By</span>
                    <p className="font-semibold text-text-primary">
                      {selectedOrder.doctor ? `Dr. ${selectedOrder.doctor.firstName} ${selectedOrder.doctor.lastName}` : 'N/A'}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-center border-b border-border pb-2">
                    <span className="font-bold text-primary text-sm">{selectedOrder.testName}</span>
                    {getStatusBadge(selectedOrder.status)}
                  </div>

                  <div className="grid grid-cols-3 gap-2 py-2 border-b border-border text-xxs text-text-secondary">
                    <div>
                      <span>Sample Type</span>
                      <p className="font-semibold text-text-primary">{selectedOrder.sampleType}</p>
                    </div>
                    <div>
                      <span>Normal Range</span>
                      <p className="font-semibold text-text-primary font-mono">{selectedOrder.normalRange}</p>
                    </div>
                    <div>
                      <span>Units</span>
                      <p className="font-semibold text-text-primary font-mono">{selectedOrder.units}</p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="uppercase font-bold text-text-secondary tracking-wider block text-xxs">Analytical Results</span>
                    <div className="bg-background border border-border p-3 rounded-lg text-xs font-mono font-bold text-primary whitespace-pre-wrap">
                      {selectedOrder.resultValue || 'No results recorded.'}
                    </div>
                  </div>

                  {selectedOrder.notes && (
                    <div className="space-y-1">
                      <span className="uppercase font-bold text-text-secondary tracking-wider block text-xxs">Diagnostic Comments</span>
                      <p className="italic text-text-secondary bg-surface/50 border border-border p-2.5 rounded-lg">
                        &ldquo;{selectedOrder.notes}&rdquo;
                      </p>
                    </div>
                  )}

                  {selectedOrder.reportFileUrl && (
                    <div className="pt-2">
                      <a
                        href={selectedOrder.reportFileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full bg-primary hover:bg-primary-hover text-background font-bold py-2 rounded-lg text-xs transition-colors flex items-center justify-center space-x-1.5 shadow-sm"
                      >
                        <Download className="w-4 h-4" />
                        <span>Download PDF Lab Report</span>
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
