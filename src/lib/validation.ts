import type { Timestamp } from 'firebase/firestore';
import type { IssueCategory, PaymentStatus, RepairStatus, ServiceType } from './types';

// Exact bounds & patterns synchronized with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  jobId: { min: 4, max: 24, pattern: /^[A-Z0-9_-]{4,24}$/ },
  ownerUid: { min: 1, max: 128, pattern: /^[a-zA-Z0-9_-]+$/ },
  customerName: { min: 2, max: 80 },
  phone: { min: 7, max: 15, pattern: /^[0-9+\-\s]{7,15}$/ },
  email: { max: 120 },
  address: { minHome: 5, max: 260 },
  pincode: { max: 10, pattern: /^[0-9\s-]{3,10}$/ },
  preferredSlot: { max: 60 },
  deviceBrand: { min: 1, max: 40 },
  deviceModel: { min: 1, max: 60 },
  imeiLast4: { max: 16, pattern: /^[0-9]{1,16}$/ },
  issueDetails: { min: 3, max: 500 },
  statusNote: { max: 300 },
  internalNotes: { max: 400 },
  technicianName: { max: 60 },
  technicianFirstName: { max: 40 },
  deviceLabel: { min: 2, max: 105 },
  costMax: 500000,
  warrantyMax: 730,
} as const;

export function clampString(value: string, max: number): string {
  // Strip ASCII control characters and bidi override markers to prevent log/display spoofing
  const sanitized = value.replace(/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, '');
  return sanitized.trim().slice(0, max);
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function normalizeJobId(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, FIELD_LIMITS.jobId.max);
}

export function isValidJobIdInput(raw: string): boolean {
  const clean = raw.trim().toUpperCase();
  return FIELD_LIMITS.jobId.pattern.test(clean);
}

const JOB_ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateJobId(): string {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += JOB_ID_ALPHABET[bytes[i] % JOB_ID_ALPHABET.length];
  }
  return `PF-${suffix}`;
}

export function firstNameOf(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return '';
  return clampString(trimmed.split(/\s+/)[0] || '', FIELD_LIMITS.technicianFirstName.max);
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function toDate(value: Timestamp | null | undefined): Date | null {
  if (!value) return null;
  if (typeof value.toDate === 'function') {
    return value.toDate();
  }
  return null;
}

export function formatDateTime(value: Timestamp | Date | null | undefined): string {
  const date = value instanceof Date ? value : toDate(value);
  if (!date) return 'Just now';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(value: Timestamp | Date | null | undefined): string {
  const date = value instanceof Date ? value : toDate(value);
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
  }).format(date);
}

export interface BookingInput {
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
  status?: RepairStatus;
  statusNote?: string;
  internalNotes?: string;
  technicianName?: string;
  estimatedCost?: number;
  finalCost?: number;
  paymentStatus?: PaymentStatus;
  warrantyDays?: number;
}

export function validateBookingInput(input: BookingInput): string | null {
  const name = input.customerName.trim();
  if (name.length < FIELD_LIMITS.customerName.min || name.length > FIELD_LIMITS.customerName.max) {
    return 'Please enter customer name (2–80 characters).';
  }
  const phone = input.phone.trim();
  if (!FIELD_LIMITS.phone.pattern.test(phone)) {
    return 'Please enter a valid mobile number (7–15 digits).';
  }
  const email = input.email.trim();
  if (email.length > FIELD_LIMITS.email.max) {
    return 'Email must be 120 characters or fewer.';
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Please enter a valid email address or leave it blank.';
  }
  const pincode = input.pincode.trim();
  if (pincode && !FIELD_LIMITS.pincode.pattern.test(pincode)) {
    return 'Please enter a valid pincode (digits only).';
  }
  const imei = input.imeiLast4.trim();
  if (imei && !FIELD_LIMITS.imeiLast4.pattern.test(imei)) {
    return 'IMEI digits must contain numbers only (up to 16 digits).';
  }
  if (input.serviceType === 'home' && input.address.trim().length < FIELD_LIMITS.address.minHome) {
    return 'Please enter your complete home address for the technician visit.';
  }
  if (input.deviceBrand.trim().length < FIELD_LIMITS.deviceBrand.min) {
    return 'Please select or enter the phone brand.';
  }
  if (input.deviceModel.trim().length < FIELD_LIMITS.deviceModel.min) {
    return 'Please enter the phone model (e.g. Galaxy S23, iPhone 14).';
  }
  if (input.issueDetails.trim().length < FIELD_LIMITS.issueDetails.min) {
    return 'Please describe the problem briefly.';
  }
  return null;
}
