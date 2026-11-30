import React from 'react';
import Link from 'next/link';
import { ClayButton } from '../../../../components/ui/ClayButton';

export default function BlogNotFound() {
  return (
    <div className="text-center py-20 space-y-4 max-w-md mx-auto">
      <h2 className="text-2xl font-bold text-bookify-maroon">Article Not Found</h2>
      <p className="text-sm text-stone-600">The requested blog article could not be retrieved.</p>
      <Link href="/blogs">
        <ClayButton variant="primary" size="md">
          ← Back to Articles
        </ClayButton>
      </Link>
    </div>
  );
}
