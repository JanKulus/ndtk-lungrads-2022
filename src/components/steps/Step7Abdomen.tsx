import { AdrenalState, CatalogItem, ReportState } from '../../types/ndtk';
import { CatalogPicker } from '../CatalogPicker';

interface Step7AbdomenProps {
  state: ReportState;
  catalog: CatalogItem[];
  onChangeState: (updater: (prev: ReportState) => ReportState) => void;
  onToggleCatalogItem: (id: string) => void;
  onUpdateCatalog: (updater: (prev: CatalogItem[]) => CatalogItem[]) => void;
}

export function Step7Abdomen({
  state,
  catalog,
  onChangeState,
  onToggleCatalogItem,
  onUpdateCatalog,
}: Step7AbdomenProps) {
  return (
    <div className="space-y-6">
      <div className="p-3.5 rounded-md bg-[#111724] border border-[#222E44] text-xs text-slate-300">
        <strong>Zmiany poniżej przepony</strong> są zawsze ostatnim działem opisu, bezpośrednio
        przed sekcją WNIOSKI.
      </div>

      {/* Key Subdiaphragmatic S Findings */}
      <div className="p-4 rounded-md bg-[#111724] border border-[#222E44] space-y-4">
        <div className="text-[13px] font-semibold text-slate-200">
          Kluczowe znaleziska górnego piętra jamy brzusznej (Modyfikator S)
        </div>

        {/* Liver > 10 mm */}
        <div className="space-y-2">
          <label className="flex items-center gap-2.5 cursor-pointer text-[13px] text-slate-200">
            <input
              type="checkbox"
              checked={state.liverLesion}
              onChange={(e) =>
                onChangeState((prev) => ({ ...prev, liverLesion: e.target.checked }))
              }
              className="accent-amber-500"
            />
            <span>
              Zmiana ogniskowa wątroby &gt;10 mm (niejednoznaczna){' '}
              <span className="font-mono text-xs text-amber-300">-&gt; Mod. S</span>
            </span>
          </label>
          {state.liverLesion && (
            <input
              type="text"
              value={state.liverLesionDetail}
              onChange={(e) =>
                onChangeState((prev) => ({ ...prev, liverLesionDetail: e.target.value }))
              }
              placeholder="np. segm. VII, śr. 18 mm"
              className="w-full px-3 py-1.5 text-xs rounded bg-[#0B101A] border border-[#283650] text-slate-100"
            />
          )}
        </div>

        {/* Adrenals */}
        <div className="pt-3 border-t border-[#1E2A3F] space-y-2.5">
          <div className="text-xs font-semibold text-slate-300">Nadnercza</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                { id: 'normal', label: 'Norma' },
                { id: 'adenoma', label: 'Gruczolak (≤10 HU, bez S)' },
                { id: 'suspicious', label: '≥10 mm lub >10 HU -> Mod. S' },
              ] as Array<{ id: AdrenalState; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeState((prev) => ({ ...prev, adrenals: opt.id }))}
                className={`px-3 py-2 rounded-md border text-xs font-medium transition-colors ${
                  state.adrenals === opt.id
                    ? opt.id === 'suspicious'
                      ? 'bg-amber-950/50 border-amber-500 text-amber-200'
                      : 'bg-[#192A44] border-sky-500 text-sky-200'
                    : 'bg-[#0D131F] border-[#24314A] text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {state.adrenals !== 'normal' && (
            <input
              type="text"
              value={state.adrenalDetail}
              onChange={(e) =>
                onChangeState((prev) => ({ ...prev, adrenalDetail: e.target.value }))
              }
              placeholder="Strona, wymiar i gęstość (np. nadnercze lewe, 16 mm, 24 HU)"
              className="w-full px-3 py-1.5 text-xs rounded bg-[#0B101A] border border-[#283650] text-slate-100"
            />
          )}
        </div>

        {/* Kidney & AAA */}
        <div className="pt-3 border-t border-[#1E2A3F] grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded bg-[#0D131F] border border-[#222F46] space-y-2">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-200">
              <input
                type="checkbox"
                checked={state.renalLesion}
                onChange={(e) =>
                  onChangeState((prev) => ({ ...prev, renalLesion: e.target.checked }))
                }
                className="accent-amber-500"
              />
              <span>
                Podejrzana zmiana ogniskowa nerki{' '}
                <span className="font-mono text-amber-300">-&gt; S</span>
              </span>
            </label>
            {state.renalLesion && (
              <input
                type="text"
                value={state.renalLesionDetail}
                onChange={(e) =>
                  onChangeState((prev) => ({ ...prev, renalLesionDetail: e.target.value }))
                }
                placeholder="np. biegun górny nerki prawej, 22 mm"
                className="w-full px-2.5 py-1.5 text-xs rounded bg-[#0B101A] border border-[#283650] text-slate-100"
              />
            )}
          </div>

          <div className="p-3 rounded bg-[#0D131F] border border-[#222F46] space-y-2">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-200">
              <input
                type="checkbox"
                checked={state.aaa}
                onChange={(e) => onChangeState((prev) => ({ ...prev, aaa: e.target.checked }))}
                className="accent-amber-500"
              />
              <span>
                Tętniak aorty brzusznej (AAA) ≥30 mm{' '}
                <span className="font-mono text-amber-300">-&gt; S</span>
              </span>
            </label>
            {state.aaa && (
              <input
                type="text"
                inputMode="decimal"
                value={state.aaaDiameterMm}
                onChange={(e) =>
                  onChangeState((prev) => ({ ...prev, aaaDiameterMm: e.target.value }))
                }
                placeholder="Średnica (mm), np. 38"
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0B101A] border border-[#283650] text-slate-100"
              />
            )}
          </div>
        </div>
      </div>

      {/* Editable Catalog & Contextual Notes */}
      <CatalogPicker
        section="abdomen"
        title="Dodatkowe zmiany górnego piętra jamy brzusznej"
        catalog={catalog}
        selectedIds={state.selectedCatalogIds}
        onToggleItem={onToggleCatalogItem}
        onUpdateCatalog={onUpdateCatalog}
        noteValue={state.sectionNotes.abdomen}
        onNoteChange={(val) =>
          onChangeState((prev) => ({
            ...prev,
            sectionNotes: { ...prev.sectionNotes, abdomen: val },
          }))
        }
        notePlaceholder="np. w segm. VI, śr. 16 mm (wplecie się w zdanie o wątrobie)"
      />
    </div>
  );
}
