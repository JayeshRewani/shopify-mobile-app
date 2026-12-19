import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export function hashSessionCookie(cookieHeader) {
  return createHash("sha256").update(cookieHeader).digest("hex");
}

export function issueMobileSessionToken(secret, claims) {
  const body = Buffer.from(JSON.stringify(claims), "utf8").toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyMobileSessionToken(
  secret,
  token,
  nowSec = Math.floor(Date.now() / 1000),
) {
  if (!token || !secret) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = createHmac("sha256", secret).update(body).digest("base64url");
  try {
    const left = Buffer.from(sig, "utf8");
    const right = Buffer.from(expected, "utf8");
    if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  } catch {
    return null;
  }
  try {
    const claims = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!claims.shopDomain || !claims.customerId) return null;
    if (typeof claims.exp === "number" && claims.exp < nowSec) return null;
    return {
      shopDomain: claims.shopDomain,
      customerId: claims.customerId,
      email: claims.email ?? null,
    };
  } catch {
    return null;
  }
}

// /account/orders/<token> links are hex order tokens, not customer ids, so they
// must never be used here: a leading digit would collide across customers.
export function parseCustomerIdFromAccountHtml(html) {
  const match =
    html.match(/"customerId"\s*:\s*"?(\d+)/) ||
    html.match(/"cid"\s*:\s*(\d+)/) ||
    html.match(/"customer"\s*:\s*\{\s*"id"\s*:\s*"?(\d+)/) ||
    html.match(/gid:\/\/shopify\/Customer\/(\d+)/);
  if (!match) return null;
  return `gid://shopify/Customer/${match[1]}`;
}

// A plain mailto: on the page is usually the store's contact address.
export function parseEmailFromAccountHtml(html) {
  const match =
    html.match(/"customer"\s*:\s*\{[^{}]*?"email"\s*:\s*"([^"]+@[^"]+)"/) ||
    html.match(/\bcustomer\s*:\s*"([^"\s]+@[^"\s]+)"/);
  return match ? match[1] : null;
}
