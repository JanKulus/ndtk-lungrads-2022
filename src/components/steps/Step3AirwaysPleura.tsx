import { Plus, Trash2 } from 'lucide-react';
import {
  AirwayDynamics,
  AirwayLevel,
  AirwayNodule,
  CatalogItem,
  EntityAssessment,
  PleuralEffusionGrade,
  ReportState,
  SideOption,
} from '../../types/ndtk';
import { CatalogPicker } from '../CatalogPicker';

interface Step3AirwaysPleuraProps {
  state: ReportState;
  assessments: Record<string, EntityAssessment>;
  catalog: CatalogItem[];
  onChangeState: (updater: (prev: ReportState) => ReportState) => void;
  onToggleCatalogItem: (id: string) => void;
  onUpdateCatalog: (updater: (prev: CatalogItem[]) => CatalogItem[]) => void;
}

export function Step3AirwaysPleura({
  state,
  assessments,
  catalog,
  onChangeState,
  onToggleCatalogItem,
  onUpdateCatalog,
}: Step3AirwaysPleuraProps) {
  const addAirway = () => {
    const item: AirwayNodule = {
      id: `air_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      level: 'segmentowe',
      locationDetail: '',
      seriesImage: '',
      sizeMm: '',
      containsAirSecretion: false,
      dynamics: state.technique.templateMode === 'followup' ? 'persistent_3m' : 'baseline',
      customNote: '',
    };
    onChangeState((prev) => ({ ...prev, airways: [...prev.airways, item] }));
  };

  const updateAirway = (id: string, patch: Partial<AirwayNodule>) => {
    onChangeState((prev) => ({
      ...prev,
      airways: prev.airways.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  };

  const removeAirway = (id: string) => {
    onChangeState((prev) => ({
      ...prev,
      airways: prev.airways.filter((a) => a.id !== id),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Module D: Airway Nodules */}
      <div className="p-4 rounded-md bg-[#111724] border border-[#222E44] space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[13px] font-semibold text-slate-200">
              Moduł D — Zmiany wewnątrzoskrzelowe / drzewo oskrzelowe (D1, D2…)
            </h3>
            <p className="text-xs text-slate-400">
              Segmentowe i wyższe -&gt; Kat. 4A (z zawartością powietrza -&gt; Kat. 2; przetrwałe po
              3 mies. -&gt; Kat. 4B). Podsegmentowe -&gt; Kat. 2.
            </p>
          </div>
          <button
            type="button"
            onClick={addAirway}
            className="px-3 py-1.5 rounded-md text-xs font-semibold bg-[#18263D] hover:bg-[#213453] border border-sky-500/60 text-sky-200 flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Dodaj zmianę (D)</span>
          </button>
        </div>

        {state.airways.length === 0 ? (
          <div className="text-xs text-slate-400 bg-[#0D131F] px-3 py-2.5 rounded border border-[#1E2A3F]">
            Domyślnie: drzewo oskrzelowe drożne, bez zmian wewnątrzoskrzelowych.
          </div>
        ) : (
          <div className="space-y-3">
            {state.airways.map((airway, idx) => {
              const assessment = assessments[airway.id];
              const cat = assessment?.category || '4A';
              return (
                <div
                  key={airway.id}
                  className="p-3.5 rounded-md bg-[#0E1421] border border-[#273652] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-sm text-sky-300">
                        D{idx + 1}
                      </span>
                      <span className="px-2 py-0.5 text-[11px] font-mono font-semibold rounded border border-orange-500/60 bg-orange-950/40 text-orange-200">
                        Kat. {cat}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAirway(airway.id)}
                      className="text-xs text-slate-400 hover:text-rose-400 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Usuń</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs text-slate-400">Poziom anatomiczny</label>
                      <select
                        value={airway.level}
                        onChange={(e) =>
                          updateAirway(airway.id, { level: e.target.value as AirwayLevel })
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded bg-[#0B101A] border border-[#283650] text-slate-100"
                      >
                        <option value="tchawica">Tchawica</option>
                        <option value="oskrzele_glowne_prawe">Oskrzele główne prawe</option>
                        <option value="oskrzele_glowne_lewe">Oskrzele główne lewe</option>
                        <option value="platowe">Oskrzele płatowe</option>
                        <option value="segmentowe">Oskrzele segmentowe</option>
                        <option value="podsegmentowe">Oskrzele podsegmentowe (-&gt; Kat. 2)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs text-slate-400">Lokalizacja / szczegół</label>
                      <input
                        type="text"
                        value={airway.locationDetail}
                        onChange={(e) =>
                          updateAirway(airway.id, { locationDetail: e.target.value })
                        }
                        placeholder="np. B6 prawy / płat górny prawy"
                        className="w-full px-2.5 py-1.5 text-xs rounded bg-[#0B101A] border border-[#283650] text-slate-100"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs text-slate-400">Seria / obraz</label>
                      <input
                        type="text"
                        value={airway.seriesImage}
                        onChange={(e) => updateAirway(airway.id, { seriesImage: e.target.value })}
                        placeholder="np. 3/112"
                        className="w-full px-2.5 py-1.5 text-xs font-mono rounded bg-[#0B101A] border border-[#283650] text-slate-100"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs text-slate-400">Wymiar (mm)</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={airway.sizeMm}
                        onChange={(e) => updateAirway(airway.id, { sizeMm: e.target.value })}
                        placeholder="np. 7,5"
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0B101A] border border-[#283650] text-slate-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <div className="space-y-1">
                      <label className="block text-xs text-slate-400">Dynamika</label>
                      <select
                        value={airway.dynamics}
                        onChange={(e) =>
                          updateAirway(airway.id, {
                            dynamics: e.target.value as AirwayDynamics,
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded bg-[#0B101A] border border-[#283650] text-slate-100"
                      >
                        <option value="baseline">Wyjściowa (-&gt; 4A dla segm.+)</option>
                        <option value="new">Nowa (-&gt; 4A dla segm.+)</option>
                        <option value="persistent_3m">
                          Utrzymuje się w kontroli 3-mies. (-&gt; eskalacja 4B!)
                        </option>
                        <option value="resolved">Ustąpiła (-&gt; Kat. 1)</option>
                      </select>
                    </div>

                    <label className="flex items-center gap-2 pt-4 cursor-pointer text-xs text-teal-200">
                      <input
                        type="checkbox"
                        checked={airway.containsAirSecretion}
                        onChange={(e) =>
                          updateAirway(airway.id, { containsAirSecretion: e.target.checked })
                        }
                        className="accent-teal-500"
                      />
                      <span>Z zawartością powietrza — obraz wydzieliny (obniża do Kat. 2)</span>
                    </label>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs text-slate-400">
                      Wpis ręczny — dodatkowy opis zmiany (opcjonalnie)
                    </label>
                    <input
                      type="text"
                      value={airway.customNote}
                      onChange={(e) => updateAirway(airway.id, { customNote: e.target.value })}
                      placeholder="np. zwęża światło o ok. 50% / z obwodową niedodmą"
                      className="w-full px-2.5 py-1.5 text-xs rounded bg-[#0B101A] border border-[#283650] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
                    />
                  </div>

                  {assessment && (
                    <div className="text-[11px] text-slate-400">
                      Reguła v2022: <span className="text-slate-300">{assessment.reason}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pleural Effusion */}
      <div className="p-4 rounded-md bg-[#111724] border border-[#222E44] space-y-3">
        <div className="text-[13px] font-semibold text-slate-200">Płyn w jamie opłucnej</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(
            [
              { id: 'none', label: 'Brak płynu (norma)' },
              { id: 'trace_small', label: 'Śladowy / niewielki' },
              { id: 'moderate_large', label: 'Umiarkowany / duży -> Mod. S' },
            ] as Array<{ id: PleuralEffusionGrade; label: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeState((prev) => ({ ...prev, pleuralEffusion: opt.id }))}
              className={`px-3 py-2 rounded-md border text-xs font-medium transition-colors ${
                state.pleuralEffusion === opt.id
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

        {state.pleuralEffusion !== 'none' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <label className="block text-xs text-slate-400">Strona</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'prawa', label: 'Prawa' },
                    { id: 'lewa', label: 'Lewa' },
                    { id: 'obustronnie', label: 'Obustronnie' },
                  ] as Array<{ id: SideOption; label: string }>
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      onChangeState((prev) => ({ ...prev, pleuralEffusionSide: s.id }))
                    }
                    className={`px-2 py-1.5 text-xs rounded border ${
                      state.pleuralEffusionSide === s.id
                        ? 'bg-[#192A44] border-sky-500 text-sky-200'
                        : 'bg-[#0B101A] border-[#283650] text-slate-400'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-400">
                Doprecyzowanie — grubość warstwy (mm)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={state.pleuralEffusionThicknessMm}
                onChange={(e) =>
                  onChangeState((prev) => ({
                    ...prev,
                    pleuralEffusionThicknessMm: e.target.value,
                  }))
                }
                placeholder="np. 24"
                className="w-full px-3 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0B101A] border border-[#283650] text-slate-100"
              />
            </div>
          </div>
        )}
      </div>

      {/* Editable Catalog & Contextual Notes */}
      <CatalogPicker
        section="airways_pleura"
        title="Dodatkowe zmiany drzewa oskrzelowego i opłucnej"
        catalog={catalog}
        selectedIds={state.selectedCatalogIds}
        onToggleItem={onToggleCatalogItem}
        onUpdateCatalog={onUpdateCatalog}
        noteValue={state.sectionNotes.airways_pleura}
        onNoteChange={(val) =>
          onChangeState((prev) => ({
            ...prev,
            sectionNotes: { ...prev.sectionNotes, airways_pleura: val },
          }))
        }
        notePlaceholder="np. warstwa gr. 18 mm (wplecie się bezpośrednio w zdanie o płynie w opłucnej)"
      />
    </div>
  );
}
