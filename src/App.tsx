import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Clock,
  Home,
  Search,
  ShieldCheck,
  Smartphone,
  Wrench,
} from 'lucide-react';
import { AdminPortal } from './components/AdminPortal';
import { HomeServiceModal } from './components/HomeServiceModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { TrackingView } from './components/TrackingView';
import {
  SERVICE_CATALOG,
  SHOP_ADDRESS,
  SHOP_HOURS,
  SHOP_LOGO,
  SHOP_NAME,
  SHOP_OWNER,
  SHOP_PHONE,
  SHOP_PHONE_RAW,
  type IssueCategory,
  type ServiceType,
} from './lib/types';
import { formatCurrency, normalizeJobId } from './lib/validation';

const HERO_IMAGE = '/src/assets/images/hero_repair_workbench_1797996710106.jpg';
const HOME_SERVICE_IMAGE = '/src/assets/images/home_service_technician_1797996711033.jpg';
const PARTS_IMAGE = '/src/assets/images/phone_diagnostics_macro_1797996709516.jpg';

type AppView = 'customer' | 'admin';

export default function App() {
  const [view, setView] = useState<AppView>('customer');
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingType, setBookingType] = useState<ServiceType>('home');
  const [bookingCategory, setBookingCategory] = useState<IssueCategory>('Screen Replacement');

  const [quickJobId, setQuickJobId] = useState('');
  const [trackedJobId, setTrackedJobId] = useState('');

  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const openBooking = (type: ServiceType = 'home', category: IssueCategory = 'Screen Replacement') => {
    setBookingType(type);
    setBookingCategory(category);
    setBookingOpen(true);
  };

  const jumpToTrack = (jobId: string) => {
    const clean = normalizeJobId(jobId);
    setView('customer');
    setTrackedJobId(clean);
    setTimeout(() => {
      document.getElementById('track')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleQuickTrackSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!quickJobId.trim()) {
      document.getElementById('track')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    jumpToTrack(quickJobId);
  };

  const handleNavSection = (id: string) => {
    if (view !== 'customer') {
      setView('customer');
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => setView('customer')}
            className="flex items-center gap-2.5 text-base lg:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer min-w-0"
          >
            {!imgErrors.logo && (
              <img
                src={SHOP_LOGO}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                onError={() => setImgErrors((prev) => ({ ...prev, logo: true }))}
                className="w-8 h-8 rounded-lg object-cover shrink-0"
              />
            )}
            <span className="truncate max-w-[180px] sm:max-w-[290px] lg:max-w-none">{SHOP_NAME}</span>
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => handleNavSection('track')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Track Repair
            </button>
            <button
              type="button"
              onClick={() => handleNavSection('home-service')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Home Service
            </button>
            <button
              type="button"
              onClick={() => handleNavSection('services')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => setView('admin')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'admin' ? 'text-blue-700 font-semibold underline underline-offset-8' : ''
              }`}
            >
              Shop Portal
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => openBooking('home')}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Book Service
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {view === 'admin' ? (
          <AdminPortal />
        ) : (
          <>
            {/* Hero Section — Balanced 2-Column Split */}
            <section className="bg-white">
              <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
                  <div className="lg:col-span-6 flex flex-col justify-center">
                    <p className="text-xs font-medium text-blue-700 mb-3">
                      Mobile Repair Shop · Doorstep Home Service
                    </p>
                    <h1
                      className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight leading-[1.12] max-w-xl"
                      style={{ textWrap: 'balance' }}
                    >
                      Fast mobile repair at our shop or your doorstep
                    </h1>
                    <p className="text-base text-slate-600 mt-4 max-w-lg leading-relaxed">
                      Customer details, live repairing status tracking, aur ghar baithe home service — sab kuch ek hi clean platform par.
                    </p>

                    {/* Primary Quick Track + Book Actions */}
                    <form
                      onSubmit={handleQuickTrackSubmit}
                      className="mt-7 flex flex-col sm:flex-row gap-2.5 max-w-lg"
                    >
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={quickJobId}
                          onChange={(e) => setQuickJobId(e.target.value.toUpperCase())}
                          placeholder="Enter Job ID (e.g. PF-1001)"
                          className="w-full pl-10 pr-3 py-3 text-sm font-mono uppercase bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-5 py-3 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Track Status
                      </button>
                    </form>

                    <div className="mt-5 flex flex-wrap items-center gap-4 text-sm">
                      <button
                        type="button"
                        onClick={() => openBooking('home')}
                        className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                      >
                        Book Home Service
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <PWAInstallButton variant="primary" />
                      <button
                        type="button"
                        onClick={() => setView('admin')}
                        className="text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
                      >
                        Open Shop Owner Portal
                      </button>
                    </div>
                  </div>

                  {/* Hero Image */}
                  <div className="lg:col-span-6">
                    <div className="relative w-full h-72 sm:h-96 lg:h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                      {!imgErrors.hero ? (
                        <img
                          src={HERO_IMAGE}
                          alt="Clean smartphone repair workbench with precision tools and OLED display"
                          referrerPolicy="no-referrer"
                          onError={() => setImgErrors((prev) => ({ ...prev, hero: true }))}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-600 p-6 text-center">
                          <Smartphone className="w-10 h-10 mb-3 text-blue-700" />
                          <p className="font-semibold text-slate-900">Precision Repair Workbench</p>
                          <p className="text-xs mt-1">Same-day display, battery, and motherboard repairs</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Full-Width 4-Column Trust Strip */}
                <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
                  <div>
                    <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                      <Clock className="w-4 h-4 text-blue-700 shrink-0" />
                      <span>60-Min Express</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Most screen & battery replacements completed in under an hour.
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                      <Home className="w-4 h-4 text-blue-700 shrink-0" />
                      <span>Home Service</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Trained technician visits your home with sealed tools & spares.
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                      <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" />
                      <span>90-Day Warranty</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Digital Job Slip with clear service warranty coverage.
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                      <Wrench className="w-4 h-4 text-blue-700 shrink-0" />
                      <span>Genuine Parts</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Tested OLED screens, cells, and connectors with upfront pricing.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Live Repair Status Tracker */}
            <TrackingView initialJobId={trackedJobId} onBookNew={(type) => openBooking(type)} />

            {/* Home Service Showcase */}
            <section id="home-service" className="py-16 border-t border-slate-200 bg-slate-50">
              <div className="max-w-6xl mx-auto px-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                  <div className="lg:col-span-6">
                    <div className="relative w-full h-72 sm:h-80 lg:h-full min-h-[300px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                      {!imgErrors.home ? (
                        <img
                          src={HOME_SERVICE_IMAGE}
                          alt="Mobile repair technician servicing a phone at a customer home table"
                          referrerPolicy="no-referrer"
                          onError={() => setImgErrors((prev) => ({ ...prev, home: true }))}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100 text-slate-600 p-6 text-center">
                          <Home className="w-10 h-10 mb-3 text-blue-700" />
                          <p className="font-semibold text-slate-900">Doorstep Technician Visit</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-6 flex flex-col justify-center">
                    <p className="text-xs font-medium text-blue-700 mb-2">Doorstep Repair Service</p>
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                      Ghar baithe mobile repair karwayein
                    </h2>
                    <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
                      Don’t have time to visit the market? Book a home visit slot and our technician fixes screen, battery, speaker, or charging faults right in front of you.
                    </p>

                    <div className="mt-6 space-y-4 border-t border-slate-200 pt-5">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">01. Book your preferred slot</p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Share phone model, problem, address, and choose morning, afternoon, or evening slot.
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">02. Live doorstep inspection & repair</p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Repair happens safely in front of you with zero data wipe or privacy risk.
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">03. Pay after testing</p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          ₹199 visit fee is waived completely when you approve the repair.
                        </p>
                      </div>
                    </div>

                    <div className="mt-7 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openBooking('home')}
                        className="px-6 py-3 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
                      >
                        Schedule Home Visit
                      </button>
                      <button
                        type="button"
                        onClick={() => openBooking('shop')}
                        className="px-5 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        Book Shop Visit
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Repair Services & Pricing Catalog */}
            <section id="services" className="py-16 border-t border-slate-200 bg-white">
              <div className="max-w-6xl mx-auto px-6">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                  <div className="max-w-xl">
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                      Common Repairs & Starting Rates
                    </h2>
                    <p className="text-sm sm:text-base text-slate-600 mt-2">
                      Transparent starting prices for all major brands including Samsung, Apple, OnePlus, Xiaomi, Vivo, Oppo, and Realme.
                    </p>
                  </div>
                  <div className="hidden md:block w-52 h-28 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                    {!imgErrors.parts ? (
                      <img
                        src={PARTS_IMAGE}
                        alt="Replacement OLED display, battery, and mobile repair tools"
                        referrerPolicy="no-referrer"
                        onError={() => setImgErrors((prev) => ({ ...prev, parts: true }))}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <Wrench className="w-6 h-6" />
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-slate-200">
                  {SERVICE_CATALOG.map((item) => (
                    <div
                      key={item.category}
                      className="p-5 border-r border-b border-slate-200 bg-white flex flex-col justify-between hover:bg-slate-50 transition-colors"
                    >
                      <div>
                        <p className="text-xs text-slate-500 mb-1.5">
                          {item.turnaround}
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          {item.homeEligible ? 'Home & Shop' : 'Shop Only'}
                        </p>
                        <h3 className="text-base font-semibold text-slate-900">{item.category}</h3>
                        <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div>
                          <span className="text-[11px] text-slate-500 block">From</span>
                          <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                            {formatCurrency(item.startingPrice)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            openBooking(item.homeEligible ? 'home' : 'shop', item.category)
                          }
                          className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap cursor-pointer"
                        >
                          Book
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Clean Footer */}
      <footer className="bg-white border-t border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-start gap-3">
            {!imgErrors.logo && (
              <img
                src={SHOP_LOGO}
                alt={`${SHOP_NAME} logo`}
                referrerPolicy="no-referrer"
                onError={() => setImgErrors((prev) => ({ ...prev, logo: true }))}
                className="w-9 h-9 rounded-lg object-cover shrink-0 mt-0.5"
              />
            )}
            <div>
              <p className="font-semibold text-slate-900 text-sm">{SHOP_NAME}</p>
            <p className="mt-1">
              Owner: <span className="text-slate-700 font-medium">{SHOP_OWNER}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <a
                href={`tel:${SHOP_PHONE_RAW}`}
                className="font-mono tabular-nums text-slate-700 hover:text-blue-700 hover:underline"
              >
                {SHOP_PHONE}
              </a>
              {SHOP_ADDRESS ? (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{SHOP_ADDRESS}</span>
                </>
              ) : null}
            </p>
              <p className="mt-0.5">{SHOP_HOURS}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <PWAInstallButton variant="subtle" />
            <button
              type="button"
              onClick={() => handleNavSection('track')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Track Repair
            </button>
            <button
              type="button"
              onClick={() => openBooking('home')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Home Service
            </button>
            <button
              type="button"
              onClick={() => setView(view === 'admin' ? 'customer' : 'admin')}
              className="hover:text-slate-900 cursor-pointer"
            >
              {view === 'admin' ? 'Customer View' : 'Shop Portal'}
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Quick Nav (compact, <= 10% viewport height) */}
      <div className="md:hidden sticky bottom-0 z-30 bg-white border-t border-slate-200 grid grid-cols-3 h-14 no-print">
        <button
          type="button"
          onClick={() => handleNavSection('track')}
          className={`flex items-center justify-center gap-1.5 text-xs font-medium ${
            view === 'customer' ? 'text-blue-700' : 'text-slate-600'
          }`}
        >
          <Search className="w-4 h-4" />
          Track
        </button>
        <button
          type="button"
          onClick={() => openBooking('home')}
          className="flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700"
        >
          <Home className="w-4 h-4" />
          Home Visit
        </button>
        <button
          type="button"
          onClick={() => setView(view === 'admin' ? 'customer' : 'admin')}
          className={`flex items-center justify-center gap-1.5 text-xs font-medium ${
            view === 'admin' ? 'text-blue-700' : 'text-slate-600'
          }`}
        >
          <Wrench className="w-4 h-4" />
          {view === 'admin' ? 'Customer' : 'Shop Portal'}
        </button>
      </div>

      <HomeServiceModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        initialServiceType={bookingType}
        initialCategory={bookingCategory}
        onBooked={jumpToTrack}
      />

      <OfflineIndicator />
    </div>
  );
}
