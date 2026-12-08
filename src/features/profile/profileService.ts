import type { SupabaseClient } from '@supabase/supabase-js';

import { normalizeName, validateFullName } from '@/features/profile/profileValidation';
import type { Profile } from '@/models/Profile';

export async function saveProfileName(client: Pick<SupabaseClient, 'from'>, userId: string | null, fullName: string): Promise<Profile> {
  if (!userId) throw new Error('You need to be logged in to update your profile.');
  const validationError = validateFullName(fullName);
  if (validationError) throw new Error(validationError);

  const { data, error } = await client
    .from('profiles')
    .update({ full_name: normalizeName(fullName) })
    .eq('id', userId)
    .select('id, full_name, created_at')
    .maybeSingle();
  if (error) throw new Error('Unable to save your profile. Please check your connection and try again.');
  if (!data || data.id !== userId) throw new Error('Your profile could not be updated. Please try again later.');

  return { id: data.id, fullName: data.full_name, createdAt: data.created_at };
}
