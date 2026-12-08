import { useRef, useState } from 'react';

import { useAuth } from '@/context/auth';
import { formatMemberSince, normalizeName, validateFullName } from '@/features/profile/profileValidation';

export function useProfileViewModel() {
  const { user, profile, isProfileLoading, profileError, retryProfile, updateProfile } = useAuth();
  const metadataName = user?.user_metadata?.full_name;
  const fallbackName = typeof metadataName === 'string' && metadataName.trim() ? metadataName.trim() : '';
  const fullName = profile?.fullName?.trim() || fallbackName;

  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const savePending = useRef(false);

  const hasChanges = normalizeName(draftName) !== fullName;

  function startEditing() {
    setDraftName(fullName);
    setNameError(null);
    setSaveError(null);
    setSuccessMessage(null);
    setIsEditing(true);
  }

  function cancelEditing() {
    if (savePending.current) return;
    setIsEditing(false);
    setNameError(null);
    setSaveError(null);
  }

  function changeDraftName(value: string) {
    setDraftName(value);
    if (nameError) setNameError(validateFullName(value));
    setSaveError(null);
  }

  async function saveProfile() {
    if (savePending.current) return false;
    const validationError = validateFullName(draftName);
    setNameError(validationError);
    setSaveError(null);
    if (validationError) return false;
    if (!hasChanges) {
      setIsEditing(false);
      return true;
    }

    savePending.current = true;
    setIsSaving(true);
    try {
      await updateProfile(draftName);
      setIsEditing(false);
      setSuccessMessage('Your profile has been updated.');
      return true;
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Unable to save your profile. Please try again.');
      return false;
    } finally {
      savePending.current = false;
      setIsSaving(false);
    }
  }

  return {
    displayName: fullName || 'Your profile',
    email: user?.email ?? 'Email unavailable',
    memberSince: formatMemberSince(profile?.createdAt ?? user?.created_at),
    isProfileLoading,
    profileError,
    retryProfile,
    canEdit: !!profile && !isProfileLoading,
    isEditing,
    draftName,
    nameError,
    saveError,
    successMessage,
    isSaving,
    hasChanges,
    startEditing,
    cancelEditing,
    changeDraftName,
    saveProfile,
  };
}
