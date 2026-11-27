const PBKDF2_ITERATIONS = 310000;
const SALT_BYTES = 16;
const IV_BYTES = 12;

// Convert an ArrayBuffer or Uint8Array to a Base64 string
export function bufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Convert a Base64 string back into a Uint8Array
export function base64ToBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// Derive a 256-bit AES-GCM CryptoKey from a master password and salt using PBKDF2
export async function deriveAesKey(masterPassword, saltBuffer) {
  const encoder = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    encoder.encode(masterPassword),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

// Encrypt a JSON-serializable object into a portable envelope
export async function encryptVaultData(dataObject, masterPassword) {
  const encoder = new TextEncoder();
  const salt = window.crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const iv = window.crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const key = await deriveAesKey(masterPassword, salt);

  const plaintext = encoder.encode(JSON.stringify(dataObject));
  const ciphertext = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    plaintext
  );

  return {
    version: 1,
    kdf: "PBKDF2-SHA256",
    iterations: PBKDF2_ITERATIONS,
    cipher: "AES-256-GCM",
    salt: bufferToBase64(salt),
    iv: bufferToBase64(iv),
    ciphertext: bufferToBase64(ciphertext),
    updatedAt: new Date().toISOString(),
  };
}

// Decrypt an encrypted vault envelope using the master password
export async function decryptVaultData(encryptedEnvelope, masterPassword) {
  const decoder = new TextDecoder();
  const salt = base64ToBuffer(encryptedEnvelope.salt);
  const iv = base64ToBuffer(encryptedEnvelope.iv);
  const ciphertext = base64ToBuffer(encryptedEnvelope.ciphertext);

  const key = await deriveAesKey(masterPassword, salt);

  const decryptedBuffer = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertext
  );

  return JSON.parse(decoder.decode(decryptedBuffer));
}

// Generate a cryptographically secure random password with unbiased selection
export function generateSecurePassword(options) {
  const { length = 18, upper = true, lower = true, numbers = true, symbols = true } = options;
  const charSets = {
    upper: "ABCDEFGHJKLMNPQRSTUVWXYZ",
    lower: "abcdefghijkmnopqrstuvwxyz",
    numbers: "23456789",
    symbols: "!@#$%^&*()-_=+[]{}|;:,.<>?",
  };

  let pool = "";
  const guaranteed = [];

  const getRandomInt = (max) => {
    const array = new Uint32Array(1);
    window.crypto.getRandomValues(array);
    return array[0] % max;
  };

  if (upper) {
    pool += charSets.upper;
    guaranteed.push(charSets.upper[getRandomInt(charSets.upper.length)]);
  }
  if (lower) {
    pool += charSets.lower;
    guaranteed.push(charSets.lower[getRandomInt(charSets.lower.length)]);
  }
  if (numbers) {
    pool += charSets.numbers;
    guaranteed.push(charSets.numbers[getRandomInt(charSets.numbers.length)]);
  }
  if (symbols) {
    pool += charSets.symbols;
    guaranteed.push(charSets.symbols[getRandomInt(charSets.symbols.length)]);
  }

  if (!pool) return "";

  const result = [...guaranteed];
  for (let i = result.length; i < length; i++) {
    result.push(pool[getRandomInt(pool.length)]);
  }

  // Fisher-Yates shuffle using CSPRNG
  for (let i = result.length - 1; i > 0; i--) {
    const j = getRandomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result.join("");
}

// Calculate approximate entropy in bits and return a strength key
export function evaluateStrength(password) {
  if (!password) return { score: 0, key: "empty", color: "bg-slate-400", bits: 0 };

  let poolSize = 0;
  if (/[a-z]/.test(password)) poolSize += 26;
  if (/[A-Z]/.test(password)) poolSize += 26;
  if (/[0-9]/.test(password)) poolSize += 10;
  if (/[^a-zA-Z0-9]/.test(password)) poolSize += 32;

  const bits = Math.round(password.length * Math.log2(poolSize || 1));

  if (bits < 40) return { score: 1, key: "weak", color: "bg-rose-500", bits };
  if (bits < 65) return { score: 2, key: "fair", color: "bg-amber-500", bits };
  if (bits < 90) return { score: 3, key: "strong", color: "bg-emerald-500", bits };
  return { score: 4, key: "veryStrong", color: "bg-cyan-500", bits };
}