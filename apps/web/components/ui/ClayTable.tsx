import React from 'react';

interface ClayTableProps {
  headers: string[];
  children: React.ReactNode;
}

export const ClayTable: React.FC<ClayTableProps> = ({ headers, children }) => {
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-amber-200/80 shadow-clay-card bg-white">
      <table className="w-full text-center text-sm text-bookify-brown">
        <thead className="bg-bookify-cream text-bookify-maroon font-bold text-xs uppercase tracking-wider border-b border-amber-200">
          <tr>
            {headers.map((h, i) => (
              <th key={i} className="px-5 py-3.5 whitespace-nowrap text-center">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-amber-100">{children}</tbody>
      </table>
    </div>
  );
};

