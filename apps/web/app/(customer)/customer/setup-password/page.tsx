'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayInput } from '@/components/ui/ClayInput';
import { ClayButton } from '@/components/ui/ClayButton';
import { customerVerifyToken, customerSetupPassword } from '@/lib/api';

function PasswordSetupForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token') || '';

  const [verifying, setVerifying] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [tokenError, setTokenError] = useState('');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      setVerifying(false);
      setTokenError('Missing password setup token in the link. Please check your URL.');
      return;
    }

    customerVerifyToken(token)
      .then((res: any) => {
        setTokenValid(true);
        setCustomerName(res.data.fullName);
        setCustomerId(res.data.customerId || '');
      })
      .catch((err: any) => {
        setTokenError(err.message || 'Password setup link is invalid or has expired.');
      })
      .finally(() => setVerifying(false));
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);

    try {
      await customerSetupPassword({
        token,
        password,
        confirmPassword,
      });

      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Failed to configure password.');
    } finally {
      setSubmitting(false);
    }
  };

  if (verifying) {
    return (
      <div className="min-h-screen bg-bookify-cream flex items-center justify-center p-4">
        <ClayCard variant="raised" className="max-w-md w-full text-center p-8">
          <p className="text-xs font-semibold text-stone-600 animate-pulse">
            Verifying single-use setup link...
          </p>
        </ClayCard>
      </div>
    );
  }

  if (tokenError) {
    return (
      <div className="min-h-screen bg-bookify-cream flex items-center justify-center p-4">
        <ClayCard variant="raised" className="max-w-md w-full text-center py-10 px-6 space-y-4">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto text-xl font-bold">
            ✕
          </div>
          <h2 className="text-xl font-black text-bookify-maroon font-serif">Setup Link Invalid</h2>
          <p className="text-xs text-stone-600 leading-relaxed">{tokenError}</p>
          <div className="pt-2">
            <Link href="/customer/login">
              <ClayButton variant="primary" size="md">
                Go to Sign In
              </ClayButton>
            </Link>
          </div>
        </ClayCard>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-bookify-cream flex items-center justify-center p-4">
        <ClayCard variant="raised" className="max-w-md w-full text-center py-10 px-6 space-y-4">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-2xl font-bold border-2 border-emerald-300">
            ✓
          </div>
          <h2 className="text-2xl font-black text-bookify-maroon font-serif">Password Configured!</h2>
          <p className="text-xs text-stone-600 leading-relaxed">
            Your credentials have been securely activated. You can now sign in using your Customer ID (
            <strong className="text-bookify-maroon font-mono">{customerId}</strong>) or registered mobile number.
          </p>
          <div className="pt-2">
            <Link href="/customer/login">
              <ClayButton variant="primary" size="md" className="w-full">
                Proceed to Sign In
              </ClayButton>
            </Link>
          </div>
        </ClayCard>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bookify-cream flex items-center justify-center p-4">
      <ClayCard variant="raised" className="max-w-md w-full p-6 sm:p-8 space-y-6">
        <div className="text-center">
          <span className="text-[10px] font-black tracking-widest uppercase text-bookify-gold text-center block">
            CREDENTIAL SETUP
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-bookify-maroon font-serif mt-1 text-center">
            Create Your Password
          </h1>
          <p className="text-xs text-stone-600 mt-1 text-center">
            Welcome, <strong>{customerName}</strong>! Please choose a secure password to access your Bookify portal.
          </p>
          {customerId && (
            <div className="mt-2 text-xs bg-amber-50 p-2 rounded-lg border border-amber-200">
              Your Customer ID: <strong className="font-mono text-bookify-maroon">{customerId}</strong>
            </div>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <ClayInput
            label="New Password *"
            placeholder="Min 8 chars, uppercase, lowercase, number, symbol"
            type="password"
            value={password}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
            required
          />

          <ClayInput
            label="Confirm New Password *"
            placeholder="Re-enter your new password"
            type="password"
            value={confirmPassword}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConfirmPassword(e.target.value)}
            required
          />

          <p className="text-[11px] text-stone-500 leading-tight">
            Security requirements: Minimum 8 characters, at least one uppercase letter, one lowercase letter, one number, and one special character.
          </p>

          <ClayButton variant="primary" size="lg" className="w-full" type="submit" isLoading={submitting}>
            Activate Password & Complete Setup
          </ClayButton>
        </form>
      </ClayCard>
    </div>
  );
}

export default function CustomerSetupPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bookify-cream flex items-center justify-center">
          <p className="text-xs font-semibold text-stone-600 animate-pulse">Loading setup screen...</p>
        </div>
      }
    >
      <PasswordSetupForm />
    </Suspense>
  );
}
