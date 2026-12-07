import { LungRadsCategory, LungRadsEvaluation, ReportState } from '../../types/ndtk';

interface Step8ConclusionsProps {
  state: ReportState;
  evaluation: LungRadsEvaluation;
  onChangeState: (updater: (prev: ReportState) => ReportState) => void;
}

const ALL_CATEGORIES: LungRadsCategory[] = ['0', '1', '2', '3', '4A', '4B', '4X'];

export function Step8Conclusions({ state, evaluation, onChangeState }: Step8ConclusionsProps) {
  const toggleExcludedS = (id: string) => {
    onChangeState((prev) => {
      const exists = prev.excludedSIds.includes(id);
      return {
        ...prev,
        excludedSIds: exists
          ? prev.excludedSIds.filter((x) => x !== id)
          : [...prev.excludedSIds, id],
      };
    });
  };

  return (
    <div className="space-y-6">
      {/* Auto-calculated Category + Manual Override */}
      <div className="p-4 rounded-md bg-[#111724] border border-[#222E44] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[13px] font-semibold text-slate-200">
              Nadrzędna kategoria ACR Lung-RADS v2022 (SIMP)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Wyliczona automatycznie:{' '}
              <span className="font-mono font-semibold text-sky-300">
                Kat. {evaluation.autoCategory}
                {evaluation.hasModifierS ? 'S' : ''}
              </span>
              {evaluation.escalatedByLymphNodes && (
                <span className="text-rose-300">
                  {' '}
                  (eskalacja do 4X z powodu powiększonych węzłów chłonnych przy guzku ≥Kat. 3)
                </span>
              )}
            </p>
          </div>

          {state.manualCategoryOverride && (
            <button
              type="button"
              onClick={() =>
                onChangeState((prev) => ({ ...prev, manualCategoryOverride: '' }))
              }
              className="px-2.5 py-1 text-xs rounded bg-[#1A253A] hover:bg-[#23324D] border border-sky-500/50 text-sky-200"
            >
              Przywróć automatyczną ({evaluation.autoCategory})
            </button>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="text-xs text-slate-400">Ręczne nadpisanie kategorii (opcjonalnie):</div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() =>
                onChangeState((prev) => ({ ...prev, manualCategoryOverride: '' }))
              }
              className={`px-3 py-1.5 rounded border text-xs font-medium transition-colors ${
                state.manualCategoryOverride === ''
                  ? 'bg-sky-600/25 border-sky-500 text-sky-200'
                  : 'bg-[#0D131F] border-[#24314A] text-slate-400 hover:text-slate-200'
              }`}
            >
              Auto ({evaluation.autoCategory})
            </button>
            {ALL_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() =>
                  onChangeState((prev) => ({ ...prev, manualCategoryOverride: cat }))
                }
                className={`px-3 py-1.5 rounded border text-xs font-mono font-semibold transition-colors ${
                  state.manualCategoryOverride === cat
                    ? 'bg-amber-600/25 border-amber-500 text-amber-200'
                    : 'bg-[#0D131F] border-[#24314A] text-slate-300 hover:text-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Modifier S Findings with "Znane/stabilne — bez S" checkboxes */}
      <div className="p-4 rounded-md bg-[#111724] border border-[#222E44] space-y-3">
        <div>
          <h3 className="text-[13px] font-semibold text-slate-200">
            Wykryte znaleziska Modyfikatora S ({evaluation.sFindings.length})
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Reguła zakładowa: znane, wcześniej zdiagnozowane i stabilne znalezisko NIE otrzymuje
            modyfikatora S — zaznacz checkbox, aby wyłączyć je z klasyfikacji S.
          </p>
        </div>

        {evaluation.sFindings.length === 0 ? (
          <div className="text-xs text-slate-400 bg-[#0D131F] px-3.5 py-2.5 rounded border border-[#1E2A3F]">
            Nie wykryto istotnych klinicznie znalezisk dodatkowych kwalifikujących się do
            Modyfikatora S.
          </div>
        ) : (
          <div className="space-y-2">
            {evaluation.sFindings.map((item) => (
              <div
                key={item.id}
                className={`p-3 rounded-md border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  item.excludedAsKnownStable
                    ? 'bg-[#0D131E] border-[#1F2B40] opacity-70'
                    : 'bg-amber-950/20 border-amber-500/40'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="text-[13px] font-medium text-slate-100">
                    <span className="text-xs text-slate-400 mr-1.5">{item.sourceSection} ·</span>
                    <span className={item.excludedAsKnownStable ? 'line-through text-slate-400' : ''}>
                      {item.label}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400">Zalecenie: {item.recommendation}</div>
                </div>

                <label className="flex items-center gap-2 shrink-0 cursor-pointer text-xs text-slate-200 bg-[#0B101A] px-3 py-1.5 rounded border border-[#273550]">
                  <input
                    type="checkbox"
                    checked={item.excludedAsKnownStable}
                    onChange={() => toggleExcludedS(item.id)}
                    className="accent-sky-500"
                  />
                  <span className="whitespace-nowrap">Znane/stabilne — bez S</span>
                </label>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Manual Recommendation & Additional Conclusions */}
      <div className="p-4 rounded-md bg-[#111724] border border-[#222E44] space-y-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block text-[13px] font-semibold text-slate-200">
              Wpis ręczny — pkt 2. Zalecenie (opcjonalne nadpisanie)
            </label>
            <div className="flex items-center gap-2">
              {!state.customRecommendation.trim() ? (
                <button
                  type="button"
                  onClick={() =>
                    onChangeState((prev) => ({
                      ...prev,
                      customRecommendation: evaluation.recommendation,
                    }))
                  }
                  className="text-xs text-sky-300 hover:text-sky-200 transition-colors"
                >
                  Wklej domyślne do edycji
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onChangeState((prev) => ({ ...prev, customRecommendation: '' }))
                  }
                  className="text-xs text-slate-400 hover:text-slate-200 transition-colors"
                >
                  Przywróć automatyczne
                </button>
              )}
            </div>
          </div>
          <textarea
            rows={2}
            value={state.customRecommendation}
            onChange={(e) =>
              onChangeState((prev) => ({ ...prev, customRecommendation: e.target.value }))
            }
            placeholder={`Automatycznie: ${evaluation.recommendation}`}
            className="w-full px-3 py-2 text-[13px] rounded-md bg-[#0B101A] border border-[#283650] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none resize-y"
          />
        </div>

        <div className="pt-3 border-t border-[#1E2A3F] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-[13px] font-semibold text-slate-200">
              Wpis ręczny — dodatkowe uwagi we WNIOSKACH (pkt 4, opcjonalnie)
            </label>
            {state.customConclusionNote.trim() && (
              <button
                type="button"
                onClick={() =>
                  onChangeState((prev) => ({ ...prev, customConclusionNote: '' }))
                }
                className="text-xs text-slate-400 hover:text-slate-200 transition-colors"
              >
                Wyczyść
              </button>
            )}
          </div>
          <textarea
            rows={2}
            value={state.customConclusionNote}
            onChange={(e) =>
              onChangeState((prev) => ({ ...prev, customConclusionNote: e.target.value }))
            }
            placeholder="np. wskazana korelacja z dokumentacją onkologiczną / porównanie z badaniem PET-TK"
            className="w-full px-3 py-2 text-[13px] rounded-md bg-[#0B101A] border border-[#283650] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none resize-y"
          />
        </div>
      </div>

      {/* Report Structure Options */}
      <div className="p-4 rounded-md bg-[#111724] border border-[#222E44] space-y-3">
        <h3 className="text-[13px] font-semibold text-slate-200">Opcje struktury opisu</h3>
        <label className="flex items-start gap-2.5 cursor-pointer text-[13px] text-slate-200">
          <input
            type="checkbox"
            checked={state.alwaysIncludeBonesAndAbdomen}
            onChange={(e) =>
              onChangeState((prev) => ({
                ...prev,
                alwaysIncludeBonesAndAbdomen: e.target.checked,
              }))
            }
            className="mt-0.5 accent-sky-500"
          />
          <span>
            Zawsze dołączaj punkty <strong>5. Układ kostny i ściana klatki piersiowej</strong> oraz{' '}
            <strong>6. Zmiany poniżej przepony</strong> (nawet gdy bez odchyleń)
          </span>
        </label>
      </div>
    </div>
  );
}
