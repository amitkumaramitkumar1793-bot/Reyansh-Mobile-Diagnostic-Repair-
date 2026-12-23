import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { ADMIN_EMAILS, type RepairStatus, type RepairTicket, type TicketTracking } from './types';
import {
  clampNumber,
  clampString,
  FIELD_LIMITS,
  firstNameOf,
  generateJobId,
  normalizeJobId,
  validateBookingInput,
  type BookingInput,
} from './validation';

function buildDeviceLabel(brand: string, model: string): string {
  return clampString(`${brand.trim()} ${model.trim()}`, FIELD_LIMITS.deviceLabel.max);
}

export async function upsertUserProfile(user: User): Promise<void> {
  if (!user.uid || !user.emailVerified) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const displayName = clampString(user.displayName || user.email?.split('@')[0] || 'Customer', 80);
    const email = clampString(user.email || '', 120);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const current = snap.data();
      if (current.displayName !== displayName || current.email !== email) {
        await setDoc(
          ref,
          {
            uid: user.uid,
            displayName,
            email,
            createdAt: current.createdAt,
            updatedAt: serverTimestamp(),
          },
          { merge: false }
        );
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email && ADMIN_EMAILS.includes(user.email.toLowerCase())) return true;
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    // Non-admins may receive permission error if rule denies; treat safely as non-admin only on not-found
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
      return false;
    }
    return false;
  }
}

export async function createRepairBooking(
  input: BookingInput,
  options: { isAdminCreate: boolean; customJobId?: string }
): Promise<string> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Please sign in with Google to confirm your booking.');
  }

  const validationError = validateBookingInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  const jobId = options.customJobId ? normalizeJobId(options.customJobId) : generateJobId();
  if (!FIELD_LIMITS.jobId.pattern.test(jobId)) {
    throw new Error('Invalid Job ID format.');
  }

  const brand = clampString(input.deviceBrand, FIELD_LIMITS.deviceBrand.max);
  const model = clampString(input.deviceModel, FIELD_LIMITS.deviceModel.max);
  const status: RepairStatus = options.isAdminCreate && input.status ? input.status : 'booked';
  const technicianName = options.isAdminCreate
    ? clampString(input.technicianName || '', FIELD_LIMITS.technicianName.max)
    : '';
  const estimatedCost = options.isAdminCreate
    ? clampNumber(input.estimatedCost ?? 0, 0, FIELD_LIMITS.costMax)
    : 0;
  const finalCost = options.isAdminCreate
    ? clampNumber(input.finalCost ?? 0, 0, FIELD_LIMITS.costMax)
    : 0;
  const paymentStatus = options.isAdminCreate && input.paymentStatus === 'paid' ? 'paid' : 'unpaid';
  const warrantyDays = options.isAdminCreate
    ? clampNumber(input.warrantyDays ?? 90, 0, FIELD_LIMITS.warrantyMax)
    : 90;
  const statusNote = clampString(
    input.statusNote ||
      (input.serviceType === 'home'
        ? 'Home service request received. Technician slot confirmation soon.'
        : 'Repair job registered at shop counter.'),
    FIELD_LIMITS.statusNote.max
  );
  const internalNotes = options.isAdminCreate
    ? clampString(input.internalNotes || '', FIELD_LIMITS.internalNotes.max)
    : '';

  const now = serverTimestamp();

  const ticketPayload = {
    jobId,
    ownerUid: user.uid,
    customerName: clampString(input.customerName, FIELD_LIMITS.customerName.max),
    phone: clampString(input.phone, FIELD_LIMITS.phone.max),
    email: clampString(input.email || '', FIELD_LIMITS.email.max),
    serviceType: input.serviceType,
    address: input.serviceType === 'home' ? clampString(input.address, FIELD_LIMITS.address.max) : '',
    pincode: input.serviceType === 'home' ? clampString(input.pincode, FIELD_LIMITS.pincode.max) : '',
    preferredSlot: clampString(input.preferredSlot, FIELD_LIMITS.preferredSlot.max),
    deviceBrand: brand,
    deviceModel: model,
    imeiLast4: clampString(input.imeiLast4 || '', FIELD_LIMITS.imeiLast4.max),
    issueCategory: input.issueCategory,
    issueDetails: clampString(input.issueDetails, FIELD_LIMITS.issueDetails.max),
    status,
    statusNote,
    internalNotes,
    technicianName,
    estimatedCost,
    finalCost,
    paymentStatus,
    warrantyDays,
    createdAt: now,
    updatedAt: now,
  };

  const trackingPayload = {
    jobId,
    ownerUid: user.uid,
    deviceLabel: buildDeviceLabel(brand, model),
    issueCategory: input.issueCategory,
    serviceType: input.serviceType,
    preferredSlot: ticketPayload.preferredSlot,
    status,
    statusNote,
    technicianFirstName: firstNameOf(technicianName),
    estimatedCost,
    finalCost,
    paymentStatus,
    warrantyDays,
    createdAt: now,
    updatedAt: now,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'repair_tickets', jobId), ticketPayload);
  batch.set(doc(db, 'ticket_tracking', jobId), trackingPayload);

  try {
    await batch.commit();
    return jobId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `repair_tickets/${jobId}`);
  }
}

