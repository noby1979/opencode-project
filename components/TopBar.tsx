'use client';

import React from 'react';
import Image from 'next/image';
import { Sun, Moon } from 'lucide-react';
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
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand emblem + wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('calculator')}
          className="inline-flex items-center gap-2.5 text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-lg px-1 -ml-1"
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

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary workspace navigation"
          className="flex items-center gap-3.5 sm:gap-5 overflow-x-auto"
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
              className={`text-sm font-medium py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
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
            className="hidden md:inline-block text-sm font-medium py-1 border-b-2 border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            Reference
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-600" />
                <span>Dark Mode</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
