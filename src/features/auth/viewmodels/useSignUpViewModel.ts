import { useRef, useState } from 'react';

import { useAuth } from '@/context/auth';

interface SignUpErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

type SignUpResult = 'authenticated' | 'confirmation-required';

export function useSignUpViewModel() {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<SignUpErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<SignUpResult | null>(null);
  const submissionPending = useRef(false);

  async function submit(): Promise<SignUpResult | null> {
    if (submissionPending.current) return null;
    setError(null);
    setResult(null);

    const nextErrors: SignUpErrors = {};
    if (!name.trim()) nextErrors.name = 'Name is required.';
    if (!email.trim()) nextErrors.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!password.trim()) nextErrors.password = 'Password is required.';
    else if (password.length < 6) nextErrors.password = 'Password must contain at least six characters.';
    if (!confirmPassword.trim()) nextErrors.confirmPassword = 'Please confirm your password.';
    else if (password !== confirmPassword) nextErrors.confirmPassword = 'Passwords must match.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return null;

    submissionPending.current = true;
    setIsSubmitting(true);
    try {
      const session = await signUp(name.trim(), email.trim(), password);
      const nextResult: SignUpResult = session ? 'authenticated' : 'confirmation-required';
      setResult(nextResult);
      return nextResult;
    } catch {
      setError('Unable to sign up. Check your details and connection, then try again.');
      return null;
    } finally {
      submissionPending.current = false;
      setIsSubmitting(false);
    }
  }

  return {
    name, setName, email, setEmail, password, setPassword,
    confirmPassword, setConfirmPassword, errors, error, isSubmitting, result, submit,
  };
}
