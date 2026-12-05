const { createOtp, verifyOtp } = require('../../src/services/otp.service');

describe('otp service', () => {
  test('accepts the right code and counts wrong ones', () => {
    const { code, otp } = createOtp();
    expect(verifyOtp(otp, code === '111111' ? '222222' : '111111')).toBe(false);
    expect(otp.attempts).toBe(1);
    expect(verifyOtp(otp, code)).toBe(true);
  });

  test('blocks a new code within 60 seconds', () => {
    const { otp } = createOtp();
    expect(() => createOtp(otp)).toThrow(/wait/);
    expect(() => createOtp({ ...otp, sentAt: new Date(Date.now() - 61000) })).not.toThrow();
  });

  test('rejects expired codes and too many attempts', () => {
    const { code, otp } = createOtp();
    expect(() => verifyOtp({ ...otp, attempts: 5 }, code)).toThrow(/Too many/);
    expect(() => verifyOtp({ ...otp, expiresAt: new Date(Date.now() - 1) }, code)).toThrow(/expired/);
    expect(() => verifyOtp(undefined, code)).toThrow(/Invalid/);
  });
});
