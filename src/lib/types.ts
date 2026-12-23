import type { Timestamp } from 'firebase/firestore';

export type ServiceType = 'shop' | 'home';
export type PaymentStatus = 'unpaid' | 'paid';

export type RepairStatus =
  | 'booked'
  | 'picked_up'
  | 'diagnosing'
  | 'repairing'
  | 'ready'
  | 'delivered'
  | 'cancelled';

export type IssueCategory =
  | 'Screen Replacement'
  | 'Battery Issue'
  | 'Charging Port'
  | 'Speaker / Mic'
  | 'Water Damage'
  | 'Software / OS'
  | 'Camera Repair'
  | 'Other';

export interface RepairTicket {
  jobId: string;
  ownerUid: string;
  customerName: string;
  phone: string;
  email: string;
  serviceType: ServiceType;
  address: string;
  pincode: string;
  preferredSlot: string;
  deviceBrand: string;
  deviceModel: string;
  imeiLast4: string;
  issueCategory: IssueCategory;
  issueDetails: string;
  status: RepairStatus;
  statusNote: string;
  internalNotes: string;
  technicianName: string;
  estimatedCost: number;
  finalCost: number;
  paymentStatus: PaymentStatus;
  warrantyDays: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface TicketTracking {
  jobId: string;
  ownerUid: string;
  deviceLabel: string;
  issueCategory: IssueCategory;
  serviceType: ServiceType;
  preferredSlot: string;
  status: RepairStatus;
  statusNote: string;
  technicianFirstName: string;
  estimatedCost: number;
  finalCost: number;
  paymentStatus: PaymentStatus;
  warrantyDays: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface CustomerSummary {
  phone: string;
  customerName: string;
  email: string;
  address: string;
  ticketCount: number;
  totalSpent: number;
  lastDevice: string;
  lastStatus: RepairStatus;
  lastUpdated: Date | null;
  jobIds: string[];
}

export const ISSUE_CATEGORIES: IssueCategory[] = [
  'Screen Replacement',
  'Battery Issue',
  'Charging Port',
  'Speaker / Mic',
  'Water Damage',
  'Software / OS',
  'Camera Repair',
  'Other',
];

export const REPAIR_STATUS_ORDER: RepairStatus[] = [
  'booked',
  'picked_up',
  'diagnosing',
  'repairing',
  'ready',
  'delivered',
];

export const STATUS_META: Record<
  RepairStatus,
  { label: string; hint: string; textClass: string; dotClass: string }
> = {
  booked: {
    label: 'Booked',
    hint: 'Request received',
    textClass: 'text-slate-700',
    dotClass: 'bg-slate-400',
  },
  picked_up: {
    label: 'Received',
    hint: 'Phone at bench / picked up',
    textClass: 'text-blue-700',
    dotClass: 'bg-blue-500',
  },
  diagnosing: {
    label: 'Diagnosing',
    hint: 'Checking hardware & estimate',
    textClass: 'text-indigo-700',
    dotClass: 'bg-indigo-500',
  },
  repairing: {
    label: 'Repairing',
    hint: 'Parts replacement in progress',
    textClass: 'text-amber-700',
    dotClass: 'bg-amber-500',
  },
  ready: {
    label: 'Ready',
    hint: 'Tested & ready for delivery',
    textClass: 'text-emerald-700',
    dotClass: 'bg-emerald-500',
  },
  delivered: {
    label: 'Delivered',
    hint: 'Handed over with warranty',
    textClass: 'text-emerald-800',
    dotClass: 'bg-emerald-700',
  },
  cancelled: {
    label: 'Cancelled',
    hint: 'Repair cancelled',
    textClass: 'text-red-700',
    dotClass: 'bg-red-500',
  },
};

export const TIME_SLOTS = [
  'Today, 9:00 AM – 12:00 PM',
  'Today, 12:00 PM – 4:00 PM',
  'Today, 4:00 PM – 8:00 PM',
  'Tomorrow, 9:00 AM – 12:00 PM',
  'Tomorrow, 12:00 PM – 4:00 PM',
  'Tomorrow, 4:00 PM – 8:00 PM',
];

export const POPULAR_BRANDS = [
  'Samsung',
  'Apple',
  'OnePlus',
  'Xiaomi / Redmi',
  'Vivo',
  'Oppo',
  'Realme',
  'Motorola',
  'Google Pixel',
  'Nothing',
  'Other',
];

export interface ServiceCatalogItem {
  category: IssueCategory;
  startingPrice: number;
  turnaround: string;
  description: string;
  homeEligible: boolean;
}

export const SERVICE_CATALOG: ServiceCatalogItem[] = [
  {
    category: 'Screen Replacement',
    startingPrice: 1499,
    turnaround: '45–60 mins',
    description: 'Cracked glass, dead touch, green line or blank OLED display replacement with tested spares.',
    homeEligible: true,
  },
  {
    category: 'Battery Issue',
    startingPrice: 899,
    turnaround: '30–45 mins',
    description: 'Fast draining, swollen battery, or sudden shutdowns replaced with safe new cells.',
    homeEligible: true,
  },
  {
    category: 'Charging Port',
    startingPrice: 699,
    turnaround: '40 mins',
    description: 'Loose USB-C/Lightning connector, slow charging, or moisture alert repairs.',
    homeEligible: true,
  },
  {
    category: 'Speaker / Mic',
    startingPrice: 599,
    turnaround: '45 mins',
    description: 'Low call volume, muffled microphone, or crackling loudspeaker cleaning and replacement.',
    homeEligible: true,
  },
  {
    category: 'Camera Repair',
    startingPrice: 999,
    turnaround: '60 mins',
    description: 'Blurry lens, cracked camera glass, focus jitter, or black rear/front camera modules.',
    homeEligible: true,
  },
  {
    category: 'Water Damage',
    startingPrice: 799,
    turnaround: 'Same / Next day',
    description: 'Ultrasonic motherboard drying, corrosion cleaning, and safe component diagnostics at our shop.',
    homeEligible: false,
  },
  {
    category: 'Software / OS',
    startingPrice: 499,
    turnaround: '45–90 mins',
    description: 'Boot loops, hang on logo, software updates, backup transfer, and performance tuning.',
    homeEligible: true,
  },
  {
    category: 'Other',
    startingPrice: 399,
    turnaround: 'Inspection first',
    description: 'Back glass, side buttons, SIM tray, or motherboard chip-level fault diagnostics.',
    homeEligible: true,
  },
];

export const ADMIN_EMAILS = [
  'amitkumaramit.kumar1793@gmail.com',
  'reyansh12725@gmail.com',
];
export const SHOP_NAME = 'Reyansh Mobile Diagnostic & Repair';
export const SHOP_OWNER = 'Amit Kumar';
export const SHOP_PHONE = '+91 74910 92097';
export const SHOP_PHONE_RAW = '7491092097';
export const SHOP_ADDRESS = 'Shop No. 1, Maa Tarini Colony, Ghaghidih, Jamshedpur, Jharkhand';
export const SHOP_HOURS = 'Mon–Sun · 9:30 AM – 8:30 PM';
export const SHOP_LOGO = '/src/assets/images/reyansh_mobile_logo_1798003850516.jpg';
