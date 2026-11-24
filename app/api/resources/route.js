import { getDb } from '@/lib/db';
import { requireUser, addAuditLog } from '@/lib/auth';
import { jsonError, readString, readNumber, isDate } from '@/lib/http';

export const runtime = 'nodejs';

async function getProfileId(table, userId, column) {
  const [rows] = await getDb().execute(`SELECT ${column} AS profile_id FROM ${table} WHERE user_id = ? LIMIT 1`, [userId]);
  return rows[0]?.profile_id || null;
}

async function listResource(type, user) {
  const db = getDb();
  if (type === 'properties') {
    if (user.role === 'ADMIN') {
      const [rows] = await db.execute(`SELECT p.*, GROUP_CONCAT(DISTINCT u.full_name ORDER BY u.full_name SEPARATOR ', ') AS landlord_names
        FROM Properties p LEFT JOIN Property_Ownership po ON po.property_id=p.property_id AND po.ownership_end IS NULL
        LEFT JOIN Landlords l ON l.landlord_id=po.landlord_id LEFT JOIN Users u ON u.user_id=l.user_id
        GROUP BY p.property_id ORDER BY p.created_at DESC`);
      return rows;
    }
    if (user.role === 'LANDLORD') {
      const [rows] = await db.execute(`SELECT p.* FROM Properties p JOIN Property_Ownership po ON po.property_id=p.property_id
        JOIN Landlords l ON l.landlord_id=po.landlord_id WHERE l.user_id=? AND po.ownership_end IS NULL ORDER BY p.created_at DESC`, [user.user_id]);
      return rows;
    }
    const [rows] = await db.execute(`SELECT p.* FROM Properties p WHERE p.verification_status='VERIFIED' ORDER BY p.created_at DESC`);
    return rows;
  }

  if (type === 'units') {
    const base = `SELECT un.*, p.property_name, p.area, p.city FROM Units un JOIN Properties p ON p.property_id=un.property_id`;
    if (user.role === 'ADMIN') { const [rows] = await db.execute(`${base} ORDER BY un.created_at DESC`); return rows; }
    if (user.role === 'LANDLORD') {
      const [rows] = await db.execute(`${base} JOIN Property_Ownership po ON po.property_id=p.property_id JOIN Landlords l ON l.landlord_id=po.landlord_id WHERE l.user_id=? AND po.ownership_end IS NULL ORDER BY un.created_at DESC`, [user.user_id]); return rows;
    }
    const [rows] = await db.execute(`${base} WHERE p.verification_status='VERIFIED' AND un.unit_status='AVAILABLE' ORDER BY p.area, un.unit_number`); return rows;
  }

  if (type === 'tenancies') {
    const base = `SELECT t.*, CONCAT(tenant_user.full_name, ' (', tenant_user.email, ')') AS tenant_name,
      un.unit_number, un.monthly_rent, p.property_name, p.area, landlord_user.full_name AS landlord_name
      FROM Tenancies t JOIN Tenants tn ON tn.tenant_id=t.tenant_id JOIN Users tenant_user ON tenant_user.user_id=tn.user_id
      JOIN Units un ON un.unit_id=t.unit_id JOIN Properties p ON p.property_id=un.property_id
      LEFT JOIN Property_Ownership po ON po.property_id=p.property_id AND po.ownership_end IS NULL
      LEFT JOIN Landlords ll ON ll.landlord_id=po.landlord_id LEFT JOIN Users landlord_user ON landlord_user.user_id=ll.user_id`;
    if (user.role === 'ADMIN') { const [rows] = await db.execute(`${base} ORDER BY t.created_at DESC`); return rows; }
    if (user.role === 'LANDLORD') { const [rows] = await db.execute(`${base} WHERE landlord_user.user_id=? ORDER BY t.created_at DESC`, [user.user_id]); return rows; }
    const [rows] = await db.execute(`${base} WHERE tenant_user.user_id=? ORDER BY t.created_at DESC`, [user.user_id]); return rows;
  }

  if (type === 'payments') {
    const base = `SELECT rp.*, t.tenant_id, tenant_user.full_name AS tenant_name, un.unit_number, p.property_name
      FROM Rent_Payments rp JOIN Tenancies t ON t.tenancy_id=rp.tenancy_id
      JOIN Tenants tn ON tn.tenant_id=t.tenant_id JOIN Users tenant_user ON tenant_user.user_id=tn.user_id
      JOIN Units un ON un.unit_id=t.unit_id JOIN Properties p ON p.property_id=un.property_id`;
    if (user.role === 'ADMIN') { const [rows] = await db.execute(`${base} ORDER BY rp.payment_month DESC`); return rows; }
    if (user.role === 'LANDLORD') { const [rows] = await db.execute(`${base} JOIN Property_Ownership po ON po.property_id=p.property_id JOIN Landlords l ON l.landlord_id=po.landlord_id WHERE l.user_id=? ORDER BY rp.payment_month DESC`, [user.user_id]); return rows; }
    const [rows] = await db.execute(`${base} WHERE tenant_user.user_id=? ORDER BY rp.payment_month DESC`, [user.user_id]); return rows;
  }

  if (type === 'utility-bills') {
    const base = `SELECT b.*, tenant_user.full_name AS tenant_name, un.unit_number, p.property_name
      FROM Utility_Bills b JOIN Tenancies t ON t.tenancy_id=b.tenancy_id
      JOIN Tenants tn ON tn.tenant_id=t.tenant_id JOIN Users tenant_user ON tenant_user.user_id=tn.user_id
      JOIN Units un ON un.unit_id=t.unit_id JOIN Properties p ON p.property_id=un.property_id`;
    if (user.role === 'ADMIN') { const [rows] = await db.execute(`${base} ORDER BY b.due_date DESC`); return rows; }
    if (user.role === 'LANDLORD') { const [rows] = await db.execute(`${base} JOIN Property_Ownership po ON po.property_id=p.property_id JOIN Landlords l ON l.landlord_id=po.landlord_id WHERE l.user_id=? ORDER BY b.due_date DESC`, [user.user_id]); return rows; }
    const [rows] = await db.execute(`${base} WHERE tenant_user.user_id=? ORDER BY b.due_date DESC`, [user.user_id]); return rows;
  }

  if (type === 'complaints') {
    const base = `SELECT c.*, u.full_name AS tenant_name, t.tenancy_status, un.unit_number, p.property_name
      FROM Complaints c JOIN Tenants tn ON tn.tenant_id=c.tenant_id JOIN Users u ON u.user_id=tn.user_id
      JOIN Tenancies t ON t.tenancy_id=c.tenancy_id JOIN Units un ON un.unit_id=t.unit_id JOIN Properties p ON p.property_id=un.property_id`;
    if (user.role === 'ADMIN') { const [rows] = await db.execute(`${base} ORDER BY c.created_at DESC`); return rows; }
    if (user.role === 'TENANT') { const [rows] = await db.execute(`${base} WHERE u.user_id=? ORDER BY c.created_at DESC`, [user.user_id]); return rows; }
    const [rows] = await db.execute(`${base} JOIN Property_Ownership po ON po.property_id=p.property_id JOIN Landlords l ON l.landlord_id=po.landlord_id WHERE l.user_id=? ORDER BY c.created_at DESC`, [user.user_id]); return rows;
  }

  if (type === 'notices') {
    const audience = user.role === 'ADMIN' ? ['ALL', 'LANDLORD', 'TENANT'] : ['ALL', user.role];
    const [rows] = await db.execute(`SELECT n.*, u.full_name AS admin_name FROM Notices n JOIN Admins a ON a.admin_id=n.admin_id JOIN Users u ON u.user_id=a.user_id WHERE n.audience IN (?, ?, ?) ORDER BY n.created_at DESC`, [...audience, audience[2] || audience[0]]);
    return rows;
  }

  if (type === 'verifications') {
    const base = `SELECT v.*, u.full_name, u.email, auser.full_name AS reviewer_name FROM Identity_Verifications v
      JOIN Users u ON u.user_id=v.user_id LEFT JOIN Admins a ON a.admin_id=v.reviewed_by_admin_id LEFT JOIN Users auser ON auser.user_id=a.user_id`;
    if (user.role === 'ADMIN') { const [rows] = await db.execute(`${base} ORDER BY v.submitted_at DESC`); return rows; }
    const [rows] = await db.execute(`${base} WHERE v.user_id=? ORDER BY v.submitted_at DESC`, [user.user_id]); return rows;
  }

  if (type === 'users') {
    if (user.role !== 'ADMIN') return null;
    const [rows] = await db.execute(`SELECT user_id, full_name, email, phone, role, is_active, created_at FROM Users ORDER BY created_at DESC`);
    return rows;
  }

  if (type === 'audit-logs') {
    if (user.role !== 'ADMIN') return null;
    const [rows] = await db.execute(`SELECT al.*, u.full_name, u.email FROM Audit_Logs al LEFT JOIN Users u ON u.user_id=al.user_id ORDER BY al.created_at DESC LIMIT 300`);
    return rows;
  }

  if (type === 'agreements') {
    const base = `SELECT ra.*, t.tenant_id, tenant_user.full_name AS tenant_name, un.unit_number, p.property_name
      FROM Rental_Agreements ra JOIN Tenancies t ON t.tenancy_id=ra.tenancy_id
      JOIN Tenants tn ON tn.tenant_id=t.tenant_id JOIN Users tenant_user ON tenant_user.user_id=tn.user_id
      JOIN Units un ON un.unit_id=t.unit_id JOIN Properties p ON p.property_id=un.property_id`;
    if (user.role === 'ADMIN') { const [rows] = await db.execute(`${base} ORDER BY ra.created_at DESC`); return rows; }
    if (user.role === 'TENANT') { const [rows] = await db.execute(`${base} WHERE tenant_user.user_id=? ORDER BY ra.created_at DESC`, [user.user_id]); return rows; }
    const [rows] = await db.execute(`${base} JOIN Property_Ownership po ON po.property_id=p.property_id JOIN Landlords l ON l.landlord_id=po.landlord_id WHERE l.user_id=? ORDER BY ra.created_at DESC`, [user.user_id]); return rows;
  }

  if (type === 'area-report') {
    if (user.role !== 'ADMIN') return null;
    const [rows] = await db.execute(`SELECT p.city, p.area, COUNT(DISTINCT p.property_id) AS property_count, COUNT(DISTINCT un.unit_id) AS unit_count, COUNT(DISTINCT CASE WHEN t.tenancy_status='ACTIVE' THEN t.tenancy_id END) AS active_tenancies
      FROM Properties p LEFT JOIN Units un ON un.property_id=p.property_id LEFT JOIN Tenancies t ON t.unit_id=un.unit_id
      GROUP BY p.city, p.area ORDER BY p.city, p.area`);
    return rows;
  }

  return undefined;
}

