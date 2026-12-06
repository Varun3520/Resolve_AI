import { db } from './index.js';
import { users, properties, departments, grievances, grievanceHistory } from './schema.js';
import { hashPassword } from '../server/auth.js';

export async function seedDatabaseIfEmpty() {
  // 1. Ensure default property exists
  let allProps = await db.select().from(properties);
  if (allProps.length === 0) {
    await db.insert(properties).values({
      id: 'prop-default',
      name: 'The Grand Metropolitan',
      location: 'Downtown Luxury District',
    });
    allProps = await db.select().from(properties);
  }
  const propertyId = allProps[0].id;

  // 2. Ensure default departments exist
  let allDeps = await db.select().from(departments);
  if (allDeps.length === 0) {
    await db.insert(departments).values([
      { id: 'dept-eng', propertyId, name: 'Engineering' },
      { id: 'dept-hk', propertyId, name: 'Housekeeping' },
      { id: 'dept-fb', propertyId, name: 'Food & Beverage' },
      { id: 'dept-fd', propertyId, name: 'Front Desk & Concierge' },
      { id: 'dept-sec', propertyId, name: 'Security' },
    ]);
    allDeps = await db.select().from(departments);
  }

  // 3. Ensure default guest and admin demo users exist
  let allUsers = await db.select().from(users);
  if (!allUsers.some(u => u.role === 'admin')) {
    await db.insert(users).values({
      id: 'user-admin-1',
      name: 'Arthur Pendelton',
      email: 'admin@grandmetropolitan.com',
      passwordHash: hashPassword('admin123'),
      role: 'admin',
      propertyId,
      roomNumber: null,
      createdAt: new Date(),
    });
  }
  if (!allUsers.some(u => u.role === 'guest')) {
    await db.insert(users).values({
      id: 'user-guest-1',
      name: 'Eleanor Smith',
      email: 'guest@grandmetropolitan.com',
      passwordHash: hashPassword('guest123'),
      role: 'guest',
      propertyId,
      roomNumber: '402',
      createdAt: new Date(),
    });
  }

  // 4. Seed initial sample grievances if database has none
  const existingGrievances = await db.select().from(grievances).limit(1);
  if (existingGrievances.length > 0) return;

  console.log('Seeding initial grievances and history...');

  allUsers = await db.select().from(users);
  const guest = allUsers.find(u => u.role === 'guest');
  const admin = allUsers.find(u => u.role === 'admin');
  if (!guest || !admin) return;

  const depEngineering = allDeps.find(d => d.name.toLowerCase().includes('engine'))?.id || allDeps[0].id;
  const depHousekeeping = allDeps.find(d => d.name.toLowerCase().includes('house'))?.id || allDeps[0].id;
  const depFoodBev = allDeps.find(d => d.name.toLowerCase().includes('food'))?.id || allDeps[0].id;
  const depFrontDesk = allDeps.find(d => d.name.toLowerCase().includes('front'))?.id || allDeps[0].id;

  const now = Date.now();
  const g1Id = 'GRV-10482';
  const g2Id = 'GRV-10481';
  const g3Id = 'GRV-10479';
  const g4Id = 'GRV-10475';

  await db.insert(grievances).values([
    {
      id: g1Id,
      userId: guest.id,
      propertyId,
      title: 'HVAC Temperature Issue in Suite 402',
      description: 'The air conditioning in the master bedroom has not been cooling below 78°F since this afternoon. We called the front desk earlier.',
      category: 'Maintenance',
      priority: 'high',
      departmentId: depEngineering,
      status: 'in_progress',
      roomNumber: '402',
      contactMethod: 'In-app',
      aiCategory: 'Room Maintenance',
      aiPriority: 'high',
      aiDepartmentId: depEngineering,
      aiDepartmentName: 'Engineering',
      aiSentiment: 'negative',
      aiSummary: 'Air conditioning has remained non-functional since the afternoon despite previous report.',
      aiReasoning: 'Persistent cooling failure directly impairs room comfort and requires urgent technician dispatch.',
      aiAnalyzedAt: new Date(now - 3 * 3600000),
      aiModel: 'gemini-2.5-flash',
      ragRecommendation: 'Dispatch on-duty HVAC technician with diagnostic gauge manifold. If repair exceeds 2 hours, offer suite relocation per SOP-ENG-001.',
      ragPolicyBasis: 'Grand Metropolitan Maintenance & Engineering SOP Section 2.1 (HVAC Failures).',
      ragSources: ['01_Maintenance_Engineering_SOP.md'],
      ragAnalyzedAt: new Date(now - 3 * 3600000),
      createdAt: new Date(now - 4 * 3600000),
      updatedAt: new Date(now - 2 * 3600000),
    },
    {
      id: g2Id,
      userId: guest.id,
      propertyId,
      title: 'Request for Extra Hypoallergenic Pillows',
      description: 'Please provide two extra down-alternative pillows and fresh bath linens.',
      category: 'Housekeeping',
      priority: 'low',
      departmentId: depHousekeeping,
      status: 'resolved',
      roomNumber: '402',
      contactMethod: 'SMS',
      aiCategory: 'Housekeeping',
      aiPriority: 'low',
      aiDepartmentId: depHousekeeping,
      aiDepartmentName: 'Housekeeping',
      aiSentiment: 'neutral',
      aiSummary: 'Guest requested additional hypoallergenic pillows and linens.',
      aiReasoning: 'Standard amenity delivery with low operational impact.',
      aiAnalyzedAt: new Date(now - 25 * 3600000),
      aiModel: 'gemini-2.5-flash',
      createdAt: new Date(now - 26 * 3600000),
      updatedAt: new Date(now - 24 * 3600000),
      resolvedAt: new Date(now - 24 * 3600000),
    },
    {
      id: g3Id,
      userId: guest.id,
      propertyId,
      title: 'In-Room Dining Order Delay',
      description: 'Breakfast order placed 50 minutes ago has not arrived yet. Morning meetings starting soon.',
      category: 'Food & Beverage',
      priority: 'urgent',
      departmentId: depFoodBev,
      status: 'open',
      roomNumber: '402',
      contactMethod: 'Phone',
      aiCategory: 'Food & Beverage',
      aiPriority: 'urgent',
      aiDepartmentId: depFoodBev,
      aiDepartmentName: 'Food & Beverage',
      aiSentiment: 'negative',
      aiSummary: 'In-room dining order delayed past guaranteed 30-minute delivery window.',
      aiReasoning: 'Urgent priority due to significant time delay exceeding dining SLA policy.',
      aiAnalyzedAt: new Date(now - 13 * 3600000),
      aiModel: 'gemini-2.5-flash',
      createdAt: new Date(now - 14 * 3600000),
      updatedAt: new Date(now - 14 * 3600000),
    },
    {
      id: g4Id,
      userId: guest.id,
      propertyId,
      title: 'Keycard Reader Intermittent',
      description: 'Suite keycard takes multiple attempts to unlock room door.',
      category: 'Front Desk',
      priority: 'medium',
      departmentId: depFrontDesk,
      status: 'open',
      roomNumber: '402',
      contactMethod: 'In-app',
      aiCategory: 'Front Desk',
      aiPriority: 'medium',
      aiDepartmentId: depFrontDesk,
      aiDepartmentName: 'Front Desk & Concierge',
      aiSentiment: 'neutral',
      aiSummary: 'RFID suite keycard exhibits intermittent read errors.',
      aiReasoning: 'Medium priority access issue requiring keycard re-encoding or battery check.',
      aiAnalyzedAt: new Date(now - 9 * 3600000),
      aiModel: 'gemini-2.5-flash',
      createdAt: new Date(now - 10 * 3600000),
      updatedAt: new Date(now - 10 * 3600000),
    }
  ]);

  await db.insert(grievanceHistory).values([
    {
      id: 'hist-1',
      grievanceId: g1Id,
      action: `Request submitted by ${guest.name} (Room 402) via In-app`,
      status: 'open',
      changedBy: guest.id,
      timestamp: new Date(now - 4 * 3600000),
    },
    {
      id: 'hist-2',
      grievanceId: g1Id,
      action: 'Assigned to Engineering department',
      status: 'assigned',
      changedBy: admin.id,
      timestamp: new Date(now - 3 * 3600000),
    },
    {
      id: 'hist-3',
      grievanceId: g1Id,
      action: 'Status changed: "assigned" → "in_progress"',
      status: 'in_progress',
      changedBy: admin.id,
      timestamp: new Date(now - 2 * 3600000),
    },
    {
      id: 'hist-4',
      grievanceId: g1Id,
      action: 'Internal Note: Senior HVAC technician dispatched with replacement thermostat and refrigerant test kit.',
      status: 'in_progress',
      changedBy: admin.id,
      timestamp: new Date(now - 2 * 3600000),
    },
    {
      id: 'hist-5',
      grievanceId: g2Id,
      action: `Request submitted by ${guest.name} (Room 402) via SMS`,
      status: 'open',
      changedBy: guest.id,
      timestamp: new Date(now - 26 * 3600000),
    },
    {
      id: 'hist-6',
      grievanceId: g2Id,
      action: 'Status changed: "open" → "resolved"',
      status: 'resolved',
      changedBy: admin.id,
      timestamp: new Date(now - 24 * 3600000),
    },
    {
      id: 'hist-7',
      grievanceId: g2Id,
      action: 'Internal Note: Delivered 2 hypoallergenic down-alternative pillows and luxury linen set to guest.',
      status: 'resolved',
      changedBy: admin.id,
      timestamp: new Date(now - 24 * 3600000),
    },
    {
      id: 'hist-8',
      grievanceId: g3Id,
      action: `Request submitted by ${guest.name} (Room 402) via Phone`,
      status: 'open',
      changedBy: guest.id,
      timestamp: new Date(now - 14 * 3600000),
    },
    {
      id: 'hist-9',
      grievanceId: g4Id,
      action: `Request submitted by ${guest.name} (Room 402) via In-app`,
      status: 'open',
      changedBy: guest.id,
      timestamp: new Date(now - 10 * 3600000),
    }
  ]);

  console.log('Sample grievances and history seeded successfully.');
}
