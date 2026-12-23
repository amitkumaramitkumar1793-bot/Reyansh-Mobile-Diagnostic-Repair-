import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Home, Loader2, Search, Store, XCircle } from 'lucide-react';
import { useAuth } from './AuthContext';
import { StatusTimeline } from './StatusTimeline';
import {
  cancelBookingByOwner,
  fetchMyTickets,
  getPrivateTicket,
  lookupTicketTracking,
} from '../lib/repairs';
import { STATUS_META, type RepairTicket, type TicketTracking } from '../lib/types';
import { formatCurrency, formatDateTime, normalizeJobId } from '../lib/validation';

interface TrackingViewProps {
  initialJobId?: string;
  onBookNew: (serviceType: 'home' | 'shop') => void;
}

export function TrackingView({ initialJobId = '', onBookNew }: TrackingViewProps) {
  const { user, authReady, signInWithGoogle, signingIn } = useAuth();

  const [jobIdInput, setJobIdInput] = useState(initialJobId);
  const [searching, setSearching] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [tracked, setTracked] = useState<TicketTracking | null>(null);
  const [privateDetails, setPrivateDetails] = useState<RepairTicket | null>(null);
  const [searchedOnce, setSearchedOnce] = useState(false);
  const lookupTimestampsRef = useRef<number[]>([]);

  const [myTickets, setMyTickets] = useState<RepairTicket[]>([]);
  const [loadingMine, setLoadingMine] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const runLookup = useCallback(async (rawId: string) => {
    const clean = normalizeJobId(rawId);
    setJobIdInput(clean);
    setLookupError(null);
    setPrivateDetails(null);
    setTracked(null);
    setSearchedOnce(true);

    if (!clean) {
      setLookupError('Please enter your Job ID (for example: PF-1001).');
      return;
    }

    const now = Date.now();
    const recent = lookupTimestampsRef.current.filter((ts) => now - ts < 60_000);
    if (recent.length >= 10) {
      setLookupError('Too many lookups in a short time. Please wait a moment and try again.');
      return;
    }
    lookupTimestampsRef.current = [...recent, now];

    setSearching(true);
    try {
      const publicData = await lookupTicketTracking(clean);
      if (!publicData) {
        setLookupError(`No repair ticket found for "${clean}". Please check the Job ID on your receipt.`);
        return;
      }
      setTracked(publicData);
      if (user) {
        const priv = await getPrivateTicket(clean);
        if (priv) setPrivateDetails(priv);
      }
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Unable to fetch repair status right now.');
    } finally {
      setSearching(false);
    }
  }, [user]);

  useEffect(() => {
    if (initialJobId) {
      void runLookup(initialJobId);
    }
  }, [initialJobId, runLookup]);

  const loadMyBookings = useCallback(async () => {
    if (!authReady || !user) {
      setMyTickets([]);
      return;
    }
    setLoadingMine(true);
    try {
      const items = await fetchMyTickets(user.uid);
      setMyTickets(items);
    } catch (err) {
      console.error('Could not load user bookings:', err);
    } finally {
      setLoadingMine(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    void loadMyBookings();
  }, [loadMyBookings]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runLookup(jobIdInput);
  };

  const handleCancelBooking = async (jobId: string) => {
    setCancellingId(jobId);
    try {
      await cancelBookingByOwner(jobId);
      await loadMyBookings();
      if (tracked?.jobId === jobId) {
        await runLookup(jobId);
      }
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Could not cancel booking.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section id="track" className="py-16 border-t border-slate-200 bg-white">
      <div className="max-w-6xl mx-auto px-6">
        <div className="max-w-2xl mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Track Repair Status
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2">
            Apna Job ID enter karke live repairing status dekhein — phone receive hone se delivery tak.
          </p>
        </div>

        {/* Search Form */}
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3 max-w-2xl mb-8">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={jobIdInput}
              onChange={(e) => setJobIdInput(e.target.value.toUpperCase())}
              placeholder="Enter Job ID (e.g. PF-1001)"
              className="w-full pl-10 pr-4 py-3 text-sm font-mono uppercase bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 focus:bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Check Status
          </button>
        </form>

        {/* Error State */}
        {lookupError && (
          <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 mb-8 max-w-2xl">
            {lookupError}
          </div>
        )}

        {/* Tracked Result */}
        {tracked && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-8 mb-12">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-6 border-b border-slate-200 mb-6">
              <div>
                <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 mb-1.5">
                  <span className="font-mono font-semibold text-slate-900">{tracked.jobId}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    {tracked.serviceType === 'home' ? (
                      <Home className="w-3.5 h-3.5" />
                    ) : (
                      <Store className="w-3.5 h-3.5" />
                    )}
                    {tracked.serviceType === 'home' ? 'Home Service' : 'Shop Visit'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{tracked.issueCategory}</span>
                </div>
                <h3 className="text-xl font-bold text-slate-900">{tracked.deviceLabel}</h3>
                {privateDetails && (
                  <p className="text-sm text-slate-600 mt-1">
                    {privateDetails.customerName}
                    <span className="mx-2 text-slate-300">·</span>
                    <span className="font-mono tabular-nums">{privateDetails.phone}</span>
                  </p>
                )}
              </div>

              <div className="md:text-right">
                <p className="text-xs text-slate-500">Current Status</p>
                <p className={`text-base font-semibold mt-0.5 ${STATUS_META[tracked.status].textClass}`}>
                  {STATUS_META[tracked.status].label}
                </p>
                <p className="text-xs text-slate-500 mt-1 tabular-nums">
                  Updated {formatDateTime(tracked.updatedAt)}
                </p>
              </div>
            </div>

            <StatusTimeline status={tracked.status} serviceType={tracked.serviceType} />

            {/* Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-8 pt-6 border-t border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Slot / Visit</p>
                <p className="text-sm font-medium text-slate-900 mt-1">
                  {tracked.preferredSlot || 'Shop Counter'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Technician</p>
                <p className="text-sm font-medium text-slate-900 mt-1">
                  {tracked.technicianFirstName || 'Assigning soon'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">
                  {tracked.finalCost > 0 ? 'Final Amount' : 'Estimated Cost'}
                </p>
                <p className="text-sm font-mono font-semibold text-slate-900 mt-1 tabular-nums">
                  {tracked.finalCost > 0
                    ? formatCurrency(tracked.finalCost)
                    : tracked.estimatedCost > 0
                    ? formatCurrency(tracked.estimatedCost)
                    : 'After inspection'}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Payment: {tracked.paymentStatus === 'paid' ? 'Paid' : 'Pending'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Warranty</p>
                <p className="text-sm font-medium text-slate-900 mt-1 tabular-nums">
                  {tracked.warrantyDays > 0 ? `${tracked.warrantyDays} days` : 'Standard'}
                </p>
              </div>
            </div>

            {tracked.statusNote && (
              <div className="mt-6 pt-5 border-t border-slate-200">
                <p className="text-xs text-slate-500 mb-1">Latest Shop Update</p>
                <p className="text-sm text-slate-800">{tracked.statusNote}</p>
              </div>
            )}

            {privateDetails && (
              <div className="mt-5 pt-5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Issue Reported</p>
                  <p className="text-slate-700">{privateDetails.issueDetails}</p>
                </div>
                {privateDetails.serviceType === 'home' && privateDetails.address && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Home Visit Address</p>
                    <p className="text-slate-700">
                      {privateDetails.address}
                      {privateDetails.pincode ? ` - ${privateDetails.pincode}` : ''}
                    </p>
                  </div>
                )}
              </div>
            )}

            {privateDetails &&
              user &&
              privateDetails.ownerUid === user.uid &&
              privateDetails.status === 'booked' && (
                <div className="mt-6 pt-5 border-t border-slate-200 flex justify-end">
                  <button
                    type="button"
                    disabled={cancellingId === privateDetails.jobId}
                    onClick={() => handleCancelBooking(privateDetails.jobId)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    <XCircle className="w-4 h-4" />
                    {cancellingId === privateDetails.jobId ? 'Cancelling...' : 'Cancel Booking'}
                  </button>
                </div>
              )}
          </div>
        )}

        {!searchedOnce && !tracked && (
          <p className="text-xs text-slate-500 mb-10">
            Example: after booking or logging a phone repair, your unique Job ID (like <span className="font-mono text-slate-700">PF-482913</span>) works right here without login.
          </p>
        )}

        {/* My Bookings List */}
        <div className="pt-8 border-t border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">My Repair Bookings</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                View your personal booking history and live status updates.
              </p>
            </div>
            {!user && (
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void signInWithGoogle()}
                className="inline-flex items-center justify-center px-4 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                {signingIn ? 'Signing in...' : 'Sign in with Google'}
              </button>
            )}
          </div>

          {user ? (
            loadingMine ? (
              <div className="space-y-3">
                {[1, 2].map((n) => (
                  <div key={n} className="h-16 bg-slate-100 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : myTickets.length === 0 ? (
              <div className="p-8 border border-slate-200 rounded-xl bg-slate-50 text-center">
                <p className="text-sm text-slate-600 mb-4">
                  You have no repair bookings under <span className="font-medium text-slate-900">{user.email}</span> yet.
                </p>
                <button
                  type="button"
                  onClick={() => onBookNew('home')}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
                >
                  Book Home Service
                </button>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-x-auto bg-white">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                    <tr>
                      <th className="px-4 py-3 whitespace-nowrap">Job ID</th>
                      <th className="px-4 py-3 whitespace-nowrap">Device & Issue</th>
                      <th className="px-4 py-3 whitespace-nowrap">Service</th>
                      <th className="px-4 py-3 whitespace-nowrap">Status</th>
                      <th className="px-4 py-3 whitespace-nowrap text-right">Amount</th>
                      <th className="px-4 py-3 whitespace-nowrap text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {myTickets.map((t) => (
                      <tr key={t.jobId} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                          {t.jobId}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">
                            {t.deviceBrand} {t.deviceModel}
                          </p>
                          <p className="text-xs text-slate-500">{t.issueCategory}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                          {t.serviceType === 'home' ? 'Home Service' : 'Shop Visit'}
                        </td>
                        <td className={`px-4 py-3 font-medium whitespace-nowrap ${STATUS_META[t.status].textClass}`}>
                          {STATUS_META[t.status].label}
                        </td>
                        <td className="px-4 py-3 font-mono text-right text-slate-900 whitespace-nowrap tabular-nums">
                          {t.finalCost > 0
                            ? formatCurrency(t.finalCost)
                            : t.estimatedCost > 0
                            ? formatCurrency(t.estimatedCost)
                            : 'TBD'}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void runLookup(t.jobId)}
                            className="text-xs font-medium text-blue-700 hover:underline mr-3"
                          >
                            Track
                          </button>
                          {t.status === 'booked' && (
                            <button
                              type="button"
                              disabled={cancellingId === t.jobId}
                              onClick={() => handleCancelBooking(t.jobId)}
                              className="text-xs font-medium text-red-700 hover:underline"
                            >
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            <p className="text-sm text-slate-500">
              Sign in with Google above to see all your past and active repair tickets in one place.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
