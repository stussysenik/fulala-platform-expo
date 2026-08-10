/**
 * Guest session identity.
 *
 * The guest path is unauthenticated (CANON law 10) — there is no login to order
 * at a table. What ties a device's cart to its order server-side is a random
 * session id, persisted in AsyncStorage so a killed app still finds its cart.
 * It is NOT a security principal; the server derives all money truth from the
 * menu at request time, so a forged id can only tamper with that device's own
 * active order.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

const SESSION_KEY = "fulala.guest.sessionId";

function makeId(): string {
  // 16 random bytes as hex — unique enough for a cart, and the id owns nothing
  // of value anyway. Self-contained: no Buffer dependency, which is not
  // guaranteed in the RN runtime.
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function getSessionId(): Promise<string> {
  const existing = await AsyncStorage.getItem(SESSION_KEY);
  if (existing) return existing;
  const id = makeId();
  await AsyncStorage.setItem(SESSION_KEY, id);
  return id;
}
