import { formatMemberSince, normalizeName, validateFullName } from '../profileValidation';

describe('validateFullName', () => {
  it('accepts normal names, including Arabic names and hyphens', () => {
    expect(validateFullName('Momen Walid')).toBeNull();
    expect(validateFullName('مؤمن وليد')).toBeNull();
    expect(validateFullName("Anne-Marie O'Neil")).toBeNull();
  });

  it('requires a name', () => {
    expect(validateFullName('')).toBe('Full name is required.');
    expect(validateFullName('    ')).toBe('Full name is required.');
  });

  it('rejects names that are too short or too long', () => {
    expect(validateFullName('M')).toBe('Full name must be at least 2 characters.');
    expect(validateFullName('a'.repeat(51))).toBe('Full name must be 50 characters or fewer.');
    expect(validateFullName('a'.repeat(50))).toBeNull();
  });

  it('rejects digits and symbols', () => {
    const message = 'Full name can only contain letters, spaces, apostrophes, dots and hyphens.';
    expect(validateFullName('Momen123')).toBe(message);
    expect(validateFullName('momen@mail.com')).toBe(message);
  });
});

describe('normalizeName', () => {
  it('trims the name and joins repeated spaces', () => {
    expect(normalizeName('  Momen    Walid  ')).toBe('Momen Walid');
  });
});

describe('formatMemberSince', () => {
  it('formats the join date and ignores missing or invalid dates', () => {
    expect(formatMemberSince('2026-12-08T10:00:00Z')).toBe('8 December 2026');
    expect(formatMemberSince(null)).toBeNull();
    expect(formatMemberSince('not a date')).toBeNull();
  });
});
