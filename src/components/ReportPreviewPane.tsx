import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Maximize2,
  Minimize2,
  RotateCcw,
  Type,
  Undo2,
} from 'lucide-react';
import { LungRadsCategory, LungRadsEvaluation, QaWarning } from '../types/ndtk';

type ReportFontId = 'arial' | 'times' | 'calibri' | 'georgia' | 'verdana' | 'courier';
type ReportFontSize = 11 | 12 | 13 | 14 | 15 | 16 | 18 | 20;

const REPORT_FONT_STORAGE_KEY = 'ndtk_report_font_v1';
const REPORT_FONT_SIZE_STORAGE_KEY = 'ndtk_report_font_size_v1';

const REPORT_FONT_OPTIONS: Array<{ id: ReportFontId; label: string; familyClass: string }> = [
  { id: 'arial', label: 'Arial', familyClass: 'report-font-arial' },
  { id: 'times', label: 'Times New Roman', familyClass: 'report-font-times' },
  { id: 'calibri', label: 'Calibri', familyClass: 'report-font-calibri' },
  { id: 'georgia', label: 'Georgia', familyClass: 'report-font-georgia' },
  { id: 'verdana', label: 'Verdana', familyClass: 'report-font-verdana' },
  { id: 'courier', label: 'Courier New', familyClass: 'report-font-courier' },
];

const REPORT_FONT_SIZES: Array<{ size: ReportFontSize; className: string }> = [
  { size: 11, className: 'text-[11px]' },
  { size: 12, className: 'text-[12px]' },
  { size: 13, className: 'text-[13px]' },
  { size: 14, className: 'text-[14px]' },
  { size: 15, className: 'text-[15px]' },
  { size: 16, className: 'text-[16px]' },
  { size: 18, className: 'text-[18px]' },
  { size: 20, className: 'text-[20px]' },
];

function getInitialReportFont(): ReportFontId {
  try {
    const saved = localStorage.getItem(REPORT_FONT_STORAGE_KEY);
    if (REPORT_FONT_OPTIONS.some((opt) => opt.id === saved)) {
      return saved as ReportFontId;
    }
  } catch {
    // ignore storage errors
  }
  return 'arial';
}

function getInitialReportFontSize(): ReportFontSize {
  try {
    const saved = Number(localStorage.getItem(REPORT_FONT_SIZE_STORAGE_KEY));
    if (REPORT_FONT_SIZES.some((opt) => opt.size === saved)) {
      return saved as ReportFontSize;
    }
  } catch {
    // ignore storage errors
  }
  return 13;
}

interface ReportPreviewPaneProps {
  evaluation: LungRadsEvaluation;
  customRecommendation?: string;
  warnings: QaWarning[];
  reportText: string;
  isManuallyEdited: boolean;
  onManualEdit: (text: string) => void;
  onRestoreFromClicks: () => void;
  onResetAllNormal: () => void;
}

const CAT_CARD_TONE: Record<LungRadsCategory, { border: string; bg: string; badgeText: string }> = {
  '0': {
    border: 'border-violet-500/45 dark:border-violet-400/50',
    bg: 'bg-violet-500/10 dark:bg-violet-500/15',
    badgeText: 'text-violet-700 dark:text-violet-300',
  },
  '1': {
    border: 'border-emerald-500/45 dark:border-emerald-400/45',
    bg: 'bg-emerald-500/10 dark:bg-emerald-500/12',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
  },
  '2': {
    border: 'border-teal-500/45 dark:border-teal-400/45',
    bg: 'bg-teal-500/10 dark:bg-teal-500/12',
    badgeText: 'text-teal-700 dark:text-teal-300',
  },
  '3': {
    border: 'border-amber-500/50 dark:border-amber-400/50',
    bg: 'bg-amber-500/10 dark:bg-amber-500/14',
    badgeText: 'text-amber-700 dark:text-amber-300',
  },
  '4A': {
    border: 'border-orange-500/50 dark:border-orange-400/50',
    bg: 'bg-orange-500/10 dark:bg-orange-500/14',
    badgeText: 'text-orange-700 dark:text-orange-300',
  },
  '4B': {
    border: 'border-rose-500/55 dark:border-rose-400/55',
    bg: 'bg-rose-500/10 dark:bg-rose-500/16',
    badgeText: 'text-rose-700 dark:text-rose-300',
  },
  '4X': {
    border: 'border-rose-500/70 dark:border-rose-400/75',
    bg: 'bg-rose-500/14 dark:bg-rose-500/20',
    badgeText: 'text-rose-800 dark:text-rose-200',
  },
};