async function createResource(type, body, user) {
  const db = getDb();
  if (type === 'properties') {
    if (user.role !== 'LANDLORD') return jsonError('Only landlords can register properties.', 403);
    const name = readString(body.property_name, 160);
    const address = readString(body.property_address, 500);
    const area = readString(body.area, 120);
    const city = readString(body.city, 120) || 'Chattogram';
    const propertyType = ['APARTMENT','HOUSE','BUILDING','ROOM','OTHER'].includes(body.property_type) ? body.property_type : 'APARTMENT';
    const description = readString(body.description, 3000) || null;
    if (!name || !address || !area) return jsonError('Property name, address and area are required.');
    const landlordId = await getProfileId('Landlords', user.user_id, 'landlord_id');
    if (!landlordId) return jsonError('Landlord profile not found.', 404);
    const propertyId = await db.transaction(async (tx) => {
      const [result] = await tx.execute('INSERT INTO Properties (property_name, property_address, area, city, property_type, description) VALUES (?, ?, ?, ?, ?, ?)', [name, address, area, city, propertyType, description]);
      await tx.execute('INSERT INTO Property_Ownership (landlord_id, property_id, ownership_start) VALUES (?, ?, CURDATE())', [landlordId, result.insertId]);
      return result.insertId;
    });
    await addAuditLog(user.user_id, 'PROPERTY_REGISTERED', 'Properties', propertyId);
    return Response.json({ message: 'Property submitted for verification.', id: propertyId }, { status: 201 });
  }

  if (type === 'units') {
    if (user.role !== 'LANDLORD') return jsonError('Only landlords can add units.', 403);
    const propertyId = readNumber(body.property_id);
    const unitNumber = readString(body.unit_number, 40);
    const floor = readString(body.floor, 30) || null;
    const rent = readNumber(body.monthly_rent);
    const bedrooms = readNumber(body.bedrooms ?? 1);
    const bathrooms = readNumber(body.bathrooms ?? 1);
    if (!propertyId || !unitNumber || rent === null || rent < 0 || bedrooms === null || bathrooms === null) return jsonError('Enter a property, unit number and valid rent/room counts.');
    const [owned] = await db.execute(`SELECT p.property_id FROM Properties p JOIN Property_Ownership po ON po.property_id=p.property_id JOIN Landlords l ON l.landlord_id=po.landlord_id WHERE p.property_id=? AND l.user_id=? AND po.ownership_end IS NULL LIMIT 1`, [propertyId, user.user_id]);
    if (!owned.length) return jsonError('You can only add units to a property you own/manage.', 403);
    const [result] = await db.execute('INSERT INTO Units (property_id, unit_number, floor, monthly_rent, bedrooms, bathrooms) VALUES (?, ?, ?, ?, ?, ?)', [propertyId, unitNumber, floor, rent, bedrooms, bathrooms]);
    await addAuditLog(user.user_id, 'UNIT_CREATED', 'Units', result.insertId);
    return Response.json({ message: 'Unit added.', id: result.insertId }, { status: 201 });
  }

  if (type === 'tenancies') {
    if (user.role !== 'LANDLORD') return jsonError('Only landlords can create tenancy records.', 403);
    const unitId = readNumber(body.unit_id);
    const tenantEmail = readString(body.tenant_email, 190).toLowerCase();
    const startDate = body.start_date;
    const endDate = body.end_date || null;
    if (!unitId || !/^\S+@\S+\.\S+$/.test(tenantEmail) || !isDate(startDate) || (endDate && !isDate(endDate))) return jsonError('Enter a valid unit ID, tenant email and start/end dates.');
    const outcome = await db.transaction(async (tx) => {
      const [unitRows] = await tx.execute(`SELECT un.unit_id, un.monthly_rent, un.unit_status, p.property_id FROM Units un JOIN Properties p ON p.property_id=un.property_id
        JOIN Property_Ownership po ON po.property_id=p.property_id JOIN Landlords l ON l.landlord_id=po.landlord_id
        WHERE un.unit_id=? AND l.user_id=? AND po.ownership_end IS NULL FOR UPDATE`, [unitId, user.user_id]);
      if (!unitRows.length) return { response: jsonError('The selected unit is not managed by your account.', 403) };
      const unit = unitRows[0];
      if (unit.unit_status === 'MAINTENANCE') return { response: jsonError('This unit is under maintenance.') };
      const [tenantRows] = await tx.execute(`SELECT tn.tenant_id, u.user_id FROM Tenants tn JOIN Users u ON u.user_id=tn.user_id WHERE u.email=? AND u.role='TENANT' AND u.is_active=1 LIMIT 1`, [tenantEmail]);
      if (!tenantRows.length) return { response: jsonError('No active tenant account was found for that email. Ask the tenant to register first.', 404) };
      const [overlaps] = await tx.execute(`SELECT tenancy_id FROM Tenancies WHERE unit_id=? AND tenancy_status IN ('PENDING','ACTIVE') AND (end_date IS NULL OR end_date >= ?) AND (? IS NULL OR start_date <= ?) LIMIT 1`, [unitId, startDate, endDate, endDate]);
      if (overlaps.length) return { response: jsonError('This unit already has a pending or active tenancy for the selected period.', 409) };
      const [result] = await tx.execute('INSERT INTO Tenancies (tenant_id, unit_id, start_date, end_date, tenancy_status) VALUES (?, ?, ?, ?, ?)', [tenantRows[0].tenant_id, unitId, startDate, endDate, 'ACTIVE']);
      const agreementNumber = `SRIMS-${Date.now()}-${result.insertId}`;
      await tx.execute(`INSERT INTO Rental_Agreements (tenancy_id, agreement_number, start_date, end_date, monthly_rent, agreement_status) VALUES (?, ?, ?, ?, ?, 'ACTIVE')`, [result.insertId, agreementNumber, startDate, endDate, unit.monthly_rent]);
      await tx.execute("UPDATE Units SET unit_status='OCCUPIED' WHERE unit_id=?", [unitId]);
      return { id: result.insertId };
    });
    if (outcome.response) return outcome.response;
    await addAuditLog(user.user_id, 'TENANCY_CREATED', 'Tenancies', outcome.id, { unit_id: unitId, tenant_email: tenantEmail });
    return Response.json({ message: 'Tenancy and rental agreement record created.', id: outcome.id }, { status: 201 });
  }

  if (type === 'payments') {
    if (user.role !== 'LANDLORD') return jsonError('Only landlords can record rent payments.', 403);
    const tenancyId = readNumber(body.tenancy_id);
    const paymentMonth = body.payment_month;
    const amount = readNumber(body.amount);
    const paymentDate = body.payment_date && isDate(body.payment_date) ? body.payment_date : null;
    const method = ['CASH','BANK','MOBILE_FINANCIAL_SERVICE','OTHER'].includes(body.payment_method) ? body.payment_method : 'CASH';
    const status = paymentDate ? 'PAID' : 'PENDING';
    if (!tenancyId || !isDate(paymentMonth) || amount === null || amount < 0) return jsonError('Enter a valid tenancy, payment month and amount.');
    const [allowed] = await db.execute(`SELECT t.tenancy_id FROM Tenancies t JOIN Units un ON un.unit_id=t.unit_id JOIN Property_Ownership po ON po.property_id=un.property_id JOIN Landlords l ON l.landlord_id=po.landlord_id WHERE t.tenancy_id=? AND l.user_id=? AND po.ownership_end IS NULL LIMIT 1`, [tenancyId, user.user_id]);
    if (!allowed.length) return jsonError('You do not manage this tenancy.', 403);
    const [result] = await db.execute('INSERT INTO Rent_Payments (tenancy_id, payment_month, amount, payment_date, payment_method, transaction_reference, payment_status) VALUES (?, ?, ?, ?, ?, ?, ?)', [tenancyId, paymentMonth, amount, paymentDate, method, readString(body.transaction_reference, 120) || null, status]);
    await addAuditLog(user.user_id, 'RENT_PAYMENT_RECORDED', 'Rent_Payments', result.insertId);
    return Response.json({ message: 'Rent payment record saved.', id: result.insertId }, { status: 201 });
  }

  if (type === 'utility-bills') {
    if (user.role !== 'LANDLORD') return jsonError('Only landlords can add utility bills.', 403);
    const tenancyId = readNumber(body.tenancy_id);
    const billType = ['ELECTRICITY','GAS','WATER','INTERNET','OTHER'].includes(body.bill_type) ? body.bill_type : null;
    const month = body.billing_month;
    const amount = readNumber(body.amount);
    const dueDate = body.due_date;
    if (!tenancyId || !billType || !isDate(month) || amount === null || amount < 0 || !isDate(dueDate)) return jsonError('Enter valid utility bill details.');
    const [allowed] = await db.execute(`SELECT t.tenancy_id FROM Tenancies t JOIN Units un ON un.unit_id=t.unit_id JOIN Property_Ownership po ON po.property_id=un.property_id JOIN Landlords l ON l.landlord_id=po.landlord_id WHERE t.tenancy_id=? AND l.user_id=? AND po.ownership_end IS NULL LIMIT 1`, [tenancyId, user.user_id]);
    if (!allowed.length) return jsonError('You do not manage this tenancy.', 403);
    const [result] = await db.execute('INSERT INTO Utility_Bills (tenancy_id, bill_type, billing_month, amount, due_date) VALUES (?, ?, ?, ?, ?)', [tenancyId, billType, month, amount, dueDate]);
    await addAuditLog(user.user_id, 'UTILITY_BILL_CREATED', 'Utility_Bills', result.insertId);
    return Response.json({ message: 'Utility bill saved.', id: result.insertId }, { status: 201 });
  }

  if (type === 'complaints') {
    if (user.role !== 'TENANT') return jsonError('Only tenants can submit complaints.', 403);
    const tenancyId = readNumber(body.tenancy_id);
    const description = readString(body.description, 5000);
    if (!tenancyId || !description) return jsonError('Select a tenancy and enter a complaint description.');
    const tenantId = await getProfileId('Tenants', user.user_id, 'tenant_id');
    const [allowed] = await db.execute("SELECT tenancy_id FROM Tenancies WHERE tenancy_id=? AND tenant_id=? AND tenancy_status='ACTIVE' LIMIT 1", [tenancyId, tenantId]);
    if (!allowed.length) return jsonError('You can only complain about your active tenancy.', 403);
    const [result] = await db.execute('INSERT INTO Complaints (tenant_id, tenancy_id, description) VALUES (?, ?, ?)', [tenantId, tenancyId, description]);
    await addAuditLog(user.user_id, 'COMPLAINT_SUBMITTED', 'Complaints', result.insertId);
    return Response.json({ message: 'Complaint submitted.', id: result.insertId }, { status: 201 });
  }

  if (type === 'notices') {
    if (user.role !== 'ADMIN') return jsonError('Only administrators can publish notices.', 403);
    const title = readString(body.title, 180);
    const message = readString(body.message, 5000);
    const audience = ['ALL','LANDLORD','TENANT'].includes(body.audience) ? body.audience : 'ALL';
    if (!title || !message) return jsonError('Notice title and message are required.');
    const adminId = await getProfileId('Admins', user.user_id, 'admin_id');
    if (!adminId) return jsonError('Admin profile not found.', 404);
    const [result] = await db.execute('INSERT INTO Notices (admin_id, title, message, audience) VALUES (?, ?, ?, ?)', [adminId, title, message, audience]);
    await addAuditLog(user.user_id, 'NOTICE_PUBLISHED', 'Notices', result.insertId);
    return Response.json({ message: 'Notice published.', id: result.insertId }, { status: 201 });
  }

  if (type === 'verifications') {
    if (user.role !== 'TENANT' && user.role !== 'LANDLORD') return jsonError('Only landlords and tenants can submit identity verification.', 403);
    const docType = ['NID','PASSPORT','OTHER'].includes(body.document_type) ? body.document_type : 'NID';
    const docRef = readString(body.document_reference, 255);
    if (!docRef) return jsonError('Enter a masked document number or private document reference.');
    const [result] = await db.execute('INSERT INTO Identity_Verifications (user_id, document_type, document_reference) VALUES (?, ?, ?)', [user.user_id, docType, docRef]);
    await addAuditLog(user.user_id, 'IDENTITY_VERIFICATION_SUBMITTED', 'Identity_Verifications', result.insertId);
    return Response.json({ message: 'Verification request submitted for admin review.', id: result.insertId }, { status: 201 });
  }

  return jsonError('This resource cannot be created or is not supported.', 400);
}

