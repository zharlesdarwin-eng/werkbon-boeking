import { createHmac, timingSafeEqual } from "node:crypto";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getTokenSecret(): string {
  const secret =
    process.env.BOOKING_TOKEN_SECRET ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!secret) {
    throw new Error(
      "BOOKING_TOKEN_SECRET is niet geconfigureerd voor het signeren van tokens.",
    );
  }

  return secret;
}

function computeSignature(bookingId: string, secret: string): string {
  return createHmac("sha256", secret)
    .update(`booking-manage:${bookingId}`)
    .digest("base64url");
}

export function signBookingManageToken(bookingId: string): string {
  const secret = getTokenSecret();
  const signature = computeSignature(bookingId, secret);
  return `${bookingId}.${signature}`;
}

export function verifyBookingManageToken(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [bookingId, providedSig] = parts;
  if (!bookingId || !providedSig || !UUID_REGEX.test(bookingId)) {
    return null;
  }

  const secret = getTokenSecret();
  const expectedSig = computeSignature(bookingId, secret);

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");

  if (providedBuf.length !== expectedBuf.length) {
    return null;
  }

  if (!timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  return bookingId;
}
