import { Platform } from "react-native";

/**
 * Card emulation: the phone presents the fare token over NFC so the conductor can tap
 * it instead of scanning a QR code.
 *
 * The token carried here is the same signed string the QR shows — same ECDSA signature,
 * same five-minute expiry, same single-use nonce checked by the server. NFC only changes
 * how it travels, so nothing about the fare path changes.
 *
 * Android only. iOS does not allow third-party card emulation at all, which is why the
 * QR path is permanent rather than a fallback.
 */

export const HCE_SUPPORTED = Platform.OS === "android";

/** Loaded lazily so the web and iOS bundles never pull in the native module. */
type HceModule = typeof import("react-native-hce");
type Session = Awaited<ReturnType<HceModule["HCESession"]["getInstance"]>>;

let mod: HceModule | null = null;
let session: Session | null = null;

async function getSession(): Promise<Session | null> {
  if (!HCE_SUPPORTED) return null;
  try {
    if (!mod) mod = await import("react-native-hce");
    if (!session) session = await mod.HCESession.getInstance();
    return session;
  } catch {
    // No NFC hardware or the native module is missing (Expo Go, web). The QR on the same
    // screen still works, so this is not worth interrupting the passenger over.
    return null;
  }
}

/** Why the phone is or is not presenting: drives what the tap screen tells the passenger. */
export type NfcState = "ready" | "off" | "unsupported";

/**
 * Present `token` to any reader that taps this phone, replacing whatever was presented
 * before. Safe to call repeatedly — the app re-presents on every token rotation.
 *
 * Returns the state rather than a bare boolean, because "this phone has no NFC" and "NFC
 * is switched off" need different advice and both used to look like silence.
 */
export async function presentToken(token: string): Promise<NfcState> {
  if (!HCE_SUPPORTED) return "unsupported";
  const s = await getSession();
  if (!s || !mod) return "unsupported";
  try {
    const tag = new mod.NFCTagType4({
      type: mod.NFCTagType4NDEFContentType.Text,
      content: token,
      // A fare token is ours to issue. A reader that could rewrite the tag could park
      // someone else's credential on this phone.
      writable: false,
    });
    await s.setApplication(tag);
    await s.setEnabled(true);
    return "ready";
  } catch {
    // Hardware present but the OS refused — almost always NFC switched off in settings.
    return "off";
  }
}

/** Stop presenting. Called when the code is spent, expires, or the screen goes away. */
export async function stopPresenting(): Promise<void> {
  if (!session) return;
  try {
    await session.setEnabled(false);
  } catch {
    // Already down.
  }
}

/**
 * Fires when a reader has actually read the tag. The conductor's device is what settles
 * the fare, so this is only used to tell the passenger the tap landed.
 */
export async function onTagRead(handler: () => void): Promise<() => void> {
  const s = await getSession();
  if (!s || !mod) return () => {};
  try {
    return s.on(mod.HCESession.Events.HCE_STATE_READ, handler);
  } catch {
    return () => {};
  }
}
