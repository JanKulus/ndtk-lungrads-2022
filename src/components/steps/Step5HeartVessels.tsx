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
    <div className="space-y-5">
      {/* 4-Grade Coronary Artery Calcifications (Visual CAC 0–3 + optional Agatston) */}
      <div className="p-4 rounded-2xl glass-card space-y-3">
        <div>
          <h3 className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
            Zwapnienia w tętnicach wieńcowych — skala wizualna CAC 0–3 / Agatston
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            CAC 2 (umiarkowane) i CAC 3 (ciężkie / masywne) uruchamiają Modyfikator S (chyba że znane/stabilne).
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              { id: 'none', title: 'CAC 0 · Brak', sub: '0 pkt · norma' },
              { id: 'mild', title: 'CAC 1 · Łagodne', sub: '1–99 pkt · bez S' },
              { id: 'moderate', title: 'CAC 2 · Umiarkowane -> S', sub: '100–399 pkt' },
              { id: 'severe', title: 'CAC 3 · Ciężkie -> S', sub: '≥400 pkt · masywne' },
            ] as Array<{ id: CacGrade; title: string; sub: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeState((prev) => ({ ...prev, cacGrade: opt.id }))}
              className={`px-3 py-2.5 rounded-xl text-left transition-all ${
                state.cacGrade === opt.id
                  ? opt.id === 'moderate' || opt.id === 'severe'
                    ? 'bg-amber-500/15 border border-amber-500/60 text-amber-900 dark:text-amber-100'
                    : 'glass-btn-active'
                  : 'glass-btn'
              }`}
            >
              <div className="text-xs font-semibold leading-tight">{opt.title}</div>
              <div className="text-[10.5px] opacity-75 mt-0.5 font-mono tabular-nums">{opt.sub}</div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="space-y-1">
            <label className="block text-xs text-slate-500 dark:text-slate-400">
              Agatston (pkt — opcjonalnie, auto-CAC)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={state.cacAgatstonScore}
              onChange={(e) => {
                const val = e.target.value;
                const num = Number(val.replace(',', '.').trim());
                onChangeState((prev) => {
                  let nextGrade = prev.cacGrade;
                  if (val.trim() !== '' && Number.isFinite(num) && num >= 0) {
                    if (num === 0) nextGrade = 'none';
                    else if (num < 100) nextGrade = 'mild';
                    else if (num < 400) nextGrade = 'moderate';
                    else nextGrade = 'severe';
                  }
                  return { ...prev, cacAgatstonScore: val, cacGrade: nextGrade };
                });
              }}
              placeholder="np. 240"
              className="w-full px-3 py-1.5 text-xs font-mono tabular-nums rounded-xl glass-input"
            />
          </div>

          {state.cacGrade !== 'none' && (
            <div className="sm:col-span-2 space-y-1">
              <label className="block text-xs text-slate-500 dark:text-slate-400">
                Wpis ręczny — lokalizacja / opis zwapnień wieńcowych (opcjonalnie)
              </label>
              <input
                type="text"
                value={state.cacDetail}
                onChange={(e) =>
                  onChangeState((prev) => ({ ...prev, cacDetail: e.target.value }))
                }
                placeholder="np. głównie w LAD i RCA / stent w GPZ"
                className="w-full px-3 py-1.5 text-xs rounded-xl glass-input"
              />
            </div>
          )}
        </div>
      </div>

      {/* Pericardial Effusion */}
      <div className="p-4 rounded-2xl glass-card space-y-3">
        <div className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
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
              className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                state.pericardialEffusion === opt.id
                  ? opt.id === 'moderate_large'
                    ? 'bg-amber-500/15 border border-amber-500/60 text-amber-800 dark:text-amber-200 font-semibold'
                    : 'glass-btn-active font-semibold'
                  : 'glass-btn'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {state.pericardialEffusion !== 'none' && (
          <div className="max-w-xs space-y-1">
            <label className="block text-xs text-slate-500 dark:text-slate-400">
              Grubość warstwy płynu (mm)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={state.pericardialThicknessMm}
              onChange={(e) =>
                onChangeState((prev) => ({ ...prev, pericardialThicknessMm: e.target.value }))
              }
              placeholder="np. 14"
              className="w-full px-3 py-1.5 text-xs font-mono tabular-nums rounded-xl glass-input"
            />
          </div>
        )}
      </div>

      {/* Cardiomegaly & Great Vessels */}
      <div className="p-4 rounded-2xl glass-card space-y-3.5">
        <div className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
          Sylwetka serca i duże naczynia klatki piersiowej
        </div>

        <label className="flex items-center gap-2.5 cursor-pointer text-[13px] text-slate-800 dark:text-slate-200">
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
          <div className="p-3 rounded-xl glass-subcard space-y-2">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800 dark:text-slate-200">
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
                <span className="font-mono text-amber-600 dark:text-amber-300">-&gt; S</span>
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
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg glass-input"
              />
            )}
          </div>

          <div className="p-3 rounded-xl glass-subcard space-y-2">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-800 dark:text-slate-200">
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
                <span className="font-mono text-amber-600 dark:text-amber-300">-&gt; S</span>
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
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg glass-input"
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
