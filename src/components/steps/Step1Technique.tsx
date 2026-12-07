import { AlertTriangle } from 'lucide-react';
import { parseDecimal } from '../../engine/lungRads2022';
import { FollowupType, LungRadsCategory, TechniqueState, TechnicalQuality } from '../../types/ndtk';

interface Step1TechniqueProps {
  technique: TechniqueState;
  onChange: (patch: Partial<TechniqueState>) => void;
}

const CATEGORIES: LungRadsCategory[] = ['0', '1', '2', '3', '4A', '4B', '4X'];

export function Step1Technique({ technique, onChange }: Step1TechniqueProps) {
  const ctdiVal = parseDecimal(technique.ctdiVolMgy);
  const ctdiExceeded = ctdiVal !== null && ctdiVal > 3.0;

  return (
    <div className="space-y-6">
      {/* Template Switch */}
      <div className="space-y-2.5">
        <div className="text-xs font-medium text-slate-400">Wzorzec badania przesiewowego NFZ</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onChange({ templateMode: 'baseline' })}
            className={`px-4 py-3 rounded-md border text-left transition-colors ${
              technique.templateMode === 'baseline'
                ? 'bg-[#17263D] border-sky-500 text-slate-100'
                : 'bg-[#111724] hover:bg-[#161F30] border-[#232F46] text-slate-400'
            }`}
          >
            <div className="text-[14px] font-semibold">Badanie wyjściowe (Szablon 1)</div>
            <div className="text-xs text-slate-400 mt-0.5">
              Pierwszorazowe NDTK w programie przesiewowym
            </div>
          </button>

          <button
            type="button"
            onClick={() => onChange({ templateMode: 'followup' })}
            className={`px-4 py-3 rounded-md border text-left transition-colors ${
              technique.templateMode === 'followup'
                ? 'bg-[#17263D] border-sky-500 text-slate-100'
                : 'bg-[#111724] hover:bg-[#161F30] border-[#232F46] text-slate-400'
            }`}
          >
            <div className="text-[14px] font-semibold">Badanie kontrolne (Szablon 2)</div>
            <div className="text-xs text-slate-400 mt-0.5">
              Coroczne NDTK lub kontrola celowana z porównaniem dynamiki
            </div>
          </button>
        </div>
      </div>

      {/* Template 1 vs Template 2 Comparison Section */}
      {technique.templateMode === 'baseline' ? (
        <div className="p-4 rounded-md bg-[#111724] border border-[#222E44] space-y-3">
          <h3 className="text-[13px] font-semibold text-slate-200">
            Porównanie (opcjonalne dla badania wyjściowego)
          </h3>
          <div className="max-w-xs space-y-1">
            <label className="block text-xs text-slate-400">
              Data wcześniejszego TK spoza programu (opcjonalnie)
            </label>
            <input
              type="date"
              value={technique.baselinePriorDate}
              onChange={(e) => onChange({ baselinePriorDate: e.target.value })}
              className="w-full px-3 py-2 text-[13px] font-mono tabular-nums rounded-md bg-[#0B101A] border border-[#283650] text-slate-100 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-md bg-[#111724] border border-[#222E44] space-y-4">
          <h3 className="text-[13px] font-semibold text-slate-200">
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
                className={`px-3 py-2 rounded-md border text-xs font-medium transition-colors ${
                  technique.followupType === opt.id
                    ? 'bg-[#192A44] border-sky-500 text-sky-200'
                    : 'bg-[#0D131F] border-[#24314A] text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {technique.followupType === 'annual' ? (
              <div className="space-y-1">
                <label className="block text-xs text-slate-400">Numer rundy corocznej</label>
                <input
                  type="text"
                  value={technique.annualRoundNumber}
                  onChange={(e) => onChange({ annualRoundNumber: e.target.value })}
                  placeholder="np. 2"
                  className="w-full px-3 py-2 text-[13px] font-mono tabular-nums rounded-md bg-[#0B101A] border border-[#283650] text-slate-100 focus:border-sky-500 focus:outline-none"
                />
              </div>
            ) : (
              <div className="space-y-1">
                <label className="block text-xs text-slate-400">Zalecone po kategorii</label>
                <select
                  value={technique.followupAfterCategory}
                  onChange={(e) =>
                    onChange({
                      followupAfterCategory: e.target.value as '0' | '3' | '4A' | '',
                    })
                  }
                  className="w-full px-3 py-2 text-[13px] rounded-md bg-[#0B101A] border border-[#283650] text-slate-100 focus:border-sky-500 focus:outline-none"
                >
                  <option value="">— wybierz —</option>
                  <option value="0">Kategoria 0</option>
                  <option value="3">Kategoria 3</option>
                  <option value="4A">Kategoria 4A</option>
                </select>
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-xs text-slate-400">Data poprzedniego NDTK</label>
              <input
                type="date"
                value={technique.previousExamDate}
                onChange={(e) => onChange({ previousExamDate: e.target.value })}
                className="w-full px-3 py-2 text-[13px] font-mono tabular-nums rounded-md bg-[#0B101A] border border-[#283650] text-slate-100 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs text-slate-400">Data badania wyjściowego</label>
              <input
                type="date"
                value={technique.baselineExamDate}
                onChange={(e) => onChange({ baselineExamDate: e.target.value })}
                className="w-full px-3 py-2 text-[13px] font-mono tabular-nums rounded-md bg-[#0B101A] border border-[#283650] text-slate-100 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-xs text-slate-400">Poprzednia kat. Lung-RADS</label>
              <select
                value={technique.previousCategory}
                onChange={(e) =>
                  onChange({ previousCategory: e.target.value as LungRadsCategory | '' })
                }
                className="w-full px-3 py-2 text-[13px] font-mono rounded-md bg-[#0B101A] border border-[#283650] text-slate-100 focus:border-sky-500 focus:outline-none"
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
              <label className="block text-xs text-slate-400">
                Uwaga o innych rekonstrukcjach / oprogramowaniu CAD (opcjonalnie)
              </label>
              <input
                type="text"
                value={technique.reconstructionNote}
                onChange={(e) => onChange({ reconstructionNote: e.target.value })}
                placeholder="np. inne jądro rekonstrukcji / zmiana oprogramowania wolumetrycznego"
                className="w-full px-3 py-2 text-[13px] rounded-md bg-[#0B101A] border border-[#283650] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Technical & Dose Params */}
      <div className="p-4 rounded-md bg-[#111724] border border-[#222E44] space-y-3">
        <div>
          <h3 className="text-[13px] font-semibold text-slate-200">
            Parametry techniczne i dawki promieniowania (opcjonalne)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Puste pola są pomijane w opisie — aplikacja nigdy nie generuje fikcyjnych wartości dawki.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="space-y-1">
            <label className="block text-xs text-slate-400">Grubość warstw (mm)</label>
            <input
              type="text"
              inputMode="decimal"
              value={technique.sliceThicknessMm}
              onChange={(e) => onChange({ sliceThicknessMm: e.target.value })}
              placeholder="np. 1,0"
              className="w-full px-2.5 py-2 text-[13px] font-mono tabular-nums rounded-md bg-[#0B101A] border border-[#283650] text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs text-slate-400">Rekonstrukcja (mm)</label>
            <input
              type="text"
              inputMode="decimal"
              value={technique.reconstructionMm}
              onChange={(e) => onChange({ reconstructionMm: e.target.value })}
              placeholder="np. 0,625"
              className="w-full px-2.5 py-2 text-[13px] font-mono tabular-nums rounded-md bg-[#0B101A] border border-[#283650] text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs text-slate-400">CTDIvol (mGy)</label>
            <input
              type="text"
              inputMode="decimal"
              value={technique.ctdiVolMgy}
              onChange={(e) => onChange({ ctdiVolMgy: e.target.value })}
              placeholder="≤ 3,0"
              className={`w-full px-2.5 py-2 text-[13px] font-mono tabular-nums rounded-md bg-[#0B101A] border text-slate-100 placeholder:text-slate-600 focus:outline-none ${
                ctdiExceeded
                  ? 'border-amber-500 text-amber-200 focus:border-amber-400'
                  : 'border-[#283650] focus:border-sky-500'
              }`}
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs text-slate-400">DLP (mGy·cm)</label>
            <input
              type="text"
              inputMode="decimal"
              value={technique.dlpMgyCm}
              onChange={(e) => onChange({ dlpMgyCm: e.target.value })}
              placeholder="np. 78"
              className="w-full px-2.5 py-2 text-[13px] font-mono tabular-nums rounded-md bg-[#0B101A] border border-[#283650] text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs text-slate-400">SSDE (mGy)</label>
            <input
              type="text"
              inputMode="decimal"
              value={technique.ssdeMgy}
              onChange={(e) => onChange({ ssdeMgy: e.target.value })}
              placeholder="np. 2,1"
              className="w-full px-2.5 py-2 text-[13px] font-mono tabular-nums rounded-md bg-[#0B101A] border border-[#283650] text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        {ctdiExceeded && (
          <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-md bg-amber-950/40 border border-amber-600/60 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>Uwaga dawka:</strong> CTDIvol przekracza 3,0 mGy (wartość referencyjna dla
              protokołu niskodawkowego NDTK przy standardowej budowie ciała).
            </span>
          </div>
        )}
      </div>

      {/* Technical Quality & Missing Priors */}
      <div className="p-4 rounded-md bg-[#111724] border border-[#222E44] space-y-4">
        <div className="space-y-2">
          <div className="text-[13px] font-semibold text-slate-200">Jakość techniczna badania</div>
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
                className={`px-3 py-2 rounded-md border text-xs font-medium transition-colors ${
                  technique.quality === q.id
                    ? q.id === 'nondiagnostic'
                      ? 'bg-violet-950/60 border-violet-500 text-violet-200'
                      : 'bg-[#192A44] border-sky-500 text-sky-200'
                    : 'bg-[#0D131F] border-[#24314A] text-slate-400 hover:text-slate-200'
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
              className="w-full px-3 py-2 text-[13px] rounded-md bg-[#0B101A] border border-[#283650] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
          )}
        </div>

        <label className="flex items-start gap-2.5 pt-2 border-t border-[#1E2A3F] cursor-pointer">
          <input
            type="checkbox"
            checked={technique.missingPriorExams}
            onChange={(e) => onChange({ missingPriorExams: e.target.checked })}
            className="mt-0.5 rounded accent-violet-500"
          />
          <span className="text-[13px] text-slate-200">
            Brak badań poprzednich niezbędnych do oceny porównawczej{' '}
            <span className="font-mono text-xs text-violet-300">-&gt; Kat. 0</span>
          </span>
        </label>

        <div className="pt-3 border-t border-[#1E2A3F] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs font-medium text-slate-300">
              Wpis ręczny — dodatkowa uwaga techniczna (opcjonalnie)
            </label>
            {technique.customNote.trim() && (
              <button
                type="button"
                onClick={() => onChange({ customNote: '' })}
                className="text-[11px] text-slate-400 hover:text-slate-200"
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
            className="w-full px-3 py-2 text-[13px] rounded-md bg-[#0B101A] border border-[#283650] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
