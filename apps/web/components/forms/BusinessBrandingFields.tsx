'use client';

import React, { useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { ClayInput } from '@/components/ui/ClayInput';
import { resolveApiAssetUrl } from '@/lib/api';

export interface BusinessLogoPayload {
  fileName: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  dataBase64: string;
  previewUrl: string;
}

interface BusinessBrandingFieldsProps {
  businessName: string;
  onBusinessNameChange: (val: string) => void;
  logoPreviewUrl?: string;
  onLogoSelected: (payload: BusinessLogoPayload) => void;
  onLogoCleared: () => void;
  isHi?: boolean;
  disabled?: boolean;
  compactMobileGrid?: boolean;
}

const ALLOWED_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_BYTES = 2 * 1024 * 1024;

export function BusinessBrandingFields({
  businessName,
  onBusinessNameChange,
  logoPreviewUrl,
  onLogoSelected,
  onLogoCleared,
  isHi = false,
  disabled = false,
  compactMobileGrid = false,
}: BusinessBrandingFieldsProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [logoError, setLogoError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLogoError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_MIMES.has(file.type)) {
      setLogoError(isHi ? 'केवल PNG, JPEG या WEBP छवि मान्य है।' : 'Only PNG, JPEG, or WEBP images are allowed.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setLogoError(isHi ? 'लोगो फ़ाइल 2 MB से कम होनी चाहिए।' : 'Logo file must be 2 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      onLogoSelected({
        fileName: file.name,
        mimeType: file.type as 'image/png' | 'image/jpeg' | 'image/webp',
        dataBase64: result,
        previewUrl: result,
      });
    };
    reader.readAsDataURL(file);
  };

  const resolvedSrc = logoPreviewUrl ? resolveApiAssetUrl(logoPreviewUrl) : '';

  return (
    <div
      className={
        compactMobileGrid
          ? 'grid grid-cols-2 sm:grid-cols-1 gap-2.5 sm:gap-3 items-start'
          : 'space-y-3'
      }
    >
      <ClayInput
        label={isHi ? 'व्यवसाय का नाम (वैकल्पिक)' : 'Business Name'}
        placeholder={isHi ? 'उदा. मेवाड़ हैंडीक्राफ्ट्स' : 'e.g. Mewar Handicrafts'}
        maxLength={120}
        value={businessName}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => onBusinessNameChange(e.target.value)}
        disabled={disabled}
      />

      <div className="w-full">
        <label
          className={
            compactMobileGrid
              ? 'block text-xs font-semibold text-bookify-brown mb-1.5 uppercase tracking-wider text-center sm:text-left'
              : 'text-xs font-bold text-bookify-brown block text-left mb-1.5'
          }
        >
          {isHi ? 'व्यवसाय लोगो (वैकल्पिक)' : compactMobileGrid ? 'Business Logo' : 'Business Logo ( PNG/JPG/WEBP, max 2 MB)'}
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="hidden"
            disabled={disabled}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white border border-amber-300 text-xs font-bold text-bookify-maroon hover:bg-amber-50 transition-colors cursor-pointer disabled:opacity-50 ${
              compactMobileGrid ? 'w-full sm:w-auto' : ''
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{resolvedSrc ? (isHi ? 'लोगो बदलें' : 'Replace Logo') : isHi ? 'लोगो अपलोड करें' : 'Upload Logo'}</span>
          </button>

          {resolvedSrc && (
            <div className="flex items-center gap-2 p-1.5 rounded-xl bg-white border border-amber-200">
              <img
                src={resolvedSrc}
                alt="Business Logo Preview"
                className="h-9 w-auto max-w-[100px] object-contain"
              />
              <button
                type="button"
                onClick={() => {
                  if (fileInputRef.current) fileInputRef.current.value = '';
                  onLogoCleared();
                }}
                disabled={disabled}
                className="p-1 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                title={isHi ? 'लोगो हटाएँ' : 'Remove logo'}
                aria-label="Remove logo"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {logoError && <p className="text-[11px] font-semibold text-red-600 text-left">{logoError}</p>}
      </div>
    </div>
  );
}
