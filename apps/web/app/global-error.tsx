'use client';

import React from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
      ? error
      : (error as any)?.message || 'A critical runtime error occurred.';

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          padding: '2rem',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          backgroundColor: '#FFF5E6',
          color: '#351B1B',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            maxWidth: '480px',
            width: '100%',
            backgroundColor: '#FFFFFF',
            borderRadius: '1.25rem',
            padding: '2rem',
            textAlign: 'center',
            boxShadow: '0 10px 25px -5px rgba(128, 0, 32, 0.15)',
            border: '2px solid #D6A84B',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              backgroundColor: '#FEE2E2',
              color: '#DC2626',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem',
              fontSize: '1.5rem',
            }}
          >
            ⚠️
          </div>
          <h2 style={{ color: '#800020', margin: '0 0 0.5rem', fontSize: '1.5rem' }}>
            Bookify Logistics Portal
          </h2>
          <p style={{ color: '#57534E', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
            An unexpected error occurred while loading the application.
          </p>
          <div
            style={{
              backgroundColor: '#FFFBF2',
              border: '1px solid #E6D2B8',
              borderRadius: '0.75rem',
              padding: '0.75rem',
              fontSize: '0.75rem',
              fontFamily: 'monospace',
              color: '#78350F',
              textAlign: 'left',
              marginBottom: '1.5rem',
              wordBreak: 'break-word',
            }}
          >
            {message}
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <button
              onClick={() => reset()}
              style={{
                backgroundColor: '#800020',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '9999px',
                padding: '0.625rem 1.5rem',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Try Again
            </button>
            <button
              onClick={() => window.location.reload()}
              style={{
                backgroundColor: 'transparent',
                color: '#351B1B',
                border: '1px solid #D6A84B',
                borderRadius: '9999px',
                padding: '0.625rem 1.5rem',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Reload
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
