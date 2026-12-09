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
          (it: unknown): it is Record<string, unknown> =>
            it !== null &&
            typeof it === 'object' &&
            typeof (it as Record<string, unknown>).id === 'string' &&
            typeof (it as Record<string, unknown>).section === 'string' &&
            typeof (it as Record<string, unknown>).label === 'string' &&
            typeof (it as Record<string, unknown>).reportText === 'string'
        );
        if (!valid) {
          setFeedback({
            type: 'err',
            text: 'Nieprawidłowa struktura elementów w pliku JSON (wymagane pola: id, section, label, reportText).',
          });
          return;
        }
        onReplaceCatalog(items as unknown as CatalogItem[]);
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
      className="fixed inset-0 z-50 bg-slate-900/35 dark:bg-black/65 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Konfiguracja fraz zakładowych JSON"
    >
      <div className="w-full max-w-lg glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-900/10 dark:border-sky-200/12 flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-slate-50">
              Katalog fraz zakładowych (JSON / localStorage)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Aktualnie zapisano {catalog.length} klikalnych fraz w pamięci lokalnej przeglądarki.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-900/5 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-white/10 transition-colors"
            aria-label="Zamknij"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Możesz wyeksportować bieżący zestaw fraz (w tym własne modyfikacje z trybu „Edytuj
            ilość i treść”) do pliku JSON i wgrać go na wszystkich stanowiskach opisowych w
            zakładzie. Dane nie opuszczają komputera lekarza.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="px-4 py-2.5 rounded-xl glass-primary-btn font-semibold text-[13px] flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Eksportuj JSON</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl glass-btn font-medium text-[13px] flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4 text-sky-600 dark:text-sky-400" />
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

          <div className="pt-3 border-t border-slate-900/10 dark:border-sky-200/12 flex items-center justify-between">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="text-xs text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-300 flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Przywróć domyślne ({DEFAULT_CATALOG.length} fraz)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium rounded-xl glass-btn"
            >
              Zamknij
            </button>
          </div>

          {feedback && (
            <div
              className={`px-3.5 py-2.5 rounded-xl text-xs border ${
                feedback.type === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-500/10 border-rose-500/35 text-rose-800 dark:text-rose-200'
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
