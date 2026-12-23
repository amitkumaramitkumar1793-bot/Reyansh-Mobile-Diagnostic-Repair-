import { useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, Home, Loader2, Store, X } from 'lucide-react';
import { useAuth } from './AuthContext';
import { createRepairBooking } from '../lib/repairs';
import {
  ISSUE_CATEGORIES,
  POPULAR_BRANDS,
  TIME_SLOTS,
  type IssueCategory,
  type ServiceType,
} from '../lib/types';
import { FIELD_LIMITS } from '../lib/validation';

interface HomeServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialServiceType?: ServiceType;
  initialCategory?: IssueCategory;
  onBooked: (jobId: string) => void;
}

export function HomeServiceModal({
  isOpen,
  onClose,
  initialServiceType = 'home',
  initialCategory = 'Screen Replacement',
  onBooked,
}: HomeServiceModalProps) {
  const { user, signInWithGoogle, signingIn, authError } = useAuth();

  const [serviceType, setServiceType] = useState<ServiceType>(initialServiceType);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [preferredSlot, setPreferredSlot] = useState(TIME_SLOTS[1]);
  const [deviceBrand, setDeviceBrand] = useState('Samsung');
  const [deviceModel, setDeviceModel] = useState('');
  const [imeiLast4, setImeiLast4] = useState('');
  const [issueCategory, setIssueCategory] = useState<IssueCategory>(initialCategory);
  const [issueDetails, setIssueDetails] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdJobId, setCreatedJobId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setServiceType(initialServiceType);
      setIssueCategory(initialCategory);
      setError(null);
      setCreatedJobId(null);
      setCopied(false);
      if (user) {
        if (!customerName && user.displayName) setCustomerName(user.displayName);
        if (!email && user.email) setEmail(user.email);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialServiceType, initialCategory, user]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    let currentUser = user;
    if (!currentUser) {
      currentUser = await signInWithGoogle();
      if (!currentUser) {
        return;
      }
    }

    setSubmitting(true);
    try {
      const jobId = await createRepairBooking(
        {
          customerName,
          phone,
          email: email || currentUser.email || '',
          serviceType,
          address,
          pincode,
          preferredSlot: serviceType === 'home' ? preferredSlot : 'Shop Drop-off (Anytime)',
          deviceBrand,
          deviceModel,
          imeiLast4,
          issueCategory,
          issueDetails,
        },
        { isAdminCreate: false }
      );
      setCreatedJobId(jobId);
      setDeviceModel('');
      setIssueDetails('');
      setImeiLast4('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit your booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!createdJobId) return;
    try {
      await navigator.clipboard.writeText(createdJobId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl my-8 overflow-hidden shadow-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="booking-modal-title" className="text-lg font-semibold text-slate-900">
              {createdJobId ? 'Booking Confirmed' : 'Book Mobile Repair'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {createdJobId
                ? 'Save your Job ID to track live repair progress anytime.'
                : 'Home service doorstep repair or express shop drop-off.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            aria-label="Close booking dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {createdJobId ? (
          <div className="p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-4">
              <Check className="w-6 h-6" />
            </div>
            <p className="text-sm text-slate-600 mb-2">Your repair request has been saved.</p>
            <p className="text-xs text-slate-500 mb-3">Your Job ID</p>
            <div className="inline-flex items-center gap-3 px-5 py-3 rounded-lg bg-slate-50 border border-slate-200 mb-6">
              <span className="font-mono text-2xl font-semibold text-slate-900 tracking-wide tabular-nums">
                {createdJobId}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
              {serviceType === 'home'
                ? 'Our technician will call you before visiting your address. ₹199 visit fee is waived once you approve the repair.'
                : 'Please bring your phone to our shop counter and share this Job ID for priority inspection.'}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onBooked(createdJobId);
                  onClose();
                }}
                className="w-full sm:w-auto px-6 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                Track Repair Status
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-6 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
            {/* Service Type Segmented Control */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setServiceType('home')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  serviceType === 'home'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Home className="w-4 h-4" />
                Home Service
              </button>
              <button
                type="button"
                onClick={() => setServiceType('shop')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  serviceType === 'shop'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Store className="w-4 h-4" />
                Shop Visit
              </button>
            </div>

            {error || authError ? (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                {error || authError}
              </div>
            ) : null}

            {/* Customer Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.customerName.max}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Rohit Kumar"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={FIELD_LIMITS.phone.max}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>
            </div>

            {/* Address for Home Service */}
            {serviceType === 'home' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Home Address & Landmark *
                  </label>
                  <textarea
                    required
                    rows={2}
                    maxLength={FIELD_LIMITS.address.max}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House/Flat no., street, colony, nearby landmark"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 resize-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Pincode
                    </label>
                    <input
                      type="text"
                      maxLength={FIELD_LIMITS.pincode.max}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="e.g. 110016"
                      className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Preferred Visit Slot
                    </label>
                    <select
                      value={preferredSlot}
                      onChange={(e) => setPreferredSlot(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Device Details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Phone Brand *
                </label>
                <select
                  value={deviceBrand}
                  onChange={(e) => setDeviceBrand(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                >
                  {POPULAR_BRANDS.map((brand) => (
                    <option key={brand} value={brand}>
                      {brand}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Phone Model *
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.deviceModel.max}
                  value={deviceModel}
                  onChange={(e) => setDeviceModel(e.target.value)}
                  placeholder="e.g. iPhone 14, Galaxy S23, Redmi Note 12"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Problem Type *
                </label>
                <select
                  value={issueCategory}
                  onChange={(e) => setIssueCategory(e.target.value as IssueCategory)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                >
                  {ISSUE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  IMEI Last 4 Digits (optional)
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.imeiLast4.max}
                  value={imeiLast4}
                  onChange={(e) => setImeiLast4(e.target.value)}
                  placeholder="For device verification"
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Describe the Problem *
              </label>
              <textarea
                required
                rows={3}
                maxLength={FIELD_LIMITS.issueDetails.max}
                value={issueDetails}
                onChange={(e) => setIssueDetails(e.target.value)}
                placeholder="Tell us what happened (e.g. screen cracked after drop, battery drains fast, charging port loose)"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 resize-none"
              />
            </div>

            <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                {user
                  ? `Booking as ${user.email}`
                  : 'You will sign in with Google when confirming so only you can view your details.'}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || signingIn}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  {(submitting || signingIn) && <Loader2 className="w-4 h-4 animate-spin" />}
                  {user ? 'Confirm Booking' : 'Sign In & Confirm'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
