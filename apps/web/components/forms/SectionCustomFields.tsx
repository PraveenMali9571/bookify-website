'use client';

import React, { useEffect, useRef } from 'react';
import { Plus, Trash2, Pencil } from 'lucide-react';

export interface BoxCustomField {
  id: string;
  name: string;
  value: string;
}

interface SectionCustomFieldsHeaderActionProps {
  fieldsCount: number;
  maxFields?: number;
  onAdd: () => void;
  isHi?: boolean;
}

/**
 * Top-Right Corner Action Button for Accordion Headers:
 * - Mobile: Larger unboxed '+' icon button (clearly visible, not inside a tight box)
 * - Laptop: '+ Add field' (or '+ फ़ील्ड जोड़ें') button with icon & text
 * - Disables when maxFields limit (default 5) is reached
 */
export function SectionCustomFieldsHeaderAction({
  fieldsCount,
  maxFields = 5,
  onAdd,
  isHi = false,
}: SectionCustomFieldsHeaderActionProps) {
  const isMaxReached = fieldsCount >= maxFields;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        if (!isMaxReached) {
          onAdd();
        }
      }}
      disabled={isMaxReached}
      className={`transition-all active:scale-95 flex items-center justify-center cursor-pointer ${
        isMaxReached
          ? 'opacity-30 cursor-not-allowed text-stone-400'
          : 'text-bookify-maroon hover:text-amber-800'
      }`}
      title={
        isMaxReached
          ? isHi
            ? `अधिकतम ${maxFields} फ़ील्ड की सीमा पूरी हुई`
            : `Maximum ${maxFields} fields reached`
          : isHi
          ? '+ फ़ील्ड जोड़ें'
          : '+ Add field'
      }
      aria-label="Add custom field"
    >
      {/* Mobile: Big visible '+' icon, unboxed (no tight border/box) for high visibility */}
      <span className="sm:hidden p-1 flex items-center justify-center">
        <Plus className="h-5 w-5 stroke-[2.5] text-bookify-maroon" />
      </span>

      {/* Laptop: '+ Add field' button with icon & text */}
      <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border bg-white border-amber-300 text-bookify-maroon hover:bg-amber-100/70 shadow-xs text-xs font-semibold">
        <Plus className="h-3.5 w-3.5 text-bookify-maroon shrink-0" />
        <span>{isHi ? '+ फ़ील्ड जोड़ें' : '+ Add field'}</span>
      </span>
    </button>
  );
}

interface SectionCustomFieldsListProps {
  fields: BoxCustomField[];
  maxFields?: number;
  onUpdateName: (id: string, name: string) => void;
  onUpdateValue: (id: string, value: string) => void;
  onRemove: (id: string) => void;
  isHi?: boolean;
}

/**
 * Custom Fields List inside an Accordion Box:
 * - Simple layout without extra outer card/box framing or top divider borders
 * - Field name: Editable text with a visible pen (Pencil) icon right next to it
 * - Below: Clean input value box
 * - Beside the box: Remove icon button (Trash2)
 * - Enforces max 5 fields per box and max 20 chars per value
 */
export function SectionCustomFieldsList({
  fields,
  maxFields = 5,
  onUpdateName,
  onUpdateValue,
  onRemove,
  isHi = false,
}: SectionCustomFieldsListProps) {
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const containerRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const prevCountRef = useRef<number>(fields?.length || 0);

  useEffect(() => {
    const currentCount = fields?.length || 0;
    if (currentCount > prevCountRef.current) {
      const newest = fields[currentCount - 1];
      if (newest) {
        requestAnimationFrame(() => {
          containerRefs.current[newest.id]?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
          inputRefs.current[newest.id]?.focus({ preventScroll: true });
        });
      }
    }
    prevCountRef.current = currentCount;
  }, [fields]);

  if (!fields || fields.length === 0) return null;

  return (
    <div className="mt-2 space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {fields.map((field) => {
          const isOverLimit = field.value.trim().length > 20;

          return (
            <div
              key={field.id}
              ref={(el) => {
                containerRefs.current[field.id] = el;
              }}
              className="space-y-1.5"
            >
              {/* Field Name with visible Pencil icon right next to it */}
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1 flex-1 max-w-[280px]">
                  <input
                    ref={(el) => {
                      inputRefs.current[field.id] = el;
                    }}
                    type="text"
                    value={field.name}
                    onChange={(e) => onUpdateName(field.id, e.target.value)}
                    placeholder={isHi ? 'फ़ील्ड का नाम लिखें...' : 'Field name...'}
                    className="text-xs font-bold text-stone-800 bg-transparent hover:bg-amber-100/60 focus:bg-white focus:ring-1 focus:ring-amber-400 focus:outline-none rounded px-1.5 py-0.5 border border-transparent hover:border-amber-300 transition-all cursor-text flex-1"
                  />
                  {/* Visible Edit pen icon button for both laptop and mobile */}
                  <button
                    type="button"
                    onClick={() => inputRefs.current[field.id]?.focus()}
                    className="p-1 rounded text-amber-800 hover:text-bookify-maroon hover:bg-amber-100/60 active:scale-95 transition-all cursor-pointer shrink-0"
                    title={isHi ? 'फ़ील्ड नाम बदलें' : 'Edit field name'}
                    aria-label="Edit field name"
                  >
                    <Pencil className="h-3.5 w-3.5 text-amber-800" />
                  </button>
                </div>

                <span
                  className={`text-[10px] font-mono shrink-0 ${
                    isOverLimit ? 'text-red-600 font-bold' : 'text-stone-400'
                  }`}
                >
                  {field.value.length}/20 {isHi ? 'अक्षर' : 'chars'}
                </span>
              </div>

              {/* Value Box with Remove Icon Beside It */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={field.value}
                  onChange={(e) => onUpdateValue(field.id, e.target.value)}
                  placeholder={isHi ? 'मान दर्ज करें (अधिकतम 20 अक्षर)' : 'Enter value (max 20 chars)'}
                  maxLength={20}
                  className={`flex-1 bg-white border rounded-xl px-3 py-2 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-1 shadow-xs transition-colors ${
                    isOverLimit
                      ? 'border-red-400 focus:ring-red-400 focus:border-red-400'
                      : 'border-amber-200/90 focus:ring-bookify-gold focus:border-bookify-gold'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => onRemove(field.id)}
                  className="p-2 rounded-xl text-stone-400 hover:text-red-600 hover:bg-red-50 active:scale-95 transition-all cursor-pointer shrink-0"
                  title={isHi ? 'फ़ील्ड हटाएँ' : 'Remove field'}
                  aria-label="Remove field"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
