import { BookOpen, Calculator, ClipboardList, FileJson } from 'lucide-react';
import { MainTab } from '../types/ndtk';

interface TopBarProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  onOpenPhraseConfig: () => void;
}

export function TopBar({ activeTab, onSelectTab, onOpenPhraseConfig }: TopBarProps) {
  const tabs: Array<{ id: MainTab; label: string; icon: typeof ClipboardList }> = [
    { id: 'creator', label: 'Kreator klikalny NDTK', icon: ClipboardList },
    { id: 'calculator', label: 'Kalkulator Lung-RADS v2022', icon: Calculator },
    { id: 'infographic', label: 'Infografika i instrukcja oceny', icon: BookOpen },
  ];

  return (
    <header className="h-13 shrink-0 bg-[#0E1420] border-b border-[#222D42] px-5 flex items-center justify-between gap-8">
      {/* Zone 1: Single-line Brand Wordmark */}
      <div className="text-[15px] font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0">
        NDTK · Lung-RADS v2022
      </div>

      {/* Zone 2: 3 Primary Navigation Tabs */}
      <nav className="flex items-center gap-1 overflow-x-auto" aria-label="Główna nawigacja">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`px-3.5 py-2 text-[13px] font-medium rounded-md flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                isActive
                  ? 'bg-[#192438] text-sky-300 border border-[#2B3D5E]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#141C2B] border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single Primary Utility Action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenPhraseConfig}
          className="px-3.5 py-1.5 text-[13px] font-medium rounded-md bg-[#162033] hover:bg-[#1D2B44] text-slate-200 border border-[#2A3955] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <FileJson className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span>Frazy JSON</span>
        </button>
      </div>
    </header>
  );
}
