// Helpers for 4-digit user PINs. PINs are never stored in plaintext:
// they are only passed transiently to the set_user_pin RPC, which hashes them.

export const isValidPin = (pin?: string | null): pin is string =>
  typeof pin === 'string' && /^\d{4}$/.test(pin.trim());

// Random 4-digit PIN for admin-created / admin-reset accounts.
// Shown once to the admin (in the existing create/reset form field);
// the user must change it on first login (must_change_pin).
export const generateRandomPin = (): string => {
  for (let attempt = 0; attempt < 20; attempt++) {
    let value: number;
    try {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      value = buf[0] % 10000;
    } catch {
      value = Math.floor(Math.random() * 10000);
    }
    const pin = String(value).padStart(4, '0');
    // Avoid trivially guessable defaults.
    if (pin !== '1234' && pin !== '0000') return pin;
  }
  return String(Math.floor(1000 + Math.random() * 9000));
};
