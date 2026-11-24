import bcrypt from 'bcryptjs';
import { getDb } from '@/lib/db';
import { requireUser, addAuditLog } from '@/lib/auth';
import { readString, jsonError } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(request) {
  const { user, response } = await requireUser();
  if (response) return response;
  try {
    const body = await request.json();
    const code = readString(body.code, 6);
    if (!/^\d{6}$/.test(code)) return jsonError('Enter the 6-digit OTP code.');
    const [rows] = await getDb().execute("SELECT otp_id, otp_hash, expires_at FROM OTP_Challenges WHERE user_id=? AND status='PENDING' ORDER BY created_at DESC LIMIT 1", [user.user_id]);
    if (!rows.length) return jsonError('No active OTP challenge was found. Request a new code first.', 404);
    const challenge = rows[0];
    if (new Date(challenge.expires_at).getTime() < Date.now()) {
      await getDb().execute("UPDATE OTP_Challenges SET status='EXPIRED' WHERE otp_id=?", [challenge.otp_id]);
      return jsonError('The OTP has expired. Request a new code.');
    }
    const valid = await bcrypt.compare(code, challenge.otp_hash);
    if (!valid) {
      await getDb().execute("UPDATE OTP_Challenges SET status='FAILED' WHERE otp_id=?", [challenge.otp_id]);
      await addAuditLog(user.user_id, 'OTP_CHALLENGE_FAILED', 'OTP_Challenges', challenge.otp_id);
      return jsonError('Incorrect OTP. Request a new code and try again.', 400);
    }
    await getDb().execute("UPDATE OTP_Challenges SET status='VERIFIED', verified_at=NOW() WHERE otp_id=?", [challenge.otp_id]);
    await addAuditLog(user.user_id, 'OTP_CHALLENGE_VERIFIED', 'OTP_Challenges', challenge.otp_id);
    return Response.json({ message: 'Phone OTP verification completed.' });
  } catch (error) {
    console.error('OTP verification error:', error);
    return jsonError('Could not verify OTP.', 500);
  }
}
