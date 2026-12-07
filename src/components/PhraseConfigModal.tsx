import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import { DEFAULT_CATALOG } from '../data/defaultCatalog';
import { CatalogItem } from '../types/ndtk';

interface PhraseConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  catalog: CatalogItem[];
  onReplaceCatalog: (items: CatalogItem[]) => void;
}

export function PhraseConfigModal({
  isOpen,
  onClose,
  catalog,
  onReplaceCatalog,
}: PhraseConfigModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleExport = () => {
    const payload = {
      schema: 'ndtk-lungrads2022-catalog-v1',
      exportedAt: new Date().toISOString(),
      itemCount: catalog.length,
      items: catalog,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ndtk-frazy-zakladowe-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'ok', text: `Wyeksportowano ${catalog.length} fraz do pliku JSON.` });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const items: unknown = Array.isArray(parsed) ? parsed : parsed?.items;
        if (!Array.isArray(items) || items.length === 0) {
          setFeedback({ type: 'err', text: 'Plik JSON nie zawiera poprawnej listy fraz.' });
          return;
        }
        const valid = items.every(
          (it: Record<string, unknown>) =>
            typeof it.id === 'string' &&
            typeof it.section === 'string' &&
            typeof it.label === 'string' &&
            typeof it.reportText === 'string'
        );
        if (!valid) {
          setFeedback({
            type: 'err',
            text: 'Nieprawidłowa struktura elementów w pliku JSON (wymagane pola: id, section, label, reportText).',
          });
          return;
        }
        onReplaceCatalog(items as CatalogItem[]);
        setFeedback({
          type: 'ok',
          text: `Wgrano ${items.length} fraz i zapisano lokalnie w przeglądarce.`,
        });
      } catch {
        setFeedback({ type: 'err', text: 'Błąd parsowania pliku JSON.' });
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleResetDefaults = () => {
    onReplaceCatalog(DEFAULT_CATALOG);
    setFeedback({
      type: 'ok',
      text: `Przywrócono domyślny katalog zakładowy (${DEFAULT_CATALOG.length} fraz).`,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Konfiguracja fraz zakładowych JSON"
    >
      <div className="w-full max-w-lg bg-[#121927] border border-[#28354E] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#222D42] flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-100">
              Katalog fraz zakładowych (JSON / localStorage)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Aktualnie zapisano {catalog.length} klikalnych fraz w pamięci lokalnej przeglądarki.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-100 hover:bg-[#1C263B]"
            aria-label="Zamknij"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-[13px] text-slate-300 leading-relaxed">
            Możesz wyeksportować bieżący zestaw fraz (w tym własne modyfikacje z trybu „Edytuj
            ilość i treść”) do pliku JSON i wgrać go na wszystkich stanowiskach opisowych w
            zakładzie. Dane nie opuszczają komputera lekarza.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="px-4 py-2.5 rounded-md bg-sky-600 hover:bg-sky-500 text-slate-950 font-semibold text-[13px] flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Eksportuj JSON</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2.5 rounded-md bg-[#1A2538] hover:bg-[#23324C] text-slate-100 border border-[#2F4160] font-medium text-[13px] flex items-center justify-center gap-2 transition-colors"
            >
              <Upload className="w-4 h-4 text-sky-400" />
              <span>Importuj JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>

          <div className="pt-3 border-t border-[#222D42] flex items-center justify-between">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="text-xs text-slate-400 hover:text-amber-300 flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Przywróć domyślne ({DEFAULT_CATALOG.length} fraz)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-[#1B2436] hover:bg-[#25324A] text-slate-200 border border-[#2A3852]"
            >
              Zamknij
            </button>
          </div>

          {feedback && (
            <div
              className={`px-3.5 py-2.5 rounded-md text-xs border ${
                feedback.type === 'ok'
                  ? 'bg-emerald-950/50 border-emerald-700/60 text-emerald-200'
                  : 'bg-rose-950/50 border-rose-700/60 text-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
