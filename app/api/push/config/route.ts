import { isApiUser, requireApiUser } from "@/lib/api";
import { getVapidPublicKey, pushConfigured } from "@/lib/push";

/**
 * The only push value a browser may see: the VAPID *public* key, so it can
 * create a subscription. The private key never leaves the server.
 */
export async function GET() {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const publicKey = await getVapidPublicKey();
  return Response.json({ configured: await pushConfigured(), publicKey });
}
