import { CacGrade, CatalogItem, PericardialEffusionGrade, ReportState } from '../../types/ndtk';
import { CatalogPicker } from '../CatalogPicker';

interface Step5HeartVesselsProps {
  state: ReportState;
  catalog: CatalogItem[];
  onChangeState: (updater: (prev: ReportState) => ReportState) => void;
  onToggleCatalogItem: (id: string) => void;
  onUpdateCatalog: (updater: (prev: CatalogItem[]) => CatalogItem[]) => void;
}

export function Step5HeartVessels({
  state,
  catalog,
  onChangeState,
  onToggleCatalogItem,
  onUpdateCatalog,
}: Step5HeartVesselsProps) {
  return (
    <div className="space-y-6">
      {/* 4-Grade Coronary Artery Calcifications */}
      <div className="p-4 rounded-md bg-[#111724] border border-[#222E44] space-y-3">
        <div>
          <h3 className="text-[13px] font-semibold text-slate-200">
            Zwapnienia w tętnicach wieńcowych (ocena 4-stopniowa)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Zwapnienia umiarkowane i ciężkie uruchamiają Modyfikator S (chyba że znane/stabilne).
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              { id: 'none', label: 'Brak (norma)' },
              { id: 'mild', label: 'Łagodne (bez S)' },
              { id: 'moderate', label: 'Umiarkowane -> S' },
              { id: 'severe', label: 'Ciężkie -> S' },
            ] as Array<{ id: CacGrade; label: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeState((prev) => ({ ...prev, cacGrade: opt.id }))}
              className={`px-3 py-2.5 rounded-md border text-xs font-medium transition-colors ${
                state.cacGrade === opt.id
                  ? opt.id === 'moderate' || opt.id === 'severe'
                    ? 'bg-amber-950/50 border-amber-500 text-amber-200'
                    : 'bg-[#192A44] border-sky-500 text-sky-200'
                  : 'bg-[#0D131F] border-[#24314A] text-slate-400 hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {state.cacGrade !== 'none' && (
          <div className="space-y-1 pt-1">
            <label className="block text-xs text-slate-400">
              Wpis ręczny — lokalizacja / opis zwapnień wieńcowych (opcjonalnie)
            </label>
            <input
              type="text"
              value={state.cacDetail}
              onChange={(e) =>
                onChangeState((prev) => ({ ...prev, cacDetail: e.target.value }))
              }
              placeholder="np. głównie w LAD i RCA / stent w GPZ"
              className="w-full px-3 py-1.5 text-xs rounded bg-[#0B101A] border border-[#283650] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Pericardial Effusion */}
      <div className="p-4 rounded-md bg-[#111724] border border-[#222E44] space-y-3">
        <div className="text-[13px] font-semibold text-slate-200">
          Płyn w worku osierdziowym
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(
            [
              { id: 'none', label: 'Brak (norma)' },
              { id: 'small', label: 'Niewielki (bez S)' },
              { id: 'moderate_large', label: 'Umiarkowany / duży -> Mod. S' },
            ] as Array<{ id: PericardialEffusionGrade; label: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeState((prev) => ({ ...prev, pericardialEffusion: opt.id }))}
              className={`px-3 py-2 rounded-md border text-xs font-medium transition-colors ${
                state.pericardialEffusion === opt.id
                  ? opt.id === 'moderate_large'
                    ? 'bg-amber-950/50 border-amber-500 text-amber-200'
                    : 'bg-[#192A44] border-sky-500 text-sky-200'
                  : 'bg-[#0D131F] border-[#24314A] text-slate-400 hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {state.pericardialEffusion !== 'none' && (
          <div className="max-w-xs space-y-1">
            <label className="block text-xs text-slate-400">Grubość warstwy płynu (mm)</label>
            <input
              type="text"
              inputMode="decimal"
              value={state.pericardialThicknessMm}
              onChange={(e) =>
                onChangeState((prev) => ({ ...prev, pericardialThicknessMm: e.target.value }))
              }
              placeholder="np. 14"
              className="w-full px-3 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0B101A] border border-[#283650] text-slate-100"
            />
          </div>
        )}
      </div>

      {/* Cardiomegaly & Great Vessels */}
      <div className="p-4 rounded-md bg-[#111724] border border-[#222E44] space-y-3.5">
        <div className="text-[13px] font-semibold text-slate-200">
          Sylwetka serca i duże naczynia klatki piersiowej
        </div>

        <label className="flex items-center gap-2.5 cursor-pointer text-[13px] text-slate-200">
          <input
            type="checkbox"
            checked={state.cardiomegaly}
            onChange={(e) =>
              onChangeState((prev) => ({ ...prev, cardiomegaly: e.target.checked }))
            }
            className="accent-sky-500"
          />
          <span>Powiększenie sylwetki serca (kardiomegalia)</span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="p-3 rounded bg-[#0D131F] border border-[#222F46] space-y-2">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-200">
              <input
                type="checkbox"
                checked={state.aortaDilation}
                onChange={(e) =>
                  onChangeState((prev) => ({ ...prev, aortaDilation: e.target.checked }))
                }
                className="accent-amber-500"
              />
              <span>
                Poszerzenie aorty piersiowej ≥42 mm{' '}
                <span className="font-mono text-amber-300">-&gt; S</span>
              </span>
            </label>
            {state.aortaDilation && (
              <input
                type="text"
                inputMode="decimal"
                value={state.aortaDiameterMm}
                onChange={(e) =>
                  onChangeState((prev) => ({ ...prev, aortaDiameterMm: e.target.value }))
                }
                placeholder="Średnica (mm), np. 45"
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0B101A] border border-[#283650] text-slate-100"
              />
            )}
          </div>

          <div className="p-3 rounded bg-[#0D131F] border border-[#222F46] space-y-2">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-200">
              <input
                type="checkbox"
                checked={state.pulmonaryTrunkDilation}
                onChange={(e) =>
                  onChangeState((prev) => ({
                    ...prev,
                    pulmonaryTrunkDilation: e.target.checked,
                  }))
                }
                className="accent-amber-500"
              />
              <span>
                Poszerzenie pnia płucnego ≥31 mm{' '}
                <span className="font-mono text-amber-300">-&gt; S</span>
              </span>
            </label>
            {state.pulmonaryTrunkDilation && (
              <input
                type="text"
                inputMode="decimal"
                value={state.pulmonaryTrunkMm}
                onChange={(e) =>
                  onChangeState((prev) => ({ ...prev, pulmonaryTrunkMm: e.target.value }))
                }
                placeholder="Średnica (mm), np. 34"
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0B101A] border border-[#283650] text-slate-100"
              />
            )}
          </div>
        </div>
      </div>

      {/* Editable Catalog & Contextual Notes */}
      <CatalogPicker
        section="heart_vessels"
        title="Dodatkowe zmiany serca i naczyń"
        catalog={catalog}
        selectedIds={state.selectedCatalogIds}
        onToggleItem={onToggleCatalogItem}
        onUpdateCatalog={onUpdateCatalog}
        noteValue={state.sectionNotes.heart_vessels}
        onNoteChange={(val) =>
          onChangeState((prev) => ({
            ...prev,
            sectionNotes: { ...prev.sectionNotes, heart_vessels: val },
          }))
        }
        notePlaceholder="np. warstwa gr. 30 mm (wplecie się w zdanie o płynie w worku osierdziowym) lub głównie w LAD"
      />
    </div>
  );
}
