export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 50;

const INVALID_NAME_CHARACTERS = /[0-9!@#$%^&*()_+=[\]{};:"\\|,<>/?~`]/;

export function normalizeName(value: string) {
  return value.trim().replace(/\s+/g, ' ');
}

export function validateFullName(value: string): string | null {
  const name = normalizeName(value);
  if (!name) return 'Full name is required.';
  if (name.length < NAME_MIN_LENGTH) return `Full name must be at least ${NAME_MIN_LENGTH} characters.`;
  if (name.length > NAME_MAX_LENGTH) return `Full name must be ${NAME_MAX_LENGTH} characters or fewer.`;
  if (INVALID_NAME_CHARACTERS.test(name)) return 'Full name can only contain letters, spaces, apostrophes, dots and hyphens.';
  return null;
}

export function formatMemberSince(createdAt: string | undefined | null) {
  if (!createdAt) return null;
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}
