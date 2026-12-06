import { randomInt } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getDb } from '@/lib/db';
import { requireUser, addAuditLog } from '@/lib/auth';
import { jsonError } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST() {
  const { user, response } = await requireUser();
  if (response) return response;
  // Development-only console delivery is provided for academic demonstrations.
  // A production SMS gateway must be integrated before enabling live OTP requests.
  if (process.env.NODE_ENV === 'production') {
    return jsonError('SMS delivery is not configured. Connect an approved SMS provider before enabling production OTP.', 503);
  }
  try {
    const [rows] = await getDb().execute('SELECT phone FROM Users WHERE user_id=? LIMIT 1', [user.user_id]);
    const phone = rows[0]?.phone;
    if (!phone) return jsonError('Save a phone number in your profile before requesting an OTP.');
    await getDb().execute("UPDATE OTP_Challenges SET status='EXPIRED' WHERE user_id=? AND status='PENDING'", [user.user_id]);
    const code = String(randomInt(100000, 1000000));
    const otpHash = await bcrypt.hash(code, 10);
    await getDb().execute('INSERT INTO OTP_Challenges (user_id, phone, otp_hash, expires_at) VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))', [user.user_id, phone, otpHash]);
    console.info(`[SRIMS DEMO OTP] User ${user.user_id} / ${phone}: ${code} (valid for 5 minutes)`);
    await addAuditLog(user.user_id, 'OTP_CHALLENGE_CREATED', 'OTP_Challenges');
    return Response.json({ message: 'Demo OTP generated. Check the server terminal; it is not sent by SMS in this development build.' });
  } catch (error) {
    console.error('OTP request error:', error);
    return jsonError('Could not create an OTP challenge.', 500);
  }
}
