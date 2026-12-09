import { LungRadsCategory, LungRadsEvaluation, ReportState } from '../../types/ndtk';
import { SimpCardPanel } from '../SimpCardPanel';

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
    <div className="space-y-5">
      {/* Auto-calculated Category + Manual Override */}
      <div className="p-4 rounded-2xl glass-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
              Nadrzędna kategoria ACR Lung-RADS v2022 (SIMP)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Wyliczona automatycznie:{' '}
              <span className="font-mono font-semibold text-sky-700 dark:text-sky-300">
                Kat. {evaluation.autoCategory}
                {evaluation.hasModifierS ? 'S' : ''}
              </span>
              {evaluation.escalatedByLymphNodes && (
                <span className="text-rose-600 dark:text-rose-300">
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
              className="px-3 py-1 text-xs rounded-full glass-btn-active font-medium"
            >
              Przywróć automatyczną ({evaluation.autoCategory})
            </button>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Ręczne nadpisanie kategorii (opcjonalnie):
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() =>
                onChangeState((prev) => ({ ...prev, manualCategoryOverride: '' }))
              }
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                state.manualCategoryOverride === '' ? 'glass-btn-active font-semibold' : 'glass-btn'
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
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-semibold transition-all ${
                  state.manualCategoryOverride === cat
                    ? 'bg-amber-500/15 border border-amber-500/60 text-amber-800 dark:text-amber-200'
                    : 'glass-btn'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 1-Click NFZ SIMP Card */}
      <SimpCardPanel
        state={state}
        evaluation={evaluation}
        onChangeExamDate={(isoDate) =>
          onChangeState((prev) => ({
            ...prev,
            technique: { ...prev.technique, examDateIso: isoDate },
          }))
        }
      />

      {/* Modifier S Findings with "Znane/stabilne — bez S" checkboxes */}
      <div className="p-4 rounded-2xl glass-card space-y-3">
        <div>
          <h3 className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
            Wykryte znaleziska Modyfikatora S ({evaluation.sFindings.length})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Reguła zakładowa: znane, wcześniej zdiagnozowane i stabilne znalezisko NIE otrzymuje
            modyfikatora S — zaznacz checkbox, aby wyłączyć je z klasyfikacji S.
          </p>
        </div>

        {evaluation.sFindings.length === 0 ? (
          <div className="text-xs text-slate-500 dark:text-slate-400 glass-subcard px-3.5 py-2.5 rounded-xl">
            Nie wykryto istotnych klinicznie znalezisk dodatkowych kwalifikujących się do
            Modyfikatora S.
          </div>
        ) : (
          <div className="space-y-2">
            {evaluation.sFindings.map((item) => {
              const isFromPrior = state.priorKnownSIds.includes(item.id);
              const sHistory = state.priorImportSummary?.priorSHistories.find(
                (h) => h.sId === item.id
              );
              const distinctDetails = sHistory
                ? new Set(sHistory.entries.map((e) => e.detail)).size
                : 0;
              const hasHistoricalChange = distinctDetails > 1;
              return (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    item.excludedAsKnownStable
                      ? 'glass-subcard opacity-75'
                      : 'bg-amber-500/10 border-amber-500/40'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="text-[13px] font-medium text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-1.5">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {item.sourceSection} ·
                      </span>
                      <span
                        className={item.excludedAsKnownStable ? 'line-through text-slate-400' : ''}
                      >
                        {item.label}
                      </span>
                      {isFromPrior && (
                        <span className="text-[10.5px] font-medium px-2 py-0.5 rounded-full bg-sky-500/12 border border-sky-500/35 text-sky-700 dark:text-sky-300">
                          Z wcześniejszych badań
                        </span>
                      )}
                    </div>
                    {sHistory && sHistory.entries.length > 0 && (
                      <div
                        className={`text-[11px] font-mono tabular-nums flex flex-wrap items-center gap-1 ${
                          hasHistoricalChange
                            ? 'text-amber-700 dark:text-amber-300 font-semibold'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <span>Historia:</span>
                        {sHistory.entries.map((entry, idx) => (
                          <span key={`${entry.dateLabel}_${idx}`}>
                            {entry.dateLabel}: {entry.detail}
                            {idx < sHistory.entries.length - 1 ? ' → ' : ''}
                          </span>
                        ))}
                        {hasHistoricalChange && (
                          <span className="font-sans font-medium text-[10.5px] ml-1">
                            (zmiana — zweryfikuj czy dodać S)
                          </span>
                        )}
                      </div>
                    )}
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      Zalecenie: {item.recommendation}
                    </div>
                  </div>

                  <label className="flex items-center gap-2 shrink-0 cursor-pointer text-xs text-slate-800 dark:text-slate-200 glass-btn px-3 py-1.5 rounded-xl">
                    <input
                      type="checkbox"
                      checked={item.excludedAsKnownStable}
                      onChange={() => toggleExcludedS(item.id)}
                      className="accent-sky-500"
                    />
                    <span className="whitespace-nowrap">Znane/stabilne — bez S</span>
                  </label>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Manual Recommendation & Additional Conclusions */}
      <div className="p-4 rounded-2xl glass-card space-y-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block text-[13px] font-semibold text-slate-800 dark:text-slate-100">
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
                  className="text-xs text-sky-600 hover:text-sky-700 dark:text-sky-300 dark:hover:text-sky-200 transition-colors"
                >
                  Wklej domyślne do edycji
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onChangeState((prev) => ({ ...prev, customRecommendation: '' }))
                  }
                  className="text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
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
            className="w-full px-3 py-2 text-[13px] rounded-xl glass-input resize-y"
          />
        </div>

        <div className="pt-3 border-t border-slate-900/10 dark:border-sky-200/12 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-[13px] font-semibold text-slate-800 dark:text-slate-100">
              Wpis ręczny — dodatkowe uwagi we WNIOSKACH (pkt 4, opcjonalnie)
            </label>
            {state.customConclusionNote.trim() && (
              <button
                type="button"
                onClick={() =>
                  onChangeState((prev) => ({ ...prev, customConclusionNote: '' }))
                }
                className="text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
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
            className="w-full px-3 py-2 text-[13px] rounded-xl glass-input resize-y"
          />
        </div>
      </div>

      {/* Report Structure Options */}
      <div className="p-4 rounded-2xl glass-card space-y-3">
        <h3 className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
          Opcje struktury opisu
        </h3>
        <label className="flex items-start gap-2.5 cursor-pointer text-[13px] text-slate-800 dark:text-slate-200">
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

        {state.technique.templateMode === 'followup' && state.nodules.length > 0 && (
          <label className="flex items-start gap-2.5 cursor-pointer text-[13px] text-slate-800 dark:text-slate-200 pt-2 border-t border-slate-900/10 dark:border-sky-200/12">
            <input
              type="checkbox"
              checked={state.includeNoduleTrendTable}
              onChange={(e) =>
                onChangeState((prev) => ({
                  ...prev,
                  includeNoduleTrendTable: e.target.checked,
                }))
              }
              className="mt-0.5 accent-sky-500"
            />
            <span>
              Dołącz <strong>zestawienie tabelaryczne dynamiki guzków</strong> w punkcie 1. OPISU
              (przydatne przy 3+ badaniach kontrolnych)
            </span>
          </label>
        )}
      </div>
    </div>
  );
}