async function updateResource(type, body, user) {
  const db = getDb();
  const id = readNumber(body.id);
  if (!id) return jsonError('A valid record ID is required.');

  if (type === 'complaints') {
    if (user.role !== 'ADMIN') return jsonError('Only administrators can update complaints.', 403);
    const status = ['SUBMITTED','IN_REVIEW','RESOLVED','REJECTED'].includes(body.complaint_status) ? body.complaint_status : null;
    const note = readString(body.admin_note, 500) || null;
    if (!status) return jsonError('Choose a valid complaint status.');
    await db.execute('UPDATE Complaints SET complaint_status=?, admin_note=?, resolved_at=? WHERE complaint_id=?', [status, note, status === 'RESOLVED' ? new Date() : null, id]);
    await addAuditLog(user.user_id, 'COMPLAINT_STATUS_UPDATED', 'Complaints', id, { status });
    return Response.json({ message: 'Complaint updated.' });
  }

  if (type === 'verifications') {
    if (user.role !== 'ADMIN') return jsonError('Only administrators can review identity verification.', 403);
    const status = ['VERIFIED','REJECTED','PENDING'].includes(body.verification_status) ? body.verification_status : null;
    const note = readString(body.review_note, 500) || null;
    if (!status) return jsonError('Choose a valid verification status.');
    const adminId = await getProfileId('Admins', user.user_id, 'admin_id');
    await db.execute('UPDATE Identity_Verifications SET verification_status=?, review_note=?, reviewed_by_admin_id=?, verified_at=? WHERE verification_id=?', [status, note, adminId, status === 'VERIFIED' ? new Date() : null, id]);
    await addAuditLog(user.user_id, 'IDENTITY_VERIFICATION_REVIEWED', 'Identity_Verifications', id, { status });
    return Response.json({ message: 'Verification review saved.' });
  }

  if (type === 'properties') {
    if (user.role !== 'ADMIN') return jsonError('Only administrators can review property verification.', 403);
    const status = ['VERIFIED','REJECTED','PENDING'].includes(body.verification_status) ? body.verification_status : null;
    if (!status) return jsonError('Choose a valid property verification status.');
    const adminId = await getProfileId('Admins', user.user_id, 'admin_id');
    await db.execute('UPDATE Properties SET verification_status=?, verified_by_admin_id=? WHERE property_id=?', [status, adminId, id]);
    await addAuditLog(user.user_id, 'PROPERTY_VERIFICATION_REVIEWED', 'Properties', id, { status });
    return Response.json({ message: 'Property verification status updated.' });
  }

  if (type === 'payments') {
    if (user.role !== 'LANDLORD') return jsonError('Only landlords can update rent payment records.', 403);
    const status = ['PENDING','PAID','OVERDUE','CANCELLED'].includes(body.payment_status) ? body.payment_status : null;
    if (!status) return jsonError('Choose a valid payment status.');
    const [result] = await db.execute(`UPDATE Rent_Payments rp JOIN Tenancies t ON t.tenancy_id=rp.tenancy_id JOIN Units un ON un.unit_id=t.unit_id JOIN Property_Ownership po ON po.property_id=un.property_id JOIN Landlords l ON l.landlord_id=po.landlord_id SET rp.payment_status=?, rp.payment_date=CASE WHEN ?='PAID' THEN COALESCE(rp.payment_date, CURDATE()) ELSE rp.payment_date END WHERE rp.payment_id=? AND l.user_id=? AND po.ownership_end IS NULL`, [status, status, id, user.user_id]);
    if (!result.affectedRows) return jsonError('Payment record not found or not managed by your account.', 404);
    await addAuditLog(user.user_id, 'RENT_PAYMENT_STATUS_UPDATED', 'Rent_Payments', id, { status });
    return Response.json({ message: 'Rent payment status updated.' });
  }

  if (type === 'utility-bills') {
    if (user.role !== 'LANDLORD') return jsonError('Only landlords can update utility bill records.', 403);
    const status = ['UNPAID','PAID','OVERDUE'].includes(body.bill_status) ? body.bill_status : null;
    if (!status) return jsonError('Choose a valid bill status.');
    const [result] = await db.execute(`UPDATE Utility_Bills b JOIN Tenancies t ON t.tenancy_id=b.tenancy_id JOIN Units un ON un.unit_id=t.unit_id JOIN Property_Ownership po ON po.property_id=un.property_id JOIN Landlords l ON l.landlord_id=po.landlord_id SET b.bill_status=?, b.paid_at=CASE WHEN ?='PAID' THEN COALESCE(b.paid_at, CURDATE()) ELSE b.paid_at END WHERE b.bill_id=? AND l.user_id=? AND po.ownership_end IS NULL`, [status, status, id, user.user_id]);
    if (!result.affectedRows) return jsonError('Bill record not found or not managed by your account.', 404);
    await addAuditLog(user.user_id, 'UTILITY_BILL_STATUS_UPDATED', 'Utility_Bills', id, { status });
    return Response.json({ message: 'Utility bill status updated.' });
  }

  if (type === 'users') {
    if (user.role !== 'ADMIN') return jsonError('Only administrators can manage users.', 403);
    const active = body.is_active === true || body.is_active === 1 ? 1 : 0;
    if (id === Number(user.user_id)) return jsonError('You cannot deactivate your own account.');
    await db.execute('UPDATE Users SET is_active=? WHERE user_id=?', [active, id]);
    await addAuditLog(user.user_id, 'USER_STATUS_UPDATED', 'Users', id, { is_active: active });
    return Response.json({ message: 'User status updated.' });
  }

  if (type === 'tenancies') {
    if (user.role !== 'LANDLORD' && user.role !== 'ADMIN') return jsonError('Only landlords or administrators can update tenancy status.', 403);
    const status = ['ACTIVE','COMPLETED','CANCELLED','PENDING'].includes(body.tenancy_status) ? body.tenancy_status : null;
    if (!status) return jsonError('Choose a valid tenancy status.');
    const params = [status, body.end_date && isDate(body.end_date) ? body.end_date : (status === 'COMPLETED' ? new Date().toISOString().slice(0,10) : null), id];
    let sql = 'UPDATE Tenancies SET tenancy_status=?, end_date=? WHERE tenancy_id=?';
    if (user.role === 'LANDLORD') {
      sql = `UPDATE Tenancies t JOIN Units un ON un.unit_id=t.unit_id JOIN Property_Ownership po ON po.property_id=un.property_id JOIN Landlords l ON l.landlord_id=po.landlord_id SET t.tenancy_status=?, t.end_date=? WHERE t.tenancy_id=? AND l.user_id=? AND po.ownership_end IS NULL`;
      params.push(user.user_id);
    }
    const [result] = await db.execute(sql, params);
    if (!result.affectedRows) return jsonError('Tenancy not found or not managed by your account.', 404);
    const [unitRows] = await db.execute('SELECT unit_id FROM Tenancies WHERE tenancy_id=?', [id]);
    if (unitRows.length) {
      if (status === 'COMPLETED' || status === 'CANCELLED') {
        const [activeRows] = await db.execute("SELECT tenancy_id FROM Tenancies WHERE unit_id=? AND tenancy_id<>? AND tenancy_status IN ('PENDING','ACTIVE') LIMIT 1", [unitRows[0].unit_id, id]);
        if (!activeRows.length) await db.execute("UPDATE Units SET unit_status='AVAILABLE' WHERE unit_id=? AND unit_status='OCCUPIED'", [unitRows[0].unit_id]);
      } else if (status === 'ACTIVE') {
        await db.execute("UPDATE Units SET unit_status='OCCUPIED' WHERE unit_id=?", [unitRows[0].unit_id]);
      }
    }
    await addAuditLog(user.user_id, 'TENANCY_STATUS_UPDATED', 'Tenancies', id, { status });
    return Response.json({ message: 'Tenancy status updated.' });
  }

  return jsonError('This resource cannot be updated.', 400);
}

export async function GET(request) {
  const { user, response } = await requireUser();
  if (response) return response;
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  try {
    const rows = await listResource(type, user);
    if (rows === undefined) return jsonError('Unknown resource.', 404);
    if (rows === null) return jsonError('You do not have permission to view this resource.', 403);
    return Response.json({ data: rows });
  } catch (error) {
    console.error('Resource list error:', error);
    return jsonError('Could not load records. Check database schema and permissions.', 500);
  }
}

export async function POST(request) {
  const { user, response } = await requireUser();
  if (response) return response;
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  try { return await createResource(type, await request.json(), user); }
  catch (error) {
    console.error('Resource create error:', error);
    if (error.code === 'ER_DUP_ENTRY') return jsonError('A duplicate record already exists (for example, this rent month may already have been recorded).', 409);
    return jsonError('Could not save this record. Review the form and database setup.', 500);
  }
}

export async function PATCH(request) {
  const { user, response } = await requireUser();
  if (response) return response;
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  try { return await updateResource(type, await request.json(), user); }
  catch (error) {
    console.error('Resource update error:', error);
    return jsonError('Could not update this record.', 500);
  }
}
