export type CustomerIdentityInput = {
  userId?: unknown;
  email?: unknown;
  legacyCustomerId?: unknown;
  workspaceId?: unknown;
  orgId?: unknown;
};

export type CustomerIdentitySource = "auth_user" | "email_lead" | "unknown";

export type CustomerIdentityResolution = {
  canonical_customer_id: string;
  email: string;
  legacy_customer_id: string;
  source: CustomerIdentitySource;
  debug_meta: Record<string, unknown>;
};

const LIFECYCLE_NAMESPACE = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";
const LIFECYCLE_UUID_SUFFIX = "foundersnest-lifecycle";

function text(value: unknown, max = 500): string {
  return String(value ?? "").trim().slice(0, max);
}

function normalizeEmail(value: unknown): string {
  const normalized = text(value, 320).toLowerCase();
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized) ? normalized : "";
}

function uuidToBytes(uuid: string): number[] {
  const normalized = uuid.replace(/-/g, "").toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(normalized)) return [];
  const bytes: number[] = [];
  for (let index = 0; index < normalized.length; index += 2) {
    bytes.push(parseInt(normalized.slice(index, index + 2), 16));
  }
  return bytes;
}

function rotateLeft(value: number, bits: number): number {
  return ((value << bits) | (value >>> (32 - bits))) >>> 0;
}

function sha1(input: Uint8Array): Uint8Array {
  const messageLengthBits = input.length * 8;
  const paddedLength = (((input.length + 8) >> 6) + 1) * 64;
  const padded = new Uint8Array(paddedLength);
  padded.set(input);
  padded[input.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(
    paddedLength - 8,
    Math.floor(messageLengthBits / 0x100000000),
    false,
  );
  view.setUint32(paddedLength - 4, messageLengthBits >>> 0, false);

  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;
  let h4 = 0xc3d2e1f0;

  const words = new Uint32Array(80);
  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let index = 0; index < 16; index += 1) {
      words[index] = view.getUint32(offset + index * 4, false);
    }
    for (let index = 16; index < 80; index += 1) {
      words[index] = rotateLeft(
        words[index - 3] ^ words[index - 8] ^ words[index - 14] ^
          words[index - 16],
        1,
      );
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;

    for (let index = 0; index < 80; index += 1) {
      let f = 0;
      let k = 0;
      if (index < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (index < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (index < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }

      const temp = (rotateLeft(a, 5) + f + e + k + words[index]) >>> 0;
      e = d;
      d = c;
      c = rotateLeft(b, 30);
      b = a;
      a = temp;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
  }

  const digest = new Uint8Array(20);
  const digestView = new DataView(digest.buffer);
  [h0, h1, h2, h3, h4].forEach((word, index) =>
    digestView.setUint32(index * 4, word, false)
  );
  return digest;
}

function uuidV5(name: string, namespace = LIFECYCLE_NAMESPACE): string {
  const namespaceBytes = uuidToBytes(namespace);
  const nameBytes = new TextEncoder().encode(name);
  const input = new Uint8Array(namespaceBytes.length + nameBytes.length);
  input.set(namespaceBytes);
  input.set(nameBytes, namespaceBytes.length);

  const hash = sha1(input).slice(0, 16);
  hash[6] = (hash[6] & 0x0f) | 0x50;
  hash[8] = (hash[8] & 0x3f) | 0x80;

  const hex = Array.from(hash, (byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${
    hex.slice(16, 20)
  }-${hex.slice(20)}`;
}

export function resolveCustomerIdentity(
  input: CustomerIdentityInput,
): CustomerIdentityResolution {
  const userId = text(input.userId, 120);
  const email = normalizeEmail(input.email);
  const legacyCustomerId = text(input.legacyCustomerId, 320);
  const workspaceId = text(input.workspaceId, 120);
  const orgId = text(input.orgId, 120);

  if (userId) {
    return {
      canonical_customer_id: userId,
      email,
      legacy_customer_id: legacyCustomerId,
      source: "auth_user",
      debug_meta: {
        has_user_id: true,
        has_email: Boolean(email),
        has_legacy_customer_id: Boolean(legacyCustomerId),
        workspace_id: workspaceId || null,
        org_id: orgId || null,
      },
    };
  }

  if (email) {
    return {
      canonical_customer_id: uuidV5(`${email}${LIFECYCLE_UUID_SUFFIX}`),
      email,
      legacy_customer_id: legacyCustomerId,
      source: "email_lead",
      debug_meta: {
        has_user_id: false,
        has_email: true,
        has_legacy_customer_id: Boolean(legacyCustomerId),
        workspace_id: workspaceId || null,
        org_id: orgId || null,
      },
    };
  }

  return {
    canonical_customer_id: "",
    email: "",
    legacy_customer_id: legacyCustomerId,
    source: "unknown",
    debug_meta: {
      has_user_id: false,
      has_email: false,
      has_legacy_customer_id: Boolean(legacyCustomerId),
      workspace_id: workspaceId || null,
      org_id: orgId || null,
    },
  };
}
