import { CatalogItem, LymphNodeState, ReportState, ThyroidState } from '../../types/ndtk';
import { CatalogPicker } from '../CatalogPicker';

interface Step4MediastinumProps {
  state: ReportState;
  catalog: CatalogItem[];
  onChangeState: (updater: (prev: ReportState) => ReportState) => void;
  onToggleCatalogItem: (id: string) => void;
  onUpdateCatalog: (updater: (prev: CatalogItem[]) => CatalogItem[]) => void;
}

export function Step4Mediastinum({
  state,
  catalog,
  onChangeState,
  onToggleCatalogItem,
  onUpdateCatalog,
}: Step4MediastinumProps) {
  const showNodeDetails =
    state.lymphNodes === 'enlarged_isolated' || state.lymphNodes === 'enlarged_with_nodule';

  return (
    <div className="space-y-5">
      {/* Lymph Nodes */}
      <div className="p-4 rounded-2xl glass-card space-y-3.5">
        <div>
          <h3 className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
            Węzły chłonne śródpiersia i wnęk
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Powiększone węzły ≥15 mm (oś krótka): izolowane -&gt; Modyfikator S; współistniejące z
            guzkiem ≥Kat. 3 -&gt; eskalacja do Kat. 4X (NIE Modyfikator S).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {(
            [
              { id: 'normal', label: 'Niepowiększone (norma)' },
              { id: 'small_calcified', label: 'Drobne, uwapnione (pozapalne)' },
              { id: 'enlarged_isolated', label: 'Powiększone ≥15 mm izolowane -> Mod. S' },
              {
                id: 'enlarged_with_nodule',
                label: 'Powiększone ≥15 mm przy guzku ≥Kat. 3 -> Kat. 4X (bez S)',
              },
            ] as Array<{ id: LymphNodeState; label: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeState((prev) => ({ ...prev, lymphNodes: opt.id }))}
              className={`px-3 py-2.5 rounded-xl text-left text-xs font-medium transition-all ${
                state.lymphNodes === opt.id
                  ? opt.id === 'enlarged_with_nodule'
                    ? 'bg-rose-500/15 border border-rose-500/60 text-rose-800 dark:text-rose-200 font-semibold'
                    : opt.id === 'enlarged_isolated'
                    ? 'bg-amber-500/15 border border-amber-500/60 text-amber-800 dark:text-amber-200 font-semibold'
                    : 'glass-btn-active font-semibold'
                  : 'glass-btn'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {showNodeDetails && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <label className="block text-xs text-slate-500 dark:text-slate-400">
                Stacja węzłowa (np. 4R, 7, 10R)
              </label>
              <input
                type="text"
                value={state.lymphNodeStation}
                onChange={(e) =>
                  onChangeState((prev) => ({ ...prev, lymphNodeStation: e.target.value }))
                }
                placeholder="np. 4R, 7"
                className="w-full px-3 py-1.5 text-xs font-mono rounded-xl glass-input"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-500 dark:text-slate-400">
                Oś krótka (mm)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={state.lymphNodeShortAxisMm}
                onChange={(e) =>
                  onChangeState((prev) => ({ ...prev, lymphNodeShortAxisMm: e.target.value }))
                }
                placeholder="np. 18"
                className="w-full px-3 py-1.5 text-xs font-mono tabular-nums rounded-xl glass-input"
              />
            </div>
          </div>
        )}
      </div>

      {/* Mediastinal Mass & Thyroid */}
      <div className="p-4 rounded-2xl glass-card space-y-4">
        <div className="space-y-2">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={state.mediastinalMass}
              onChange={(e) =>
                onChangeState((prev) => ({ ...prev, mediastinalMass: e.target.checked }))
              }
              className="accent-amber-500"
            />
            <span className="text-[13px] font-medium text-slate-800 dark:text-slate-100">
              Guz / zmiana ogniskowa śródpiersia{' '}
              <span className="font-mono text-xs text-amber-600 dark:text-amber-300">-&gt; Mod. S</span>
            </span>
          </label>
          {state.mediastinalMass && (
            <input
              type="text"
              value={state.mediastinalMassDetail}
              onChange={(e) =>
                onChangeState((prev) => ({ ...prev, mediastinalMassDetail: e.target.value }))
              }
              placeholder="Lokalizacja i wymiar (np. śródpiersie przednie, 38 × 26 mm)"
              className="w-full px-3 py-1.5 text-xs rounded-xl glass-input"
            />
          )}
        </div>

        <div className="pt-3 border-t border-slate-900/10 dark:border-sky-200/12 space-y-2.5">
          <div className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
            Tarczyca (w objętym zakresie badania)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                { id: 'normal', label: 'Bez zmian (norma)' },
                { id: 'under_15', label: 'Zmiana <15 mm (bez S)' },
                { id: 'over_15', label: 'Zmiana ≥15 mm -> Mod. S' },
              ] as Array<{ id: ThyroidState; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeState((prev) => ({ ...prev, thyroid: opt.id }))}
                className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  state.thyroid === opt.id
                    ? opt.id === 'over_15'
                      ? 'bg-amber-500/15 border border-amber-500/60 text-amber-800 dark:text-amber-200 font-semibold'
                      : 'glass-btn-active font-semibold'
                    : 'glass-btn'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {state.thyroid !== 'normal' && (
            <input
              type="text"
              value={state.thyroidDetail}
              onChange={(e) =>
                onChangeState((prev) => ({ ...prev, thyroidDetail: e.target.value }))
              }
              placeholder="Szczegóły (np. płat prawy, śr. 19 mm)"
              className="w-full px-3 py-1.5 text-xs rounded-xl glass-input"
            />
          )}
        </div>
      </div>

      {/* Editable Catalog & Contextual Notes */}
      <CatalogPicker
        section="mediastinum"
        title="Dodatkowe zmiany śródpiersia, przełyku i tarczycy"
        catalog={catalog}
        selectedIds={state.selectedCatalogIds}
        onToggleItem={onToggleCatalogItem}
        onUpdateCatalog={onUpdateCatalog}
        noteValue={state.sectionNotes.mediastinum}
        onNoteChange={(val) =>
          onChangeState((prev) => ({
            ...prev,
            sectionNotes: { ...prev.sectionNotes, mediastinum: val },
          }))
        }
        notePlaceholder="np. wślizgowa, śr. 40 mm (wplecie się w frazę przepukliny rozworu przełykowego)"
      />
    </div>
  );
}
