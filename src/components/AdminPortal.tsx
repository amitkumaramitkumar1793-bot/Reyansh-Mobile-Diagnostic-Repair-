import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Home,
  Loader2,
  LogOut,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  Users,
  Wrench,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { ReceiptModal } from './ReceiptModal';
import { TicketEditorModal } from './TicketEditorModal';
import { fetchAllTicketsForAdmin, seedSampleTickets } from '../lib/repairs';
import {
  ADMIN_EMAILS,
  STATUS_META,
  type CustomerSummary,
  type RepairStatus,
  type RepairTicket,
} from '../lib/types';
import { formatCurrency, formatShortDate, toDate } from '../lib/validation';

type StatusFilter = 'all' | RepairStatus;
type ServiceFilter = 'all' | 'home' | 'shop';
type PortalTab = 'jobs' | 'customers';

const FILTER_TABS: Array<{ id: StatusFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'booked', label: 'Booked' },
  { id: 'picked_up', label: 'Received' },
  { id: 'diagnosing', label: 'Diagnosing' },
  { id: 'repairing', label: 'Repairing' },
  { id: 'ready', label: 'Ready' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
];

export function AdminPortal() {
  const { user, authReady, isAdmin, signingIn, signInWithGoogle, signOutUser, authError } = useAuth();

  const [tickets, setTickets] = useState<RepairTicket[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const [tab, setTab] = useState<PortalTab>('jobs');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [serviceFilter, setServiceFilter] = useState<ServiceFilter>('all');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<RepairTicket | null>(null);
  const [receiptTicket, setReceiptTicket] = useState<RepairTicket | null>(null);

  const loadTickets = useCallback(async () => {
    if (!authReady || !isAdmin) return;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchAllTicketsForAdmin();
      setTickets(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load repair tickets.');
    } finally {
      setLoading(false);
    }
  }, [authReady, isAdmin]);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const handleSeedSamples = async () => {
    setSeeding(true);
    setLoadError(null);
    try {
      await seedSampleTickets();
      await loadTickets();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load sample tickets.');
    } finally {
      setSeeding(false);
    }
  };

  const kpis = useMemo(() => {
    const active = tickets.filter((t) =>
      ['booked', 'picked_up', 'diagnosing', 'repairing'].includes(t.status)
    ).length;
    const homeActive = tickets.filter(
      (t) => t.serviceType === 'home' && !['delivered', 'cancelled'].includes(t.status)
    ).length;
    const readyCount = tickets.filter((t) => t.status === 'ready').length;
    const collectedRevenue = tickets
      .filter((t) => t.paymentStatus === 'paid')
      .reduce((sum, t) => sum + (t.finalCost > 0 ? t.finalCost : t.estimatedCost), 0);
    return { active, homeActive, readyCount, collectedRevenue };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (serviceFilter !== 'all' && t.serviceType !== serviceFilter) return false;
      if (!q) return true;
      return (
        t.jobId.toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q) ||
        t.deviceBrand.toLowerCase().includes(q) ||
        t.deviceModel.toLowerCase().includes(q) ||
        t.issueCategory.toLowerCase().includes(q)
      );
    });
  }, [tickets, searchQuery, statusFilter, serviceFilter]);

  const customers = useMemo<CustomerSummary[]>(() => {
    const map = new Map<string, CustomerSummary>();
    for (const t of tickets) {
      const key = t.phone.replace(/\s+/g, '');
      const updated = toDate(t.updatedAt);
      const billed = t.paymentStatus === 'paid' ? (t.finalCost > 0 ? t.finalCost : t.estimatedCost) : 0;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          phone: t.phone,
          customerName: t.customerName,
          email: t.email,
          address: t.address,
          ticketCount: 1,
          totalSpent: billed,
          lastDevice: `${t.deviceBrand} ${t.deviceModel}`,
          lastStatus: t.status,
          lastUpdated: updated,
          jobIds: [t.jobId],
        });
      } else {
        existing.ticketCount += 1;
        existing.totalSpent += billed;
        existing.jobIds.push(t.jobId);
        if (t.address && !existing.address) existing.address = t.address;
        if (updated && (!existing.lastUpdated || updated > existing.lastUpdated)) {
          existing.lastUpdated = updated;
          existing.lastDevice = `${t.deviceBrand} ${t.deviceModel}`;
          existing.lastStatus = t.status;
          existing.customerName = t.customerName;
        }
      }
    }
    const q = searchQuery.trim().toLowerCase();
    return Array.from(map.values())
      .filter((c) => {
        if (!q) return true;
        return (
          c.customerName.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.lastDevice.toLowerCase().includes(q) ||
          c.jobIds.some((id) => id.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => (b.lastUpdated?.getTime() ?? 0) - (a.lastUpdated?.getTime() ?? 0));
  }, [tickets, searchQuery]);

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-20 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-blue-700" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-6 py-24 text-center">
        <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-4">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Shop Owner Portal</h2>
        <p className="text-sm text-slate-600 mt-2 mb-6">
          Sign in with your verified Google admin account to manage customer records, repair status updates, and home service visits.
        </p>
        {authError && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {authError}
          </div>
        )}
        <button
          type="button"
          disabled={signingIn}
          onClick={() => void signInWithGoogle()}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
        >
          {signingIn && <Loader2 className="w-4 h-4 animate-spin" />}
          Sign in with Google
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-6 py-24 text-center">
        <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto mb-4">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Shop Access Restricted</h2>
        <p className="text-sm text-slate-600 mt-2 mb-4">
          Signed in as <span className="font-medium text-slate-900">{user.email}</span>. Only authorized shop accounts (<span className="font-mono text-xs">{ADMIN_EMAILS.join(', ')}</span>) can access all customer records.
        </p>
        <p className="text-xs text-slate-500 mb-6">
          To track your own bookings, open the Track Repair section.
        </p>
        <button
          type="button"
          onClick={() => void signOutUser()}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign out & switch account
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Portal Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Shop Operations</h1>
          <p className="text-xs text-slate-500 mt-1">
            {user.email} · Real-time sync with customer tracking
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadTickets()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingTicket(null);
              setEditorOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New Repair Ticket
          </button>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* KPI Strip — Flat Hairline Cells */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-slate-200 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="py-5 pr-6">
          <p className="text-xs text-slate-500">Active Repairs</p>
          <p className="text-2xl font-bold font-mono text-slate-900 mt-1 tabular-nums">{kpis.active}</p>
        </div>
        <div className="py-5 pl-6 lg:px-6">
          <p className="text-xs text-slate-500">Open Home Visits</p>
          <p className="text-2xl font-bold font-mono text-blue-700 mt-1 tabular-nums">{kpis.homeActive}</p>
        </div>
        <div className="py-5 pr-6 lg:px-6">
          <p className="text-xs text-slate-500">Ready for Delivery</p>
          <p className="text-2xl font-bold font-mono text-emerald-700 mt-1 tabular-nums">{kpis.readyCount}</p>
        </div>
        <div className="py-5 pl-6">
          <p className="text-xs text-slate-500">Collected Revenue</p>
          <p className="text-2xl font-bold font-mono text-slate-900 mt-1 tabular-nums">
            {formatCurrency(kpis.collectedRevenue)}
          </p>
        </div>
      </div>

      {/* View Switcher & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-5">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('jobs')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'jobs' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            Repair Jobs ({tickets.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('customers')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'customers' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Customers ({customers.length})
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Job ID, name, phone, model..."
              className="w-full sm:w-72 pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {tab === 'jobs' && (
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value as ServiceFilter)}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">All Service Types</option>
              <option value="home">Home Service Only</option>
              <option value="shop">Shop Walk-in Only</option>
            </select>
          )}
        </div>
      </div>

      {/* Status Filter Bar */}
      {tab === 'jobs' && (
        <div className="flex items-center gap-1 overflow-x-auto pb-3 mb-4 border-b border-slate-200">
          {FILTER_TABS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === f.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {loadError && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {loadError}
        </div>
      )}

      {/* Main Content */}
      {loading && tickets.length === 0 ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-14 bg-slate-100 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <div className="border border-slate-200 rounded-xl bg-white p-12 text-center">
          <Wrench className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900">No repair tickets yet</h3>
          <p className="text-sm text-slate-600 mt-1 mb-6 max-w-md mx-auto">
            Add your first walk-in customer ticket or load 5 realistic sample jobs (PF-1001 to PF-1005) to test the dashboard and live tracking right away.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setEditingTicket(null);
                setEditorOpen(true);
              }}
              className="px-5 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
            >
              Create First Ticket
            </button>
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedSamples()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              {seeding && <Loader2 className="w-4 h-4 animate-spin" />}
              Load 5 Sample Tickets
            </button>
          </div>
        </div>
      ) : tab === 'jobs' ? (
        filteredTickets.length === 0 ? (
          <div className="border border-slate-200 rounded-xl bg-white p-10 text-center text-sm text-slate-500">
            No repair tickets match your current search or filter.
          </div>
        ) : (
          <div className="border border-slate-200 rounded-xl overflow-x-auto bg-white">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Job ID</th>
                  <th className="px-4 py-3 whitespace-nowrap">Customer</th>
                  <th className="px-4 py-3 whitespace-nowrap">Device & Issue</th>
                  <th className="px-4 py-3 whitespace-nowrap">Type</th>
                  <th className="px-4 py-3 whitespace-nowrap">Status</th>
                  <th className="px-4 py-3 whitespace-nowrap text-right">Bill</th>
                  <th className="px-4 py-3 whitespace-nowrap text-right">Updated</th>
                  <th className="px-4 py-3 whitespace-nowrap text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredTickets.map((t) => {
                  const amount = t.finalCost > 0 ? t.finalCost : t.estimatedCost;
                  return (
                    <tr key={t.jobId} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                        {t.jobId}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900 whitespace-nowrap">{t.customerName}</p>
                        <p className="text-xs font-mono text-slate-500 tabular-nums">{t.phone}</p>
                      </td>
                      <td className="px-4 py-3 min-w-[200px]">
                        <p className="font-medium text-slate-900">
                          {t.deviceBrand} {t.deviceModel}
                        </p>
                        <p className="text-xs text-slate-500 truncate max-w-[240px]">
                          {t.issueCategory} · {t.technicianName || 'Unassigned'}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-xs text-slate-700">
                          {t.serviceType === 'home' ? (
                            <Home className="w-3.5 h-3.5 text-blue-700" />
                          ) : (
                            <Store className="w-3.5 h-3.5 text-slate-500" />
                          )}
                          {t.serviceType === 'home' ? 'Home' : 'Shop'}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`text-xs font-semibold ${STATUS_META[t.status].textClass}`}>
                          {STATUS_META[t.status].label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {amount > 0 ? formatCurrency(amount) : 'TBD'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {t.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {formatShortDate(t.updatedAt)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTicket(t);
                            setEditorOpen(true);
                          }}
                          className="text-xs font-medium text-blue-700 hover:underline mr-3"
                        >
                          Update
                        </button>
                        <button
                          type="button"
                          onClick={() => setReceiptTicket(t)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                          title="Print job slip"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Slip
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="border border-slate-200 rounded-xl overflow-x-auto bg-white">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Customer</th>
                <th className="px-4 py-3 whitespace-nowrap">Phone</th>
                <th className="px-4 py-3 whitespace-nowrap">Address</th>
                <th className="px-4 py-3 whitespace-nowrap">Last Device</th>
                <th className="px-4 py-3 whitespace-nowrap text-right">Jobs</th>
                <th className="px-4 py-3 whitespace-nowrap text-right">Paid Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {customers.map((c) => (
                <tr key={c.phone} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                    {c.customerName}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                    {c.phone}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 max-w-[260px] truncate">
                    {c.address || 'Shop walk-in'}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {c.lastDevice} · {STATUS_META[c.lastStatus].label}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-slate-900 tabular-nums">
                    {c.ticketCount}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(c.totalSpent)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <TicketEditorModal
        isOpen={editorOpen}
        ticket={editingTicket}
        onClose={() => setEditorOpen(false)}
        onSaved={() => void loadTickets()}
      />

      <ReceiptModal ticket={receiptTicket} onClose={() => setReceiptTicket(null)} />
    </div>
  );
}
