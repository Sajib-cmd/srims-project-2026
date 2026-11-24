import { clearSession, getCurrentUser, addAuditLog } from '@/lib/auth';

export async function POST() {
  const user = await getCurrentUser();
  if (user) await addAuditLog(user.user_id, 'USER_LOGOUT', 'Users', user.user_id);
  await clearSession();
  return Response.json({ message: 'Logged out.' });
}
