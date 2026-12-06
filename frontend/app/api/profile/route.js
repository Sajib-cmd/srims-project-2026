import { getDb } from '@/lib/db';
import { requireUser, addAuditLog } from '@/lib/auth';
import { readString, jsonError, isDate } from '@/lib/http';

export const runtime = 'nodejs';

export async function GET() {
  const { user, response } = await requireUser();
  if (response) return response;
  try {
    const [users] = await getDb().execute('SELECT user_id, full_name, email, phone, role, created_at FROM Users WHERE user_id=? LIMIT 1', [user.user_id]);
    let profile = {};
    if (user.role === 'TENANT') {
      const [rows] = await getDb().execute('SELECT date_of_birth, present_address FROM Tenants WHERE user_id=? LIMIT 1', [user.user_id]);
      profile = rows[0] || {};
    }
    if (user.role === 'LANDLORD') {
      const [rows] = await getDb().execute('SELECT verification_status FROM Landlords WHERE user_id=? LIMIT 1', [user.user_id]);
      profile = rows[0] || {};
    }
    const [otpRows] = await getDb().execute("SELECT phone, status, verified_at FROM OTP_Challenges WHERE user_id=? ORDER BY created_at DESC LIMIT 1", [user.user_id]);
    const latestOtp = otpRows[0] && otpRows[0].phone === users[0].phone ? otpRows[0] : null;
    return Response.json({ user: { ...users[0], ...profile, phone_verification_status: latestOtp?.status || 'NOT_STARTED', phone_verified_at: latestOtp?.verified_at || null } });
  } catch (error) {
    console.error('Profile read error:', error);
    return jsonError('Could not load profile.', 500);
  }
}

export async function PATCH(request) {
  const { user, response } = await requireUser();
  if (response) return response;
  try {
    const body = await request.json();
    const fullName = readString(body.full_name, 150);
    const phone = readString(body.phone, 25) || null;
    if (!fullName) return jsonError('Full name is required.');
    const [oldRows] = await getDb().execute('SELECT phone FROM Users WHERE user_id=? LIMIT 1', [user.user_id]);
    await getDb().execute('UPDATE Users SET full_name=?, phone=? WHERE user_id=?', [fullName, phone, user.user_id]);
    if (oldRows[0]?.phone !== phone) {
      await getDb().execute("UPDATE OTP_Challenges SET status='EXPIRED' WHERE user_id=? AND status='PENDING'", [user.user_id]);
    }
    if (user.role === 'TENANT') {
      const dob = body.date_of_birth && isDate(body.date_of_birth) ? body.date_of_birth : null;
      const address = readString(body.present_address, 500) || null;
      await getDb().execute('UPDATE Tenants SET date_of_birth=?, present_address=? WHERE user_id=?', [dob, address, user.user_id]);
    }
    await addAuditLog(user.user_id, 'PROFILE_UPDATED', 'Users', user.user_id);
    return Response.json({ message: 'Profile updated.' });
  } catch (error) {
    console.error('Profile update error:', error);
    if (error.code === 'ER_DUP_ENTRY') return jsonError('This phone number is already associated with another account.', 409);
    return jsonError('Profile could not be updated.', 500);
  }
}
