import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Trash2, X } from 'lucide-react';
import { createRepairBooking, deleteRepairTicket, updateRepairTicket } from '../lib/repairs';
import {
  ISSUE_CATEGORIES,
  POPULAR_BRANDS,
  STATUS_META,
  TIME_SLOTS,
  type IssueCategory,
  type PaymentStatus,
  type RepairStatus,
  type RepairTicket,
  type ServiceType,
} from '../lib/types';
import { FIELD_LIMITS } from '../lib/validation';

interface TicketEditorModalProps {
  isOpen: boolean;
  ticket: RepairTicket | null;
  onClose: () => void;
  onSaved: () => void;
}

const ALL_STATUSES: RepairStatus[] = [
  'booked',
  'picked_up',
  'diagnosing',
  'repairing',
  'ready',
  'delivered',
  'cancelled',
];

export function TicketEditorModal({ isOpen, ticket, onClose, onSaved }: TicketEditorModalProps) {
  const isEditing = Boolean(ticket);

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [serviceType, setServiceType] = useState<ServiceType>('shop');
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [preferredSlot, setPreferredSlot] = useState('Walk-in Counter');
  const [deviceBrand, setDeviceBrand] = useState('Samsung');
  const [deviceModel, setDeviceModel] = useState('');
  const [imeiLast4, setImeiLast4] = useState('');
  const [issueCategory, setIssueCategory] = useState<IssueCategory>('Screen Replacement');
  const [issueDetails, setIssueDetails] = useState('');
  const [status, setStatus] = useState<RepairStatus>('picked_up');
  const [statusNote, setStatusNote] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [technicianName, setTechnicianName] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('0');
  const [finalCost, setFinalCost] = useState('0');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('unpaid');
  const [warrantyDays, setWarrantyDays] = useState('90');

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (ticket) {
      setCustomerName(ticket.customerName);
      setPhone(ticket.phone);
      setEmail(ticket.email);
      setServiceType(ticket.serviceType);
      setAddress(ticket.address);
      setPincode(ticket.pincode);
      setPreferredSlot(ticket.preferredSlot);
      setDeviceBrand(ticket.deviceBrand);
      setDeviceModel(ticket.deviceModel);
      setImeiLast4(ticket.imeiLast4);
      setIssueCategory(ticket.issueCategory);
      setIssueDetails(ticket.issueDetails);
      setStatus(ticket.status);
      setStatusNote(ticket.statusNote);
      setInternalNotes(ticket.internalNotes);
      setTechnicianName(ticket.technicianName);
      setEstimatedCost(String(ticket.estimatedCost));
      setFinalCost(String(ticket.finalCost));
      setPaymentStatus(ticket.paymentStatus);
      setWarrantyDays(String(ticket.warrantyDays));
    } else {
      setCustomerName('');
      setPhone('');
      setEmail('');
      setServiceType('shop');
      setAddress('');
      setPincode('');
      setPreferredSlot('Walk-in Counter');
      setDeviceBrand('Samsung');
      setDeviceModel('');
      setImeiLast4('');
      setIssueCategory('Screen Replacement');
      setIssueDetails('');
      setStatus('picked_up');
      setStatusNote('Phone received at shop counter for inspection.');
      setInternalNotes('');
      setTechnicianName('');
      setEstimatedCost('0');
      setFinalCost('0');
      setPaymentStatus('unpaid');
      setWarrantyDays('90');
    }
  }, [isOpen, ticket]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const estNum = Number(estimatedCost) || 0;
      const finalNum = Number(finalCost) || 0;
      const warrantyNum = Number(warrantyDays) || 0;

      if (ticket) {
        await updateRepairTicket(ticket, {
          customerName,
          phone,
          email,
          serviceType,
          address,
          pincode,
          preferredSlot,
          deviceBrand,
          deviceModel,
          imeiLast4,
          issueCategory,
          issueDetails,
          status,
          statusNote,
          internalNotes,
          technicianName,
          estimatedCost: estNum,
          finalCost: finalNum,
          paymentStatus,
          warrantyDays: warrantyNum,
        });
      } else {
        await createRepairBooking(
          {
            customerName,
            phone,
            email,
            serviceType,
            address,
            pincode,
            preferredSlot,
            deviceBrand,
            deviceModel,
            imeiLast4,
            issueCategory,
            issueDetails,
            status,
            statusNote,
            internalNotes,
            technicianName,
            estimatedCost: estNum,
            finalCost: finalNum,
            paymentStatus,
            warrantyDays: warrantyNum,
          },
          { isAdminCreate: true }
        );
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save repair ticket.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!ticket) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteRepairTicket(ticket.jobId);
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete ticket.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl my-8 overflow-hidden shadow-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {isEditing ? `Update Ticket ${ticket?.jobId}` : 'New Repair Job'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Changes sync immediately to the customer tracking page.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"
            aria-label="Close editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Status & Technician */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-slate-200">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as RepairStatus)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_META[s].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Technician</label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.technicianName.max}
                value={technicianName}
                onChange={(e) => setTechnicianName(e.target.value)}
                placeholder="e.g. Ravi Verma"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Service Type</label>
              <select
                value={serviceType}
                onChange={(e) => {
                  const val = e.target.value as ServiceType;
                  setServiceType(val);
                  if (val === 'shop' && preferredSlot.includes('PM')) {
                    setPreferredSlot('Walk-in Counter');
                  } else if (val === 'home' && preferredSlot === 'Walk-in Counter') {
                    setPreferredSlot(TIME_SLOTS[1]);
                  }
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="shop">Shop Walk-in</option>
                <option value="home">Home Service</option>
              </select>
            </div>
          </div>

          {/* Customer Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Customer Name *</label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.customerName.max}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mobile Number *</label>
              <input
                type="tel"
                required
                maxLength={FIELD_LIMITS.phone.max}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {serviceType === 'home' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Home Address *</label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.address.max}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Full address with landmark"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Pincode</label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.pincode.max}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          )}

          {/* Device Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Brand *</label>
              <select
                value={deviceBrand}
                onChange={(e) => setDeviceBrand(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {POPULAR_BRANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Model *</label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.deviceModel.max}
                value={deviceModel}
                onChange={(e) => setDeviceModel(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">IMEI Last 4</label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.imeiLast4.max}
                value={imeiLast4}
                onChange={(e) => setImeiLast4(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Issue Category</label>
              <select
                value={issueCategory}
                onChange={(e) => setIssueCategory(e.target.value as IssueCategory)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {ISSUE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Slot / Drop-off</label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.preferredSlot.max}
                value={preferredSlot}
                onChange={(e) => setPreferredSlot(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Issue Description *</label>
            <textarea
              required
              rows={2}
              maxLength={FIELD_LIMITS.issueDetails.max}
              value={issueDetails}
              onChange={(e) => setIssueDetails(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
            />
          </div>

          {/* Pricing & Billing */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-slate-200">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Estimate (₹)</label>
              <input
                type="number"
                min={0}
                max={FIELD_LIMITS.costMax}
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Final Bill (₹)</label>
              <input
                type="number"
                min={0}
                max={FIELD_LIMITS.costMax}
                value={finalCost}
                onChange={(e) => setFinalCost(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payment</label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Warranty (days)</label>
              <input
                type="number"
                min={0}
                max={FIELD_LIMITS.warrantyMax}
                value={warrantyDays}
                onChange={(e) => setWarrantyDays(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Customer Status Note
              </label>
              <textarea
                rows={2}
                maxLength={FIELD_LIMITS.statusNote.max}
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Shown on public tracking page"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Internal Bench Note (Private)
              </label>
              <textarea
                rows={2}
                maxLength={FIELD_LIMITS.internalNotes.max}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                placeholder="Spare supplier, observations, etc."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
            {isEditing ? (
              <button
                type="button"
                disabled={deleting || saving}
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || deleting}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {isEditing ? 'Save Changes' : 'Create Ticket'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
