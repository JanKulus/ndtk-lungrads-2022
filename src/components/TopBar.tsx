import { BookOpen, Calculator, ClipboardList, FileJson, Moon, Sun } from 'lucide-react';
import { MainTab } from '../types/ndtk';

export type ThemeMode = 'light' | 'dark';

interface TopBarProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  onOpenPhraseConfig: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function TopBar({
  activeTab,
  onSelectTab,
  onOpenPhraseConfig,
  theme,
  onToggleTheme,
}: TopBarProps) {
  const tabs: Array<{ id: MainTab; label: string; icon: typeof ClipboardList }> = [
    { id: 'creator', label: 'Kreator klikalny NDTK', icon: ClipboardList },
    { id: 'calculator', label: 'Kalkulator Lung-RADS v2022', icon: Calculator },
    { id: 'infographic', label: 'Infografika i instrukcja oceny', icon: BookOpen },
  ];

  return (
    <header className="h-14 shrink-0 glass-bar border-b px-5 flex items-center justify-between gap-6 z-20">
      {/* Zone 1: Lungs Emblem Logo + Brand Wordmark */}
      <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
        <span
          className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 via-sky-500 to-blue-600 dark:from-sky-400 dark:via-sky-500 dark:to-blue-700 flex items-center justify-center text-white shadow-sm ring-1 ring-white/40 dark:ring-sky-200/30"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 28 28"
            className="w-[21px] h-[21px]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Trachea & main bronchi */}
            <path
              d="M14 4.5V12.5M14 12.5L10.8 15.2M14 12.5L17.2 15.2"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Right anatomical lung (viewer left) */}
            <path
              d="M11.6 8.8C8.6 9.5 6.3 12.5 5.6 16.7C5.1 19.6 5.8 22.1 7.5 22.7C9.0 23.2 10.9 22.2 11.7 20.5C12.3 19.2 12.4 16.8 12.4 14.3C12.4 11.8 12.3 9.4 11.6 8.8Z"
              fill="currentColor"
              fillOpacity="0.22"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Left anatomical lung (viewer right) */}
            <path
              d="M16.4 8.8C19.4 9.5 21.7 12.5 22.4 16.7C22.9 19.6 22.2 22.1 20.5 22.7C19.0 23.2 17.1 22.2 16.3 20.5C15.7 19.2 15.6 16.8 15.6 14.3C15.6 11.8 15.7 9.4 16.4 8.8Z"
              fill="currentColor"
              fillOpacity="0.22"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          NDTK · Lung-RADS v2022
        </span>
      </div>

      {/* Zone 2: 3 Primary Navigation Tabs in Frosted Segmented Track */}
      <nav
        className="flex items-center gap-1 p-1 rounded-full glass-subcard overflow-x-auto"
        aria-label="Główna nawigacja"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`px-3.5 py-1.5 text-[13px] font-medium rounded-full flex items-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                isActive
                  ? 'bg-white text-sky-700 shadow-sm dark:bg-sky-500/20 dark:text-sky-200 dark:shadow-none border border-slate-900/10 dark:border-sky-400/40'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300/80 dark:hover:text-white border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Theme Switcher + Phrase Config */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Przełącz na tryb dzienny (jasny Glass)' : 'Przełącz na tryb nocny (Atlas Glass)'}
          aria-label={theme === 'dark' ? 'Włącz tryb dzienny' : 'Włącz tryb nocny'}
          className="px-3 py-1.5 text-[13px] font-medium rounded-full glass-btn flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="hidden sm:inline">Dzienny</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span className="hidden sm:inline">Nocny</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenPhraseConfig}
          className="px-3.5 py-1.5 text-[13px] font-medium rounded-full glass-btn flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <FileJson className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
          <span>Frazy JSON</span>
        </button>
      </div>
    </header>
  );
}
