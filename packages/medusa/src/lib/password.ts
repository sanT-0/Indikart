// Matches Medusa's auth-emailpass provider hashing (scrypt-kdf, logN 15).
// Runtime is a default export object; the shipped .d.ts declares named exports.
export async function hashPassword(plain: string): Promise<string> {
  const Scrypt = ((await import("scrypt-kdf")) as any).default as {
    kdf(pass: string, params: { logN: number; r?: number; p?: number }): Promise<Uint8Array>
  }
  return Buffer.from(await Scrypt.kdf(plain, { logN: 15, r: 8, p: 1 })).toString("base64")
}
