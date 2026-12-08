import { FollowupType, LungRadsCategory, TechniqueState, TechnicalQuality } from '../../types/ndtk';

interface Step1TechniqueProps {
  technique: TechniqueState;
  onChange: (patch: Partial<TechniqueState>) => void;
}

const CATEGORIES: LungRadsCategory[] = ['0', '1', '2', '3', '4A', '4B', '4X'];

export function Step1Technique({ technique, onChange }: Step1TechniqueProps) {

  return (
    <div className="space-y-5">
      {/* Template Switch */}
      <div className="space-y-2.5">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Wzorzec badania przesiewowego NFZ
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onChange({ templateMode: 'baseline' })}
            className={`px-4 py-3.5 rounded-2xl text-left transition-all ${
              technique.templateMode === 'baseline'
                ? 'glass-btn-active'
                : 'glass-card hover:border-sky-400/40'
            }`}
          >
            <div className="text-[14px] font-semibold text-slate-900 dark:text-slate-50">
              Badanie wyjściowe (Szablon 1)
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pierwszorazowe NDTK w programie przesiewowym
            </div>
          </button>

          <button
            type="button"
            onClick={() => onChange({ templateMode: 'followup' })}
            className={`px-4 py-3.5 rounded-2xl text-left transition-all ${
              technique.templateMode === 'followup'
                ? 'glass-btn-active'
                : 'glass-card hover:border-sky-400/40'
            }`}
          >
            <div className="text-[14px] font-semibold text-slate-900 dark:text-slate-50">
              Badanie kontrolne (Szablon 2)
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Coroczne NDTK lub kontrola celowana z porównaniem dynamiki
            </div>
          </button>
        </div>
      </div>

      {/* Template 1 vs Template 2 Comparison Section */}
      {technique.templateMode === 'baseline' ? (
        <div className="p-4 rounded-2xl glass-card space-y-3">
          <h3 className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
            Porównanie (opcjonalne dla badania wyjściowego)
          </h3>
          <div className="max-w-xs space-y-1">
            <label className="block text-xs text-slate-500 dark:text-slate-400">
              Data wcześniejszego TK spoza programu (opcjonalnie)
            </label>
            <input
              type="date"
              value={technique.baselinePriorDate}
              onChange={(e) => onChange({ baselinePriorDate: e.target.value })}
              className="w-full px-3 py-2 text-[13px] font-mono tabular-nums rounded-xl glass-input"
            />
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl glass-card space-y-4">
          <h3 className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
            Parametry badania kontrolnego i porównania (Szablon 2)
          </h3>

          {/* Followup Type */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: 'annual', label: 'Coroczne NDTK' },
                { id: 'control_1_3m', label: 'Kontrola 1–3 mies.' },
                { id: 'control_3m', label: 'Kontrola 3 mies.' },
                { id: 'control_6m', label: 'Kontrola 6 mies.' },
              ] as Array<{ id: FollowupType; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ followupType: opt.id })}
                className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  technique.followupType === opt.id ? 'glass-btn-active font-semibold' : 'glass-btn'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {technique.followupType === 'annual' ? (
              <div className="space-y-1">
                <label className="block text-xs text-slate-500 dark:text-slate-400">
                  Numer rundy corocznej
                </label>
                <input
                  type="text"
                  value={technique.annualRoundNumber}
                  onChange={(e) => onChange({ annualRoundNumber: e.target.value })}
                  placeholder="np. 2"
                  className="w-full px-3 py-2 text-[13px] font-mono tabular-nums rounded-xl glass-input"
                />
              </div>
            ) : (
              <div className="space-y-1">
                <label className="block text-xs text-slate-500 dark:text-slate-400">
                  Zalecone po kategorii
                </label>
                <select
                  value={technique.followupAfterCategory}
                  onChange={(e) =>
                    onChange({
                      followupAfterCategory: e.target.value as '0' | '3' | '4A' | '',
                    })
                  }
                  className="w-full px-3 py-2 text-[13px] rounded-xl glass-input"
                >
                  <option value="">— wybierz —</option>
                  <option value="0">Kategoria 0</option>
                  <option value="3">Kategoria 3</option>
                  <option value="4A">Kategoria 4A</option>
                </select>
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-xs text-slate-500 dark:text-slate-400">
                Data poprzedniego NDTK
              </label>
              <input
                type="date"
                value={technique.previousExamDate}
                onChange={(e) => onChange({ previousExamDate: e.target.value })}
                className="w-full px-3 py-2 text-[13px] font-mono tabular-nums rounded-xl glass-input"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs text-slate-500 dark:text-slate-400">
                Data badania wyjściowego
              </label>
              <input
                type="date"
                value={technique.baselineExamDate}
                onChange={(e) => onChange({ baselineExamDate: e.target.value })}
                className="w-full px-3 py-2 text-[13px] font-mono tabular-nums rounded-xl glass-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-xs text-slate-500 dark:text-slate-400">
                Poprzednia kat. Lung-RADS
              </label>
              <select
                value={technique.previousCategory}
                onChange={(e) =>
                  onChange({ previousCategory: e.target.value as LungRadsCategory | '' })
                }
                className="w-full px-3 py-2 text-[13px] font-mono rounded-xl glass-input"
              >
                <option value="">— brak / nieznana —</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    Kategoria {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="block text-xs text-slate-500 dark:text-slate-400">
                Uwaga o innych rekonstrukcjach / oprogramowaniu CAD (opcjonalnie)
              </label>
              <input
                type="text"
                value={technique.reconstructionNote}
                onChange={(e) => onChange({ reconstructionNote: e.target.value })}
                placeholder="np. inne jądro rekonstrukcji / zmiana oprogramowania wolumetrycznego"
                className="w-full px-3 py-2 text-[13px] rounded-xl glass-input"
              />
            </div>
          </div>
        </div>
      )}

      {/* Technical Quality & Missing Priors */}
      <div className="p-4 rounded-2xl glass-card space-y-4">
        <div className="space-y-2">
          <div className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
            Jakość techniczna badania
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                { id: 'good', label: 'Dobra (diagnostyczna)' },
                { id: 'minor_artifacts', label: 'Drobne artefakty' },
                { id: 'nondiagnostic', label: 'Niediagnostyczna -> Kat. 0' },
              ] as Array<{ id: TechnicalQuality; label: string }>
            ).map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => onChange({ quality: q.id })}
                className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  technique.quality === q.id
                    ? q.id === 'nondiagnostic'
                      ? 'bg-violet-500/15 border border-violet-500/60 text-violet-800 dark:text-violet-200 font-semibold'
                      : 'glass-btn-active font-semibold'
                    : 'glass-btn'
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>

          {technique.quality !== 'good' && (
            <input
              type="text"
              value={technique.qualityDetail}
              onChange={(e) => onChange({ qualityDetail: e.target.value })}
              placeholder="Powód (np. artefakty ruchowe oddechowe, niepełne objęcie szczytów płuc)"
              className="w-full px-3 py-2 text-[13px] rounded-xl glass-input"
            />
          )}
        </div>

        <label className="flex items-start gap-2.5 pt-2 border-t border-slate-900/10 dark:border-sky-200/12 cursor-pointer">
          <input
            type="checkbox"
            checked={technique.missingPriorExams}
            onChange={(e) => onChange({ missingPriorExams: e.target.checked })}
            className="mt-0.5 rounded accent-violet-500"
          />
          <span className="text-[13px] text-slate-800 dark:text-slate-200">
            Brak badań poprzednich niezbędnych do oceny porównawczej{' '}
            <span className="font-mono text-xs text-violet-700 dark:text-violet-300">-&gt; Kat. 0</span>
          </span>
        </label>

        <div className="pt-3 border-t border-slate-900/10 dark:border-sky-200/12 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Wpis ręczny — dodatkowa uwaga techniczna (opcjonalnie)
            </label>
            {technique.customNote.trim() && (
              <button
                type="button"
                onClick={() => onChange({ customNote: '' })}
                className="text-[11px] text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              >
                Wyczyść
              </button>
            )}
          </div>
          <input
            type="text"
            value={technique.customNote}
            onChange={(e) => onChange({ customNote: e.target.value })}
            placeholder="np. badanie wykonano przy niepełnym wdechu / w ułożeniu na brzuchu"
            className="w-full px-3 py-2 text-[13px] rounded-xl glass-input"
          />
        </div>
      </div>
    </div>
  );
}