export function ReportPreviewPane({
  evaluation,
  customRecommendation,
  warnings,
  reportText,
  isManuallyEdited,
  onManualEdit,
  onRestoreFromClicks,
  onResetAllNormal,
}: ReportPreviewPaneProps) {
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [reportFont, setReportFont] = useState<ReportFontId>(getInitialReportFont);
  const [reportFontSize, setReportFontSize] = useState<ReportFontSize>(getInitialReportFontSize);

  const selectedFontMeta =
    REPORT_FONT_OPTIONS.find((opt) => opt.id === reportFont) ?? REPORT_FONT_OPTIONS[0];
  const selectedSizeIndex = Math.max(
    0,
    REPORT_FONT_SIZES.findIndex((opt) => opt.size === reportFontSize)
  );
  const selectedSizeClass = REPORT_FONT_SIZES[selectedSizeIndex]?.className ?? 'text-[13px]';
  const tone = CAT_CARD_TONE[evaluation.finalCategory];
  const errorCount = warnings.filter((w) => w.severity === 'error').length;
  const effectiveRecommendation = customRecommendation?.trim() || evaluation.recommendation;

  useEffect(() => {
    try {
      localStorage.setItem(REPORT_FONT_STORAGE_KEY, reportFont);
    } catch {
      // ignore storage errors
    }
  }, [reportFont]);

  useEffect(() => {
    try {
      localStorage.setItem(REPORT_FONT_SIZE_STORAGE_KEY, String(reportFontSize));
    } catch {
      // ignore storage errors
    }
  }, [reportFontSize]);

  const handleDecreaseFontSize = () => {
    if (selectedSizeIndex > 0) {
      setReportFontSize(REPORT_FONT_SIZES[selectedSizeIndex - 1].size);
    }
  };

  const handleIncreaseFontSize = () => {
    if (selectedSizeIndex < REPORT_FONT_SIZES.length - 1) {
      setReportFontSize(REPORT_FONT_SIZES[selectedSizeIndex + 1].size);
    }
  };

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  const handleCopyPlainText = async () => {
    try {
      // Strictly plain text UTF-8 for Alteris / AMMS / Eskulap / CliniNET RIS
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(reportText);
      } else {
        const ta = document.createElement('textarea');
        ta.value = reportText;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy already attempted
    }
  };

  const handleResetClick = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 3500);
      return;
    }
    setConfirmReset(false);
    onResetAllNormal();
  };

  return (
    <>
      <aside className="h-full flex flex-col glass-panel border-l border-slate-200/80 dark:border-sky-300/12 overflow-hidden">
        {/* Top Summary Card: Lung-RADS v2022 + SIMP Recommendation */}
        <div className="p-4 border-b border-slate-200/75 dark:border-sky-300/12 space-y-3 shrink-0">
          <div
            className={`p-3.5 rounded-2xl border backdrop-blur-md ${tone.border} ${tone.bg} space-y-1.5 shadow-sm`}
          >
            <div className="flex items-baseline justify-between gap-3">
              <div className="text-xs text-slate-600 dark:text-slate-300">
                ACR Lung-RADS v2022{' '}
                {evaluation.isManualOverride ? '· nadpisanie ręczne' : '· wyliczenie automatyczne'}
              </div>
              {evaluation.keyFindingCodes.length > 0 && (
                <div className="text-xs font-mono text-slate-700 dark:text-slate-200">
                  Zmiany: {evaluation.keyFindingCodes.join(', ')}
                </div>
              )}
            </div>

            <div className="flex items-baseline gap-3">
              <span className={`text-2xl font-mono font-bold tabular-nums ${tone.badgeText}`}>
                Kategoria {evaluation.categoryDisplay}
              </span>
              {evaluation.hasModifierS && (
                <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
                  + {evaluation.activeSFindings.length} znalezisk(o) S
                </span>
              )}
            </div>

            <div className="text-xs text-slate-800 dark:text-slate-100 leading-snug pt-0.5">
              <span className="text-slate-500 dark:text-slate-400">
                {customRecommendation?.trim() ? 'Zalecenie (własne): ' : 'Zalecenie SIMP: '}
              </span>
              {effectiveRecommendation}
            </div>
          </div>

          {/* Pre-RIS QA Validator Banner */}
          {warnings.length > 0 ? (
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
              {warnings.map((w) => (
                <div
                  key={w.id}
                  className={`px-3 py-2 rounded-xl border text-xs flex items-start gap-2 backdrop-blur-sm ${
                    w.severity === 'error'
                      ? 'bg-rose-500/12 border-rose-500/45 text-rose-800 dark:text-rose-200'
                      : 'bg-amber-500/12 border-amber-500/45 text-amber-800 dark:text-amber-200'
                  }`}
                >
                  {w.severity === 'error' ? (
                    <AlertOctagon className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold leading-snug">{w.title}</div>
                    <div className="text-[11px] opacity-90 mt-0.5 leading-snug">{w.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/35 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>Walidator Pre-RIS QA: opis kompletny, brak błędów krytycznych.</span>
            </div>
          )}
        </div>

        {/* Editable Plain-Text RIS Preview Area */}
        <div className="flex-1 flex flex-col min-h-0 p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
              Podgląd opisu (czysty tekst UTF-8)
              {isManuallyEdited && (
                <span className="ml-2 text-amber-700 dark:text-amber-300 font-normal">
                  · edytowano ręcznie
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <label
                className="glass-btn px-2 py-1 rounded-full flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-200"
                title="Wybierz klasyczną czcionkę podglądu opisu"
              >
                <Type className="w-3 h-3 text-sky-600 dark:text-sky-400 shrink-0" />
                <select
                  value={reportFont}
                  onChange={(e) => setReportFont(e.target.value as ReportFontId)}
                  aria-label="Czcionka wygenerowanego opisu"
                  className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer pr-0.5 text-slate-800 dark:text-slate-100"
                >
                  {REPORT_FONT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-white dark:bg-slate-900">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <div
                className="glass-btn rounded-full flex items-center overflow-hidden text-xs"
                role="group"
                aria-label="Wielkość czcionki opisu"
              >
                <button
                  type="button"
                  onClick={handleDecreaseFontSize}
                  disabled={selectedSizeIndex === 0}
                  title="Zmniejsz czcionkę opisu"
                  aria-label="Zmniejsz czcionkę opisu"
                  className="px-2 py-1 font-semibold hover:bg-sky-500/12 disabled:opacity-35 disabled:pointer-events-none transition-colors"
                >
                  A−
                </button>
                <span className="px-1.5 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-300 border-x border-slate-900/10 dark:border-sky-200/15">
                  {reportFontSize}
                </span>
                <button
                  type="button"
                  onClick={handleIncreaseFontSize}
                  disabled={selectedSizeIndex === REPORT_FONT_SIZES.length - 1}
                  title="Powiększ czcionkę opisu"
                  aria-label="Powiększ czcionkę opisu"
                  className="px-2 py-1 font-semibold hover:bg-sky-500/12 disabled:opacity-35 disabled:pointer-events-none transition-colors"
                >
                  A+
                </button>
              </div>

              {isManuallyEdited && (
                <button
                  type="button"
                  onClick={onRestoreFromClicks}
                  className="px-2.5 py-1 text-xs font-medium rounded-full border border-amber-500/50 bg-amber-500/12 hover:bg-amber-500/20 text-amber-800 dark:text-amber-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Undo2 className="w-3 h-3" />
                  <span>Przywróć z kliknięć</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                title="Powiększ podgląd opisu na cały ekran"
                aria-label="Powiększ podgląd opisu na cały ekran"
                className="glass-btn p-1.5 rounded-full text-sky-700 dark:text-sky-300 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <textarea
            value={reportText}
            onChange={(e) => onManualEdit(e.target.value)}
            spellCheck={false}
            aria-label="Edytowalny podgląd opisu NDTK do RIS"
            className={`glass-input flex-1 w-full resize-none rounded-xl p-3.5 leading-relaxed tabular-nums [tab-size:4] ${selectedFontMeta.familyClass} ${selectedSizeClass}`}
          />
        </div>

        {/* Bottom Action Bar: Copy to RIS + Reset */}
        <div className="p-4 pt-2 border-t border-slate-200/75 dark:border-sky-300/12 shrink-0 space-y-2">
          <button
            type="button"
            onClick={handleCopyPlainText}
            className={`w-full py-2.5 px-4 rounded-xl font-semibold text-[13.5px] flex items-center justify-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
              copied
                ? 'bg-emerald-500 hover:bg-emerald-400 text-white dark:text-slate-950 shadow-sm'
                : 'glass-primary-btn'
            }`}
          >
            {copied ? <Check className="w-4 h-4 stroke-[2.5]" /> : <Copy className="w-4 h-4" />}
            <span>
              {copied
                ? 'Skopiowano czysty tekst UTF-8 do schowka!'
                : errorCount > 0
                ? `Kopiuj gotowy opis do RIS (${errorCount} ostrz. QA)`
                : 'Kopiuj gotowy opis do RIS'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleResetClick}
            className={`w-full py-2 px-3 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-colors ${
              confirmReset
                ? 'bg-rose-500/15 border-rose-500/60 text-rose-800 dark:text-rose-200'
                : 'glass-btn text-slate-700 dark:text-slate-300'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>
              {confirmReset
                ? 'Kliknij ponownie, aby wyzerować formularz do normy (Lung-RADS 1)'
                : 'Wszystko w normie (reset)'}
            </span>
          </button>
        </div>
      </aside>

      {/* Fullscreen Report Editor Modal */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-50 app-glass-canvas flex flex-col overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Pełnoekranowy edytor opisu NDTK"
        >
          {/* Fullscreen Header Bar */}
          <div className="shrink-0 glass-bar px-5 py-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 min-w-0">
              <span className={`text-base font-mono font-bold tabular-nums ${tone.badgeText}`}>
                Lung-RADS {evaluation.categoryDisplay}
              </span>
              <span className="text-xs text-slate-400 hidden md:inline">·</span>
              <span className="text-xs text-slate-700 dark:text-slate-200 truncate max-w-xl hidden md:inline">
                {effectiveRecommendation}
              </span>
              {isManuallyEdited && (
                <span className="text-xs text-amber-700 dark:text-amber-300">
                  · edytowano ręcznie
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label
                className="glass-btn px-2.5 py-1.5 rounded-full flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-200"
                title="Wybierz klasyczną czcionkę podglądu opisu"
              >
                <Type className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                <select
                  value={reportFont}
                  onChange={(e) => setReportFont(e.target.value as ReportFontId)}
                  aria-label="Czcionka pełnoekranowego opisu"
                  className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer pr-0.5 text-slate-800 dark:text-slate-100"
                >
                  {REPORT_FONT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-white dark:bg-slate-900">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <div
                className="glass-btn rounded-full flex items-center overflow-hidden text-xs"
                role="group"
                aria-label="Wielkość czcionki pełnoekranowego opisu"
              >
                <button
                  type="button"
                  onClick={handleDecreaseFontSize}
                  disabled={selectedSizeIndex === 0}
                  title="Zmniejsz czcionkę opisu"
                  aria-label="Zmniejsz czcionkę opisu"
                  className="px-2.5 py-1.5 font-semibold hover:bg-sky-500/12 disabled:opacity-35 disabled:pointer-events-none transition-colors"
                >
                  A−
                </button>
                <span className="px-2 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-300 border-x border-slate-900/10 dark:border-sky-200/15">
                  {reportFontSize}
                </span>
                <button
                  type="button"
                  onClick={handleIncreaseFontSize}
                  disabled={selectedSizeIndex === REPORT_FONT_SIZES.length - 1}
                  title="Powiększ czcionkę opisu"
                  aria-label="Powiększ czcionkę opisu"
                  className="px-2.5 py-1.5 font-semibold hover:bg-sky-500/12 disabled:opacity-35 disabled:pointer-events-none transition-colors"
                >
                  A+
                </button>
              </div>

              {isManuallyEdited && (
                <button
                  type="button"
                  onClick={onRestoreFromClicks}
                  className="px-3 py-1.5 text-xs font-medium rounded-full border border-amber-500/50 bg-amber-500/12 hover:bg-amber-500/20 text-amber-800 dark:text-amber-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Przywróć z kliknięć</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyPlainText}
                className={`px-4 py-1.5 rounded-full font-semibold text-xs flex items-center gap-2 transition-all whitespace-nowrap ${
                  copied
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-white dark:text-slate-950'
                    : 'glass-primary-btn'
                }`}
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {copied ? 'Skopiowano do schowka!' : 'Kopiuj gotowy opis do RIS'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                title="Zmniejsz podgląd (Esc)"
                aria-label="Zmniejsz podgląd (Esc)"
                className="glass-btn px-2.5 py-1.5 text-xs font-medium rounded-full text-slate-700 dark:text-slate-200 flex items-center gap-1 whitespace-nowrap"
              >
                <Minimize2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>Esc</span>
              </button>
            </div>
          </div>

          {/* Fullscreen QA Warnings Strip (if any) */}
          {warnings.length > 0 && (
            <div className="shrink-0 glass-panel border-b border-slate-200/75 dark:border-sky-300/12 px-5 py-2.5">
              <div className="max-w-5xl mx-auto flex flex-wrap gap-2">
                {warnings.map((w) => (
                  <div
                    key={w.id}
                    className={`px-3 py-1.5 rounded-xl border text-xs flex items-center gap-2 ${
                      w.severity === 'error'
                        ? 'bg-rose-500/12 border-rose-500/45 text-rose-800 dark:text-rose-200'
                        : 'bg-amber-500/12 border-amber-500/45 text-amber-800 dark:text-amber-200'
                    }`}
                  >
                    {w.severity === 'error' ? (
                      <AlertOctagon className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    )}
                    <span className="font-medium">{w.title}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Fullscreen Editable Textarea */}
          <div className="flex-1 min-h-0 p-5 flex flex-col">
            <textarea
              value={reportText}
              onChange={(e) => onManualEdit(e.target.value)}
              spellCheck={false}
              autoFocus
              aria-label="Pełnoekranowy edytowalny opis NDTK do RIS"
              className={`glass-input flex-1 w-full max-w-5xl mx-auto resize-none rounded-2xl p-6 leading-relaxed tabular-nums [tab-size:4] shadow-lg ${selectedFontMeta.familyClass} ${selectedSizeClass}`}
            />
          </div>
        </div>
      )}
    </>
  );
}
