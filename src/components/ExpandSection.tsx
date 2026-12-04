import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface ExpandSectionProps {
  title: string;
  subtitle?: string;
  summaryText?: string;
  defaultOpen?: boolean;
  open?: boolean;
  onToggle?: (nextOpen: boolean) => void;
  testId?: string;
  children: React.ReactNode;
}

export const ExpandSection: React.FC<ExpandSectionProps> = ({
  title,
  subtitle,
  summaryText,
  defaultOpen = false,
  open,
  onToggle,
  testId,
  children,
}) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = open !== undefined ? open : internalOpen;

  const handleToggle = () => {
    const next = !isOpen;
    if (open === undefined) {
      setInternalOpen(next);
    }
    onToggle?.(next);
  };

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
      <button
        type="button"
        data-testid={testId}
        aria-expanded={isOpen}
        onClick={handleToggle}
        className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors"
      >
        <div className="min-w-0">
          <div className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
            {title}
          </div>
          {subtitle && (
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {subtitle}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {summaryText && (
            <span className="hidden sm:inline text-xs font-medium font-mono-num tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {summaryText}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
            <span>{isOpen ? 'কম দেখুন' : 'বিস্তারিত দেখুন'}</span>
            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </div>
      </button>

      {isOpen && (
        <div className="border-t border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          {children}
        </div>
      )}
    </section>
  );
};
