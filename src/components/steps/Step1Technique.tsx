import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  RotateCcw,
} from 'lucide-react';
import { computeIntervalFromDate } from '../../engine/priorReportParser';
import {
  FollowupType,
  LungRadsCategory,
  PriorImportSummary,
  TechniqueState,
  TechnicalQuality,
} from '../../types/ndtk';

interface Step1TechniqueProps {
  technique: TechniqueState;
  priorImportSummary: PriorImportSummary | null;
  onChange: (patch: Partial<TechniqueState>) => void;
  onImportPriorReport: (rawText: string, manualPrevDateIso: string) => {
    ok: boolean;
    message?: string;
  };
  onClearPriorImport: () => void;
  onGoToLungsStep: () => void;
}

const CATEGORIES: LungRadsCategory[] = ['0', '1', '2', '3', '4A', '4B', '4X'];

export function Step1Technique({
  technique,
  priorImportSummary,
  onChange,
  onImportPriorReport,
  onClearPriorImport,
  onGoToLungsStep,
}: Step1TechniqueProps) {
  const [importOpen, setImportOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteDate, setPasteDate] = useState('');
  const [importError, setImportError] = useState('');

  const intervalInfo = technique.previousExamDate
    ? computeIntervalFromDate(technique.previousExamDate)
    : null;

  const handleImportSubmit = () => {
    if (!pasteText.trim()) {
      setImportError('Wklej treść poprzedniego opisu wygenerowanego w tej aplikacji.');
      return;
    }
    const res = onImportPriorReport(pasteText, pasteDate);
    if (!res.ok) {
      setImportError(
        res.message ||
          'Nie rozpoznano danych Lung-RADS ani guzków w wklejonym tekście. Sprawdź, czy skopiowano cały opis.'
      );
      return;
    }
    setImportError('');
    setPasteText('');
    setPasteDate('');
    setImportOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Prior Report Paste & Import Panel */}
      <div className="rounded-2xl glass-card overflow-hidden">
        <button
          type="button"
          onClick={() => setImportOpen((prev) => !prev)}
          className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-sky-500/[0.04] dark:hover:bg-sky-400/[0.06] transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-xl bg-sky-500/12 dark:bg-sky-400/15 border border-sky-500/30 flex items-center justify-center text-sky-700 dark:text-sky-300 shrink-0">
              <ClipboardPaste className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-50">
                Wklej poprzedni opis z RIS (automatyczne badanie kontrolne)
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Wczyta guzki (I, II…), torbiele, oskrzela, poprzednią kategorię i znane znaleziska S
                — 100% lokalnie
              </div>
            </div>
          </div>
          {importOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        {importOpen && (
          <div className="px-4 pb-4 pt-2 border-t border-slate-900/10 dark:border-sky-200/12 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-5 space-y-1">
                <label className="block text-xs text-slate-600 dark:text-slate-400">
                  Data poprzedniego badania (opcjonalnie, do VDT i odstępu)
                </label>
                <input
                  type="date"
                  value={pasteDate}
                  onChange={(e) => setPasteDate(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-mono tabular-nums rounded-xl glass-input"
                />
              </div>
              <div className="sm:col-span-7 text-[11px] text-slate-500 dark:text-slate-400 pb-1">
                Jeśli data jest w nagłówku wklejonego tekstu („Data badania: DD.MM.RRRR”), zostanie
                wykryta automatycznie. Możesz ją też dopisać później poniżej.
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs text-slate-600 dark:text-slate-400">
                Treść poprzedniego opisu NDTK (Ctrl+V z RIS)
              </label>
              <textarea
                rows={5}
                value={pasteText}
                onChange={(e) => {
                  setPasteText(e.target.value);
                  if (importError) setImportError('');
                }}
                placeholder="Wklej cały tekst poprzedniego opisu NDTK z systemu RIS…"
                className="w-full px-3 py-2 text-xs font-mono leading-relaxed rounded-xl glass-input resize-y"
              />
            </div>

            {importError && (
              <div className="px-3 py-2 rounded-xl bg-rose-500/12 border border-rose-500/45 text-xs text-rose-700 dark:text-rose-200">
                {importError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setPasteText('');
                  setPasteDate('');
                  setImportError('');
                  setImportOpen(false);
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-xl glass-btn"
              >
                Anuluj
              </button>
              <button
                type="button"
                onClick={handleImportSubmit}
                className="px-4 py-1.5 text-xs font-semibold rounded-xl glass-primary-btn flex items-center gap-1.5"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>Wczytaj do badania kontrolnego</span>
              </button>
            </div>
          </div>
        )}

        {/* Active Import Confirmation Banner */}
        {priorImportSummary && (
          <div className="px-4 py-3 border-t border-emerald-500/30 bg-emerald-500/[0.08] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  Wczytano poprzedni opis:
                  {priorImportSummary.previousCategory &&
                    ` Kat. ${priorImportSummary.previousCategory}`}
                  {` · guzki: ${priorImportSummary.noduleCount}`}
                  {priorImportSummary.cystCount > 0 &&
                    ` · torbiele: ${priorImportSummary.cystCount}`}
                  {priorImportSummary.airwayCount > 0 &&
                    ` · oskrzela: ${priorImportSummary.airwayCount}`}
                  {priorImportSummary.knownSCount > 0 &&
                    ` · znane S: ${priorImportSummary.knownSCount}`}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {(priorImportSummary.noduleCount > 0 || priorImportSummary.cystCount > 0) && (
                  <button
                    type="button"
                    onClick={onGoToLungsStep}
                    className="px-2.5 py-1 rounded-full text-xs font-semibold glass-btn-active flex items-center gap-1"
                  >
                    <span>Porównaj w Kroku 2</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClearPriorImport}
                  title="Wyczyść wczytane dane i wróć do czystego formularza"
                  className="px-2.5 py-1 rounded-full text-xs font-medium glass-btn text-slate-600 dark:text-slate-300 flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Cofnij</span>
                </button>
              </div>
            </div>

            {priorImportSummary.notes.length > 0 && (
              <ul className="text-[11px] text-slate-700 dark:text-slate-300 space-y-0.5 pl-6 list-disc">
                {priorImportSummary.notes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
              Parametry badania kontrolnego i porównania (Szablon 2)
            </h3>
            {intervalInfo && (
              <span className="text-xs font-mono tabular-nums text-sky-700 dark:text-sky-300 glass-subcard px-2.5 py-0.5 rounded-full">
                Odstęp: {intervalInfo.monthsFormatted} mies. ({intervalInfo.days} dni)
              </span>
            )}
          </div>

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
            <span className="font-mono text-xs text-violet-700 dark:text-violet-300">
              -&gt; Kat. 0
            </span>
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
