import { useRef, useState } from 'react';

import { useAuth } from '@/context/auth';

interface LoginErrors {
  email?: string;
  password?: string;
}

export function useLoginViewModel() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submissionPending = useRef(false);

  async function submit(): Promise<boolean> {
    if (submissionPending.current) return false;
    setError(null);

    const nextErrors: LoginErrors = {};
    if (!email.trim()) nextErrors.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!password.trim()) nextErrors.password = 'Password is required.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return false;

    submissionPending.current = true;
    setIsSubmitting(true);
    try {
      await signIn(email.trim(), password);
      return true;
    } catch {
      setError('Unable to log in. Check your details and connection, then try again.');
      return false;
    } finally {
      submissionPending.current = false;
      setIsSubmitting(false);
    }
  }

  return {
    email, setEmail, password, setPassword, errors, error, isSubmitting, submit,
  };
}
