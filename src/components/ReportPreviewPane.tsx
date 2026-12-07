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
  Undo2,
} from 'lucide-react';
import { LungRadsCategory, LungRadsEvaluation, QaWarning } from '../types/ndtk';

interface ReportPreviewPaneProps {
  evaluation: LungRadsEvaluation;
  warnings: QaWarning[];
  reportText: string;
  isManuallyEdited: boolean;
  onManualEdit: (text: string) => void;
  onRestoreFromClicks: () => void;
  onResetAllNormal: () => void;
}

const CAT_CARD_TONE: Record<LungRadsCategory, { border: string; bg: string; badgeText: string }> = {
  '0': {
    border: 'border-violet-500/60',
    bg: 'bg-violet-950/30',
    badgeText: 'text-violet-300',
  },
  '1': {
    border: 'border-emerald-500/50',
    bg: 'bg-emerald-950/25',
    badgeText: 'text-emerald-300',
  },
  '2': {
    border: 'border-teal-500/50',
    bg: 'bg-teal-950/25',
    badgeText: 'text-teal-300',
  },
  '3': {
    border: 'border-amber-500/60',
    bg: 'bg-amber-950/30',
    badgeText: 'text-amber-300',
  },
  '4A': {
    border: 'border-orange-500/60',
    bg: 'bg-orange-950/30',
    badgeText: 'text-orange-300',
  },
  '4B': {
    border: 'border-rose-500/70',
    bg: 'bg-rose-950/35',
    badgeText: 'text-rose-300',
  },
  '4X': {
    border: 'border-rose-400',
    bg: 'bg-rose-950/45',
    badgeText: 'text-rose-200',
  },
};

