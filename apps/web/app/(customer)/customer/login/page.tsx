'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayInput } from '@/components/ui/ClayInput';
import { ClayButton } from '@/components/ui/ClayButton';
import { customerLogin } from '@/lib/api';

export default function CustomerLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await customerLogin({ identifier, password });
      if (res?.data?.customer) {
        localStorage.setItem('bookify_customer_data', JSON.stringify(res.data.customer));
      }
      router.push('/customer/dashboard');
    } catch (err: any) {
      setError(err.message || 'Invalid Customer ID/Mobile or Password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bookify-cream flex items-center justify-center p-4">
      <ClayCard variant="raised" className="max-w-md w-full p-6 sm:p-10 space-y-6">
        <div className="text-center">
          <span className="text-[10px] font-black tracking-widest uppercase text-bookify-gold text-center block">
            SECURE ACCESS
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-bookify-maroon font-serif mt-1 text-center">
            Customer Portal Sign In
          </h1>
          <p className="text-xs text-stone-600 mt-1 text-center">
            Access your consignments, daily register, and download shipment slips.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold leading-relaxed text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <ClayInput
            label="Login ID, Customer ID, or 10-Digit Mobile *"
            placeholder="e.g. CHETAN-000001, BK-CUS-000001, or 9876543210"
            value={identifier}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setIdentifier(e.target.value)}
            required
          />

          <ClayInput
            label="Password *"
            placeholder="Enter your account password"
            type="password"
            value={password}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
            required
          />

          <div className="pt-2">
            <ClayButton variant="primary" size="lg" className="w-full" type="submit" isLoading={loading}>
              Sign In to Customer Dashboard
            </ClayButton>
          </div>

          <div className="border-t border-amber-200/80 pt-4 flex flex-col gap-2 text-center text-xs text-stone-600">
            <p>
              New customer?{' '}
              <Link href="/customer/register" className="font-bold text-bookify-maroon hover:underline">
                Register for an Account
              </Link>
            </p>
            <p className="text-stone-400">
              Need assistance? WhatsApp us at{' '}
              <a
                href="https://wa.me/919571612594"
                target="_blank"
                rel="noreferrer"
                className="font-bold text-emerald-700 hover:underline"
              >
                +91 9571612594
              </a>
            </p>
          </div>
        </form>
      </ClayCard>
    </div>
  );
}
