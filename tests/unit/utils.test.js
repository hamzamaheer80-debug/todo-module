const { generateOtp, hashOtp, compareOtp } = require('../../src/utils/otp');
const { paginate, pageMeta, escapeRegex } = require('../../src/utils/pagination');
const { clean } = require('../../src/middlewares/sanitize');

describe('otp utils', () => {
  test('generates 6 digit codes', () => {
    for (let i = 0; i < 20; i++) expect(generateOtp()).toMatch(/^\d{6}$/);
  });

  test('compares codes against their hash', () => {
    const hash = hashOtp('123456');
    expect(compareOtp('123456', hash)).toBe(true);
    expect(compareOtp('654321', hash)).toBe(false);
  });
});

describe('pagination', () => {
  test('uses defaults and limits', () => {
    expect(paginate({})).toEqual({ page: 1, limit: 10, skip: 0 });
    expect(paginate({ page: 3, limit: 500 })).toEqual({ page: 3, limit: 100, skip: 200 });
    expect(pageMeta({ page: 1, limit: 10 }, 25).totalPages).toBe(3);
    expect(escapeRegex('a.b*')).toBe('a\\.b\\*');
  });
});

describe('sanitize', () => {
  test('removes mongo operators from input', () => {
    expect(clean({ email: { $ne: null }, 'a.b': 1, list: [{ $gt: 1, ok: 2 }] })).toEqual({ email: {}, list: [{ ok: 2 }] });
  });
});