export async function lookupTicketTracking(rawJobId: string): Promise<TicketTracking | null> {
  const jobId = normalizeJobId(rawJobId);
  if (!FIELD_LIMITS.jobId.pattern.test(jobId)) {
    throw new Error('Enter a valid Job ID (for example: PF-1001 or PF-482913).');
  }
  const path = `ticket_tracking/${jobId}`;
  try {
    const snap = await getDoc(doc(db, 'ticket_tracking', jobId));
    if (!snap.exists()) return null;
    return snap.data() as TicketTracking;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getPrivateTicket(rawJobId: string): Promise<RepairTicket | null> {
  const jobId = normalizeJobId(rawJobId);
  if (!FIELD_LIMITS.jobId.pattern.test(jobId)) return null;
  const path = `repair_tickets/${jobId}`;
  try {
    const snap = await getDoc(doc(db, 'repair_tickets', jobId));
    if (!snap.exists()) return null;
    return snap.data() as RepairTicket;
  } catch {
    return null;
  }
}

export async function fetchMyTickets(ownerUid: string): Promise<RepairTicket[]> {
  const path = 'repair_tickets';
  try {
    const q = query(
      collection(db, path),
      where('ownerUid', '==', ownerUid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as RepairTicket)
      .sort((a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllTicketsForAdmin(): Promise<RepairTicket[]> {
  const path = 'repair_tickets';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as RepairTicket)
      .sort((a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateRepairTicket(
  ticket: RepairTicket,
  updates: Partial<{
    customerName: string;
    phone: string;
    email: string;
    serviceType: 'shop' | 'home';
    address: string;
    pincode: string;
    preferredSlot: string;
    deviceBrand: string;
    deviceModel: string;
    imeiLast4: string;
    issueCategory: RepairTicket['issueCategory'];
    issueDetails: string;
    status: RepairStatus;
    statusNote: string;
    internalNotes: string;
    technicianName: string;
    estimatedCost: number;
    finalCost: number;
    paymentStatus: 'unpaid' | 'paid';
    warrantyDays: number;
  }>
): Promise<void> {
  const nextBrand = clampString(updates.deviceBrand ?? ticket.deviceBrand, FIELD_LIMITS.deviceBrand.max);
  const nextModel = clampString(updates.deviceModel ?? ticket.deviceModel, FIELD_LIMITS.deviceModel.max);
  const nextServiceType = updates.serviceType ?? ticket.serviceType;
  const nextTechnician = clampString(updates.technicianName ?? ticket.technicianName, FIELD_LIMITS.technicianName.max);
  const nextSlot = clampString(updates.preferredSlot ?? ticket.preferredSlot, FIELD_LIMITS.preferredSlot.max);
  const nextStatus = updates.status ?? ticket.status;
  const nextStatusNote = clampString(updates.statusNote ?? ticket.statusNote, FIELD_LIMITS.statusNote.max);
  const nextEst = clampNumber(updates.estimatedCost ?? ticket.estimatedCost, 0, FIELD_LIMITS.costMax);
  const nextFinal = clampNumber(updates.finalCost ?? ticket.finalCost, 0, FIELD_LIMITS.costMax);
  const nextPayment = updates.paymentStatus ?? ticket.paymentStatus;
  const nextWarranty = clampNumber(updates.warrantyDays ?? ticket.warrantyDays, 0, FIELD_LIMITS.warrantyMax);
  const nextAddress =
    nextServiceType === 'home'
      ? clampString(updates.address ?? ticket.address, FIELD_LIMITS.address.max)
      : '';
  const nextPincode =
    nextServiceType === 'home'
      ? clampString(updates.pincode ?? ticket.pincode, FIELD_LIMITS.pincode.max)
      : '';

  if (nextServiceType === 'home' && nextAddress.length < FIELD_LIMITS.address.minHome) {
    throw new Error('Home service tickets require a valid street address.');
  }

  const nextName = clampString(updates.customerName ?? ticket.customerName, FIELD_LIMITS.customerName.max);
  const nextPhone = clampString(updates.phone ?? ticket.phone, FIELD_LIMITS.phone.max);
  const nextEmail = clampString(updates.email ?? ticket.email, FIELD_LIMITS.email.max);
  const nextImei = clampString(updates.imeiLast4 ?? ticket.imeiLast4, FIELD_LIMITS.imeiLast4.max);
  const nextIssueDetails = clampString(updates.issueDetails ?? ticket.issueDetails, FIELD_LIMITS.issueDetails.max);

  const validationError = validateBookingInput({
    customerName: nextName,
    phone: nextPhone,
    email: nextEmail,
    serviceType: nextServiceType,
    address: nextAddress,
    pincode: nextPincode,
    preferredSlot: nextSlot,
    deviceBrand: nextBrand,
    deviceModel: nextModel,
    imeiLast4: nextImei,
    issueCategory: updates.issueCategory ?? ticket.issueCategory,
    issueDetails: nextIssueDetails,
  });
  if (validationError) {
    throw new Error(validationError);
  }

  const now = serverTimestamp();
  const batch = writeBatch(db);

  batch.update(doc(db, 'repair_tickets', ticket.jobId), {
    customerName: nextName,
    phone: nextPhone,
    email: nextEmail,
    serviceType: nextServiceType,
    address: nextAddress,
    pincode: nextPincode,
    preferredSlot: nextSlot,
    deviceBrand: nextBrand,
    deviceModel: nextModel,
    imeiLast4: nextImei,
    issueCategory: updates.issueCategory ?? ticket.issueCategory,
    issueDetails: nextIssueDetails,
    status: nextStatus,
    statusNote: nextStatusNote,
    internalNotes: clampString(updates.internalNotes ?? ticket.internalNotes, FIELD_LIMITS.internalNotes.max),
    technicianName: nextTechnician,
    estimatedCost: nextEst,
    finalCost: nextFinal,
    paymentStatus: nextPayment,
    warrantyDays: nextWarranty,
    updatedAt: now,
  });

  batch.update(doc(db, 'ticket_tracking', ticket.jobId), {
    deviceLabel: buildDeviceLabel(nextBrand, nextModel),
    issueCategory: updates.issueCategory ?? ticket.issueCategory,
    serviceType: nextServiceType,
    preferredSlot: nextSlot,
    status: nextStatus,
    statusNote: nextStatusNote,
    technicianFirstName: firstNameOf(nextTechnician),
    estimatedCost: nextEst,
    finalCost: nextFinal,
    paymentStatus: nextPayment,
    warrantyDays: nextWarranty,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `repair_tickets/${ticket.jobId}`);
  }
}

export async function cancelBookingByOwner(jobId: string): Promise<void> {
  const cleanId = normalizeJobId(jobId);
  const now = serverTimestamp();
  const note = 'Cancelled by customer before pickup/inspection.';
  const batch = writeBatch(db);
  batch.update(doc(db, 'repair_tickets', cleanId), {
    status: 'cancelled',
    statusNote: note,
    updatedAt: now,
  });
  batch.update(doc(db, 'ticket_tracking', cleanId), {
    status: 'cancelled',
    statusNote: note,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `repair_tickets/${cleanId}`);
  }
}

export async function deleteRepairTicket(jobId: string): Promise<void> {
  const cleanId = normalizeJobId(jobId);
  const batch = writeBatch(db);
  batch.delete(doc(db, 'repair_tickets', cleanId));
  batch.delete(doc(db, 'ticket_tracking', cleanId));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `repair_tickets/${cleanId}`);
  }
}

export async function seedSampleTickets(): Promise<number> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Admin sign-in required.');
  }

  const samples: Array<BookingInput & { jobId: string }> = [
    {
      jobId: 'PF-1001',
      customerName: 'Rahul Sharma',
      phone: '9811223344',
      email: '',
      serviceType: 'home',
      address: 'Flat 302, Green Park Residency, Sector 18',
      pincode: '110016',
      preferredSlot: 'Today, 12:00 PM – 4:00 PM',
      deviceBrand: 'Apple',
      deviceModel: 'iPhone 14',
      imeiLast4: '8421',
      issueCategory: 'Screen Replacement',
      issueDetails: 'Display cracked on bottom corner, touch unresponsive on lower half.',
      status: 'repairing',
      statusNote: 'Technician Ravi has installed OLED panel, running touch & True Tone test.',
      internalNotes: 'Customer requested original grade display. Screw tray sealed.',
      technicianName: 'Ravi Verma',
      estimatedCost: 6500,
      finalCost: 6500,
      paymentStatus: 'unpaid',
      warrantyDays: 90,
    },
    {
      jobId: 'PF-1002',
      customerName: 'Priya Patel',
      phone: '9820456712',
      email: '',
      serviceType: 'shop',
      address: '',
      pincode: '',
      preferredSlot: 'Walk-in Counter',
      deviceBrand: 'Samsung',
      deviceModel: 'Galaxy S23',
      imeiLast4: '3910',
      issueCategory: 'Battery Issue',
      issueDetails: 'Battery drops from 40% to 5% quickly and phone warms up while charging.',
      status: 'ready',
      statusNote: 'New battery fitted and charged to 100%. Ready for pickup at shop.',
      internalNotes: 'Old battery safely disposed. Seal adhesive pressed for 20 mins.',
      technicianName: 'Deepak Kumar',
      estimatedCost: 2400,
      finalCost: 2200,
      paymentStatus: 'paid',
      warrantyDays: 90,
    },
    {
      jobId: 'PF-1003',
      customerName: 'Arjun Mehta',
      phone: '9765432109',
      email: '',
      serviceType: 'home',
      address: 'House 44, Laxmi Nagar, Near Shanti Park',
      pincode: '110092',
      preferredSlot: 'Today, 4:00 PM – 8:00 PM',
      deviceBrand: 'OnePlus',
      deviceModel: 'Nord CE 3',
      imeiLast4: '6604',
      issueCategory: 'Charging Port',
      issueDetails: 'Warp charge not working, cable needs to be held at an angle.',
      status: 'booked',
      statusNote: 'Home service slot booked. Technician will call 15 mins before arrival.',
      internalNotes: '',
      technicianName: 'Sandeep Singh',
      estimatedCost: 950,
      finalCost: 0,
      paymentStatus: 'unpaid',
      warrantyDays: 90,
    },
    {
      jobId: 'PF-1004',
      customerName: 'Neha Verma',
      phone: '9910099102',
      email: '',
      serviceType: 'shop',
      address: '',
      pincode: '',
      preferredSlot: 'Walk-in Counter',
      deviceBrand: 'Xiaomi / Redmi',
      deviceModel: 'Redmi Note 12 Pro',
      imeiLast4: '5190',
      issueCategory: 'Water Damage',
      issueDetails: 'Phone fell in water briefly; speaker muffled and screen flickering.',
      status: 'diagnosing',
      statusNote: 'Ultrasonic drying complete. Checking power IC and speaker flex.',
      internalNotes: 'Moderate corrosion near charging sub-board.',
      technicianName: 'Ravi Verma',
      estimatedCost: 1800,
      finalCost: 0,
      paymentStatus: 'unpaid',
      warrantyDays: 60,
    },
    {
      jobId: 'PF-1005',
      customerName: 'Vikram Joshi',
      phone: '9899776655',
      email: '',
      serviceType: 'home',
      address: 'B-12, Civil Lines, Opposite City Library',
      pincode: '110054',
      preferredSlot: 'Tomorrow, 9:00 AM – 12:00 PM',
      deviceBrand: 'Vivo',
      deviceModel: 'V29 Pro',
      imeiLast4: '1178',
      issueCategory: 'Speaker / Mic',
      issueDetails: 'Callers say voice sounds very low during normal calls.',
      status: 'delivered',
      statusNote: 'Bottom mic replaced and tested on live call. Delivered with 90-day warranty.',
      internalNotes: 'Paid via UPI at doorstep.',
      technicianName: 'Deepak Kumar',
      estimatedCost: 850,
      finalCost: 850,
      paymentStatus: 'paid',
      warrantyDays: 90,
    },
  ];

  const batch = writeBatch(db);
  const now = serverTimestamp();

  for (const s of samples) {
    batch.set(doc(db, 'repair_tickets', s.jobId), {
      jobId: s.jobId,
      ownerUid: user.uid,
      customerName: s.customerName,
      phone: s.phone,
      email: s.email,
      serviceType: s.serviceType,
      address: s.address,
      pincode: s.pincode,
      preferredSlot: s.preferredSlot,
      deviceBrand: s.deviceBrand,
      deviceModel: s.deviceModel,
      imeiLast4: s.imeiLast4,
      issueCategory: s.issueCategory,
      issueDetails: s.issueDetails,
      status: s.status || 'booked',
      statusNote: s.statusNote || '',
      internalNotes: s.internalNotes || '',
      technicianName: s.technicianName || '',
      estimatedCost: s.estimatedCost ?? 0,
      finalCost: s.finalCost ?? 0,
      paymentStatus: s.paymentStatus || 'unpaid',
      warrantyDays: s.warrantyDays ?? 90,
      createdAt: now,
      updatedAt: now,
    });
    batch.set(doc(db, 'ticket_tracking', s.jobId), {
      jobId: s.jobId,
      ownerUid: user.uid,
      deviceLabel: buildDeviceLabel(s.deviceBrand, s.deviceModel),
      issueCategory: s.issueCategory,
      serviceType: s.serviceType,
      preferredSlot: s.preferredSlot,
      status: s.status || 'booked',
      statusNote: s.statusNote || '',
      technicianFirstName: firstNameOf(s.technicianName || ''),
      estimatedCost: s.estimatedCost ?? 0,
      finalCost: s.finalCost ?? 0,
      paymentStatus: s.paymentStatus || 'unpaid',
      warrantyDays: s.warrantyDays ?? 90,
      createdAt: now,
      updatedAt: now,
    });
  }

  try {
    await batch.commit();
    return samples.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'repair_tickets');
  }
}
