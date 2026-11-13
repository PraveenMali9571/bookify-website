'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ClayCard } from '../../../components/ui/ClayCard';
import { ClayInput } from '../../../components/ui/ClayInput';
import { ClayButton } from '../../../components/ui/ClayButton';
import { adminLogin } from '../../../lib/api';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const res = await adminLogin({ email, pass: password });
      const { token, user } = res.data;

      // Store auth session
      localStorage.setItem('bookify_admin_token', token);
      localStorage.setItem('bookify_admin_user', JSON.stringify(user));

      router.push('/admin');
    } catch (err: any) {
      setError(err.message || 'Invalid credentials. Please verify your administrative email and password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <ClayCard variant="raised" className="w-full max-w-md p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-bookify-maroon text-bookify-gold flex items-center justify-center text-2xl font-black mx-auto shadow-clay-card border-2 border-bookify-gold">
            B
          </div>
          <h2 className="text-2xl font-black text-bookify-maroon tracking-tight font-serif">
            BOOKIFY ADMIN CONSOLE
          </h2>
          <p className="text-xs text-stone-500 uppercase tracking-wider font-semibold">
            Authorized Operations & Staff Access Only
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-100 border border-red-300 text-red-800 text-xs font-semibold">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <ClayInput
            label="Staff Email Address"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@bookify.in"
          />

          <ClayInput
            label="Staff Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
          />

          <div className="pt-2">
            <ClayButton
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              isLoading={isLoading}
            >
              Sign In to Console
            </ClayButton>
          </div>
        </form>

        <div className="text-center pt-2 border-t border-amber-200">
          <p className="text-xs text-stone-400">
            Internal Logistics System • Udaipur Operations Desk
          </p>
        </div>
      </ClayCard>
    </div>
  );
}

