'use client';

import React from 'react';
import Image from 'next/image';
import { Sun, Moon, BookOpen } from 'lucide-react';
import type { WorkspaceTab } from '@/lib/types';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onOpenReference: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export default function TopBar({
  activeTab,
  onSelectTab,
  onOpenReference,
  isDark,
  onToggleTheme,
}: TopBarProps) {
  return (
    <header className="w-full border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0F141D]/95 backdrop-blur-sm">
      <div className="max-w-[1400px] mx-auto px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3 lg:gap-6">
        {/* Zone 1: Single-element brand emblem + wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('calculator')}
          className="inline-flex items-center gap-2.5 min-h-[44px] lg:min-h-0 text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-lg px-1 -ml-1"
        >
          <span className="w-8 h-8 rounded-lg overflow-hidden bg-[#141A24] border border-slate-200 dark:border-slate-700 shrink-0">
            <Image
              src="/lion-logo.jpg"
              alt="Calibra lion logo"
              width={32}
              height={32}
              priority
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top scale-125"
            />
          </span>
          <span>Calibra</span>
        </button>

        {/* Zone 2: Concise single-line navigation links (desktop lg+) */}
        <nav
          aria-label="Primary workspace navigation"
          className="hidden lg:flex items-center gap-3 xl:gap-5 min-w-0 overflow-x-auto no-scrollbar"
        >
          {(
            [
              { id: 'calculator', label: 'Calculator' },
              { id: 'arithmetic', label: 'Arithmetic' },
              { id: 'algebra', label: 'Algebra' },
              { id: 'geometry', label: 'Geometry' },
              { id: 'programmer', label: 'Programming' },
              { id: 'advanced', label: 'Advanced' },
              { id: 'calculus', label: 'Calculus' },
              { id: 'statistics', label: 'Statistics' },
              { id: 'converter', label: 'Converter' },
              { id: 'grapher', label: 'Grapher' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`text-[13px] xl:text-sm font-medium py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                activeTab === item.id
                  ? 'border-amber-600 dark:border-amber-500 text-slate-900 dark:text-slate-100'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}

          <button
            type="button"
            onClick={onOpenReference}
            className="text-[13px] xl:text-sm font-medium py-1 border-b-2 border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            Reference
          </button>
        </nav>

        {/* Zone 3: Mobile/Tablet Reference shortcut + Theme Toggle */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenReference}
            aria-label="Open constants, functions, and shortcuts reference"
            className="lg:hidden inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 sm:px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span className="sm:hidden">Ref</span>
            <span className="hidden sm:inline">Reference</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            {isDark ? (
              <>
                <Sun className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-amber-400" />
                <span className="hidden sm:inline lg:hidden xl:inline">Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-slate-600" />
                <span className="hidden sm:inline lg:hidden xl:inline">Dark Mode</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
