import { saveProfileName } from '../profileService';

function fakeClient(result: { data: unknown; error: unknown }) {
  const calls: { update?: unknown; eq?: unknown[] } = {};
  const query: Record<string, jest.Mock> = {
    update: jest.fn((values: unknown) => { calls.update = values; return query; }),
    eq: jest.fn((...args: unknown[]) => { calls.eq = args; return query; }),
    select: jest.fn(() => query),
    maybeSingle: jest.fn(async () => result),
  };
  const client = { from: jest.fn(() => query) } as never;
  return { client, calls, query };
}

describe('saveProfileName', () => {
  it('saves the trimmed name for the logged-in user and returns the updated profile', async () => {
    const { client, calls } = fakeClient({
      data: { id: 'user-1', full_name: 'Momen Walid', created_at: '2026-12-01T00:00:00Z' },
      error: null,
    });

    const profile = await saveProfileName(client, 'user-1', '  Momen   Walid ');

    expect(calls.update).toEqual({ full_name: 'Momen Walid' });
    expect(calls.eq).toEqual(['id', 'user-1']);
    expect(profile).toEqual({ id: 'user-1', fullName: 'Momen Walid', createdAt: '2026-12-01T00:00:00Z' });
  });

  it('rejects an invalid name without calling the database', async () => {
    const { client } = fakeClient({ data: null, error: null });
    await expect(saveProfileName(client, 'user-1', 'M')).rejects.toThrow('Full name must be at least 2 characters.');
    expect((client as unknown as { from: jest.Mock }).from).not.toHaveBeenCalled();
  });

  it('requires a logged-in user', async () => {
    const { client } = fakeClient({ data: null, error: null });
    await expect(saveProfileName(client, null, 'Momen Walid')).rejects.toThrow('You need to be logged in to update your profile.');
  });

  it('shows a friendly message when the database returns an error', async () => {
    const { client } = fakeClient({ data: null, error: { message: 'TypeError: Network request failed' } });
    await expect(saveProfileName(client, 'user-1', 'Momen Walid'))
      .rejects.toThrow('Unable to save your profile. Please check your connection and try again.');
  });

  it('reports a failure when no profile row was updated', async () => {
    const { client } = fakeClient({ data: null, error: null });
    await expect(saveProfileName(client, 'user-1', 'Momen Walid'))
      .rejects.toThrow('Your profile could not be updated. Please try again later.');
  });
});