export function ReportPreviewPane({
  evaluation,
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

  const tone = CAT_CARD_TONE[evaluation.finalCategory];
  const errorCount = warnings.filter((w) => w.severity === 'error').length;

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
      <aside className="h-full flex flex-col bg-[#0D131E] border-l border-[#222D42] overflow-hidden">
        {/* Top Summary Card: Lung-RADS v2022 + SIMP Recommendation */}
        <div className="p-4 border-b border-[#202B3F] space-y-3 shrink-0">
          <div className={`p-3.5 rounded-md border ${tone.border} ${tone.bg} space-y-1.5`}>
            <div className="flex items-baseline justify-between gap-3">
              <div className="text-xs text-slate-400">
                ACR Lung-RADS v2022{' '}
                {evaluation.isManualOverride ? '· nadpisanie ręczne' : '· wyliczenie automatyczne'}
              </div>
              {evaluation.keyFindingCodes.length > 0 && (
                <div className="text-xs font-mono text-slate-300">
                  Zmiany: {evaluation.keyFindingCodes.join(', ')}
                </div>
              )}
            </div>

            <div className="flex items-baseline gap-3">
              <span className={`text-2xl font-mono font-bold tabular-nums ${tone.badgeText}`}>
                Kategoria {evaluation.categoryDisplay}
              </span>
              {evaluation.hasModifierS && (
                <span className="text-xs font-medium text-amber-300">
                  + {evaluation.activeSFindings.length} znalezisk(o) S
                </span>
              )}
            </div>

            <div className="text-xs text-slate-200 leading-snug pt-0.5">
              <span className="text-slate-400">Zalecenie SIMP: </span>
              {evaluation.recommendation}
            </div>
          </div>

          {/* Pre-RIS QA Validator Banner */}
          {warnings.length > 0 ? (
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
              {warnings.map((w) => (
                <div
                  key={w.id}
                  className={`px-3 py-2 rounded-md border text-xs flex items-start gap-2 ${
                    w.severity === 'error'
                      ? 'bg-rose-950/45 border-rose-500/70 text-rose-200'
                      : 'bg-amber-950/40 border-amber-500/60 text-amber-200'
                  }`}
                >
                  {w.severity === 'error' ? (
                    <AlertOctagon className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold leading-snug">{w.title}</div>
                    <div className="text-[11px] opacity-85 mt-0.5 leading-snug">{w.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-3 py-2 rounded-md bg-emerald-950/25 border border-emerald-700/40 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>Walidator Pre-RIS QA: opis kompletny, brak błędów krytycznych.</span>
            </div>
          )}
        </div>

        {/* Editable Plain-Text RIS Preview Area */}
        <div className="flex-1 flex flex-col min-h-0 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 shrink-0">
            <div className="text-xs font-medium text-slate-300 truncate">
              Podgląd opisu (czysty tekst UTF-8)
              {isManuallyEdited && (
                <span className="ml-2 text-amber-300 font-normal">· edytowano ręcznie</span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isManuallyEdited && (
                <button
                  type="button"
                  onClick={onRestoreFromClicks}
                  className="px-2.5 py-1 text-xs font-medium rounded bg-[#182438] hover:bg-[#22324D] border border-amber-500/50 text-amber-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Undo2 className="w-3 h-3" />
                  <span>Przywróć z kliknięć</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                title="Powiększ podgląd opisu na całą stronę"
                className="px-2.5 py-1 text-xs font-medium rounded bg-[#141E30] hover:bg-[#1D2B44] border border-[#2A3B59] text-sky-300 flex items-center gap-1.5 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Na całą stronę</span>
              </button>
            </div>
          </div>

          <textarea
            value={reportText}
            onChange={(e) => onManualEdit(e.target.value)}
            spellCheck={false}
            aria-label="Edytowalny podgląd opisu NDTK do RIS"
            className="flex-1 w-full resize-none rounded-md bg-[#090D15] border border-[#24314A] focus:border-sky-500 focus:outline-none p-3.5 font-mono text-[12.5px] leading-relaxed text-slate-200 tabular-nums [tab-size:4]"
          />
        </div>

        {/* Bottom Action Bar: Copy to RIS + Reset */}
        <div className="p-4 pt-2 border-t border-[#202B3F] shrink-0 space-y-2">
          <button
            type="button"
            onClick={handleCopyPlainText}
            className={`w-full py-2.5 px-4 rounded-md font-semibold text-[13.5px] flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
              copied
                ? 'bg-emerald-500 text-slate-950'
                : errorCount > 0
                ? 'bg-sky-600 hover:bg-sky-500 text-slate-950'
                : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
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
            className={`w-full py-2 px-3 rounded-md text-xs font-medium border flex items-center justify-center gap-1.5 transition-colors ${
              confirmReset
                ? 'bg-rose-950/60 border-rose-500 text-rose-200'
                : 'bg-[#121927] hover:bg-[#192336] border-[#25334C] text-slate-300'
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
          className="fixed inset-0 z-50 bg-[#0B0F17] flex flex-col overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Pełnoekranowy edytor opisu NDTK"
        >
          {/* Fullscreen Header Bar */}
          <div className="shrink-0 bg-[#0E1420] border-b border-[#222D42] px-5 py-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 min-w-0">
              <span className={`text-base font-mono font-bold tabular-nums ${tone.badgeText}`}>
                Lung-RADS {evaluation.categoryDisplay}
              </span>
              <span className="text-xs text-slate-400 hidden md:inline">·</span>
              <span className="text-xs text-slate-300 truncate max-w-xl hidden md:inline">
                {evaluation.recommendation}
              </span>
              {isManuallyEdited && (
                <span className="text-xs text-amber-300">· edytowano ręcznie</span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isManuallyEdited && (
                <button
                  type="button"
                  onClick={onRestoreFromClicks}
                  className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#182438] hover:bg-[#22324D] border border-amber-500/50 text-amber-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Przywróć z kliknięć</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyPlainText}
                className={`px-4 py-1.5 rounded-md font-semibold text-xs flex items-center gap-2 transition-colors whitespace-nowrap ${
                  copied
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>
                  {copied ? 'Skopiowano do schowka!' : 'Kopiuj gotowy opis do RIS'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#151F31] hover:bg-[#1E2C45] border border-[#2C3E5E] text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Minimize2 className="w-3.5 h-3.5 text-sky-400" />
                <span>Zmniejsz (Esc)</span>
              </button>
            </div>
          </div>

          {/* Fullscreen QA Warnings Strip (if any) */}
          {warnings.length > 0 && (
            <div className="shrink-0 bg-[#0D131E] border-b border-[#202B3F] px-5 py-2.5">
              <div className="max-w-5xl mx-auto flex flex-wrap gap-2">
                {warnings.map((w) => (
                  <div
                    key={w.id}
                    className={`px-3 py-1.5 rounded border text-xs flex items-center gap-2 ${
                      w.severity === 'error'
                        ? 'bg-rose-950/50 border-rose-500/70 text-rose-200'
                        : 'bg-amber-950/40 border-amber-500/60 text-amber-200'
                    }`}
                  >
                    {w.severity === 'error' ? (
                      <AlertOctagon className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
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
              className="flex-1 w-full max-w-5xl mx-auto resize-none rounded-md bg-[#090D15] border border-[#283854] focus:border-sky-500 focus:outline-none p-6 font-mono text-[14px] leading-relaxed text-slate-100 tabular-nums [tab-size:4]"
            />
          </div>
        </div>
      )}
    </>
  );
}

