import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { CatalogItem, CatalogSectionKey } from '../types/ndtk';

interface CatalogPickerProps {
  section: CatalogSectionKey;
  title: string;
  catalog: CatalogItem[];
  selectedIds: string[];
  onToggleItem: (id: string) => void;
  onUpdateCatalog: (updater: (prev: CatalogItem[]) => CatalogItem[]) => void;
  noteValue: string;
  onNoteChange: (val: string) => void;
  notePlaceholder: string;
}

export function CatalogPicker({
  section,
  title,
  catalog,
  selectedIds,
  onToggleItem,
  onUpdateCatalog,
  noteValue,
  onNoteChange,
  notePlaceholder,
}: CatalogPickerProps) {
  const [editMode, setEditMode] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newReportText, setNewReportText] = useState('');
  const [newTriggersS, setNewTriggersS] = useState(false);
  const [newTriggersCat0, setNewTriggersCat0] = useState(false);
  const [newSRec, setNewSRec] = useState('');

  const sectionItems = catalog.filter((item) => item.section === section);
  const selectedSet = new Set(selectedIds);

  const handleAddItem = () => {
    if (!newLabel.trim()) return;
    const id = `custom_${section}_${Date.now()}`;
    const item: CatalogItem = {
      id,
      section,
      label: newLabel.trim(),
      reportText: newReportText.trim() || newLabel.trim().toLowerCase(),
      triggersS: newTriggersS,
      triggersCat0: newTriggersCat0,
      sSummary: newTriggersS ? newLabel.trim().toLowerCase() : undefined,
      sRecommendation: newTriggersS
        ? newSRec.trim() || 'wskazana korelacja kliniczna i poszerzenie diagnostyki'
        : undefined,
    };
    onUpdateCatalog((prev) => [...prev, item]);
    setNewLabel('');
    setNewReportText('');
    setNewTriggersS(false);
    setNewTriggersCat0(false);
    setNewSRec('');
  };

  const handleFieldChange = (id: string, patch: Partial<CatalogItem>) => {
    onUpdateCatalog((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleDeleteItem = (id: string) => {
    onUpdateCatalog((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="pt-5 border-t border-[#1E293D] space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-[13px] font-semibold text-slate-200">{title}</h3>
          <p className="text-xs text-slate-400">
            Kliknij odchylenia do wstawienia w opisie ({sectionItems.length} pozycji w katalogu)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditMode((v) => !v)}
          className={`px-3 py-1.5 text-xs font-medium rounded-md border flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
            editMode
              ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
              : 'bg-[#141C2B] hover:bg-[#1B263B] border-[#26344D] text-slate-300'
          }`}
        >
          {editMode ? <X className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
          <span>{editMode ? 'Zakończ edycję' : 'Edytuj ilość i treść'}</span>
        </button>
      </div>

      {!editMode ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {sectionItems.map((item) => {
            const active = selectedSet.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onToggleItem(item.id)}
                className={`text-left px-3 py-2 rounded-md border text-[13px] transition-colors flex items-start justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'bg-[#192840] border-sky-500/70 text-slate-100'
                    : 'bg-[#111724] hover:bg-[#161F30] border-[#212C40] text-slate-300'
                }`}
              >
                <div className="flex items-start gap-2 min-w-0">
                  <span
                    className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                      active
                        ? 'bg-sky-500 border-sky-400 text-slate-950'
                        : 'bg-[#0C111B] border-[#30405E]'
                    }`}
                  >
                    {active && <Check className="w-3 h-3 stroke-[2.5]" />}
                  </span>
                  <span className="leading-snug">{item.label}</span>
                </div>
                {(item.triggersS || item.triggersCat0) && (
                  <span className="text-[11px] font-mono font-semibold shrink-0 whitespace-nowrap text-amber-300">
                    {item.triggersCat0 ? 'Kat.0' : ''}
                    {item.triggersCat0 && item.triggersS ? ' · ' : ''}
                    {item.triggersS ? 'Mod.S' : ''}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3 bg-[#0E1420] border border-[#24324B] rounded-md p-3.5">
          <div className="text-xs text-slate-400">
            Zmiany zapisują się automatycznie w przeglądarce (localStorage). Możesz je wyeksportować
            jako JSON w górnym pasku.
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {sectionItems.map((item) => (
              <div
                key={item.id}
                className="p-2.5 rounded bg-[#131B2A] border border-[#24314A] space-y-2"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={item.label}
                    onChange={(e) => handleFieldChange(item.id, { label: e.target.value })}
                    placeholder="Etykieta przycisku"
                    className="w-full px-2.5 py-1.5 text-xs rounded bg-[#0C111B] border border-[#283650] text-slate-100 focus:border-sky-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={item.reportText}
                    onChange={(e) => handleFieldChange(item.id, { reportText: e.target.value })}
                    placeholder="Treść wstawiana do opisu"
                    className="w-full px-2.5 py-1.5 text-xs rounded bg-[#0C111B] border border-[#283650] text-slate-100 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-4 text-xs text-slate-300">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.triggersS}
                        onChange={(e) =>
                          handleFieldChange(item.id, {
                            triggersS: e.target.checked,
                            sSummary: e.target.checked
                              ? item.sSummary || item.label.toLowerCase()
                              : undefined,
                            sRecommendation: e.target.checked
                              ? item.sRecommendation || 'wskazana korelacja kliniczna'
                              : undefined,
                          })
                        }
                        className="rounded border-[#334466] bg-[#0C111B] accent-amber-500"
                      />
                      <span>Modyfikator S</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(item.triggersCat0)}
                        onChange={(e) =>
                          handleFieldChange(item.id, { triggersCat0: e.target.checked })
                        }
                        className="rounded border-[#334466] bg-[#0C111B] accent-violet-500"
                      />
                      <span>Kat. 0</span>
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item.id)}
                    className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Usuń</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add new custom phrase */}
          <div className="pt-3 border-t border-[#222E44] space-y-2">
            <div className="text-xs font-medium text-sky-300">Dodaj nową frazę do tego działu</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="Nazwa skrócona (np. Torbiel grasicy)"
                className="w-full px-2.5 py-1.5 text-xs rounded bg-[#0C111B] border border-[#283650] text-slate-100 focus:border-sky-500 focus:outline-none"
              />
              <input
                type="text"
                value={newReportText}
                onChange={(e) => setNewReportText(e.target.value)}
                placeholder="Fraza w opisie (puste = kopia nazwy)"
                className="w-full px-2.5 py-1.5 text-xs rounded bg-[#0C111B] border border-[#283650] text-slate-100 focus:border-sky-500 focus:outline-none"
              />
            </div>
            {newTriggersS && (
              <input
                type="text"
                value={newSRec}
                onChange={(e) => setNewSRec(e.target.value)}
                placeholder="Zalecenie dla znaleziska S (np. wskazana konsultacja...)"
                className="w-full px-2.5 py-1.5 text-xs rounded bg-[#0C111B] border border-[#283650] text-slate-100 focus:border-sky-500 focus:outline-none"
              />
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-4 text-xs text-slate-300">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newTriggersS}
                    onChange={(e) => setNewTriggersS(e.target.checked)}
                    className="accent-amber-500"
                  />
                  <span>Oznacz jako Mod. S</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newTriggersCat0}
                    onChange={(e) => setNewTriggersCat0(e.target.checked)}
                    className="accent-violet-500"
                  />
                  <span>Oznacz jako Kat. 0</span>
                </label>
              </div>
              <button
                type="button"
                onClick={handleAddItem}
                disabled={!newLabel.trim()}
                className="px-3 py-1.5 text-xs font-semibold rounded bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-slate-950 flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Dodaj frazę</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contextual Note / Free-Text Field */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="block text-xs font-medium text-slate-300">
            Wpis ręczny / dodatkowe uwagi do tego działu
          </label>
          {noteValue.trim() && (
            <button
              type="button"
              onClick={() => onNoteChange('')}
              className="text-[11px] text-slate-400 hover:text-slate-200 transition-colors"
            >
              Wyczyść
            </button>
          )}
        </div>
        <textarea
          rows={2}
          value={noteValue}
          onChange={(e) => onNoteChange(e.target.value)}
          placeholder={notePlaceholder}
          className="w-full px-3 py-2 text-[13px] rounded-md bg-[#0D131F] border border-[#25334C] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none resize-y"
        />
      </div>
    </div>
  );
}
