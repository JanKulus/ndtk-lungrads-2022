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
    <div className="pt-5 border-t border-slate-900/10 dark:border-sky-200/12 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">{title}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Kliknij odchylenia do wstawienia w opisie ({sectionItems.length} pozycji w katalogu)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditMode((v) => !v)}
          className={`px-3 py-1.5 text-xs font-medium rounded-full flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
            editMode ? 'glass-btn-active' : 'glass-btn'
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
                className={`text-left px-3 py-2.5 rounded-xl text-[13px] transition-all flex items-start justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active ? 'glass-btn-active font-medium' : 'glass-btn'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className={`mt-0.5 w-4 h-4 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                      active
                        ? 'bg-sky-600 dark:bg-sky-400 border-sky-600 dark:border-sky-300 text-white dark:text-slate-950'
                        : 'bg-white/70 dark:bg-slate-950/60 border-slate-400/50 dark:border-sky-300/30'
                    }`}
                  >
                    {active && <Check className="w-3 h-3 stroke-[2.5]" />}
                  </span>
                  <span className="leading-snug text-slate-800 dark:text-slate-100">{item.label}</span>
                </div>
                {(item.triggersS || item.triggersCat0) && (
                  <span className="text-[11px] font-mono font-semibold shrink-0 whitespace-nowrap text-amber-600 dark:text-amber-300">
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
        <div className="space-y-3 glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Zmiany zapisują się automatycznie w przeglądarce (localStorage). Możesz je wyeksportować
            jako JSON w górnym pasku.
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {sectionItems.map((item) => (
              <div
                key={item.id}
                className="p-2.5 rounded-xl glass-subcard space-y-2"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={item.label}
                    onChange={(e) => handleFieldChange(item.id, { label: e.target.value })}
                    placeholder="Etykieta przycisku"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                  />
                  <input
                    type="text"
                    value={item.reportText}
                    onChange={(e) => handleFieldChange(item.id, { reportText: e.target.value })}
                    placeholder="Treść wstawiana do opisu"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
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
                        className="rounded accent-amber-500"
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
                        className="rounded accent-violet-500"
                      />
                      <span>Kat. 0</span>
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item.id)}
                    className="text-xs text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Usuń</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add new custom phrase */}
          <div className="pt-3 border-t border-slate-900/10 dark:border-sky-200/12 space-y-2">
            <div className="text-xs font-semibold text-sky-700 dark:text-sky-300">
              Dodaj nową frazę do tego działu
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="Nazwa skrócona (np. Torbiel grasicy)"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
              />
              <input
                type="text"
                value={newReportText}
                onChange={(e) => setNewReportText(e.target.value)}
                placeholder="Fraza w opisie (puste = kopia nazwy)"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
              />
            </div>
            {newTriggersS && (
              <input
                type="text"
                value={newSRec}
                onChange={(e) => setNewSRec(e.target.value)}
                placeholder="Zalecenie dla znaleziska S (np. wskazana konsultacja...)"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
              />
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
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
                className="px-3.5 py-1.5 text-xs font-semibold rounded-xl glass-primary-btn disabled:opacity-40 flex items-center gap-1.5"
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
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Wpis ręczny / dodatkowe uwagi do tego działu
          </label>
          {noteValue.trim() && (
            <button
              type="button"
              onClick={() => onNoteChange('')}
              className="text-[11px] text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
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
          className="w-full px-3 py-2 text-[13px] rounded-xl glass-input resize-y"
        />
      </div>
    </div>
  );
}
