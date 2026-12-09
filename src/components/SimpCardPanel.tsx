import { useMemo, useState } from 'react';
import { Calendar, Check, Copy, FileSpreadsheet } from 'lucide-react';
import { expandLocationCode, toRoman } from '../data/defaultCatalog';
import { computeMeanDiameter, formatMm } from '../engine/lungRads2022';
import { formatIsoToPolishDate } from '../engine/priorReportParser';
import { LungRadsCategory, LungRadsEvaluation, ReportState } from '../types/ndtk';

interface SimpCardPanelProps {
  state: ReportState;
  evaluation: LungRadsEvaluation;
  onChangeExamDate: (isoDate: string) => void;
}

export function addMonthsToIsoDate(isoDate: string, months: number): string {
  const m = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  const year = Number(m[1]);
  const monthIdx = Number(m[2]) - 1;
  const day = Number(m[3]);
  const target = new Date(year, monthIdx + months, 1);
  const lastDayOfTargetMonth = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const clampedDay = Math.min(day, lastDayOfTargetMonth);
  const finalDate = new Date(target.getFullYear(), target.getMonth(), clampedDay);
  const yyyy = finalDate.getFullYear();
  const mm = String(finalDate.getMonth() + 1).padStart(2, '0');
  const dd = String(finalDate.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function computeSimpNextControlInfo(
  category: LungRadsCategory,
  examDateIso: string
): { label: string; targetDateText: string } {
  const hasDate = /^\d{4}-\d{2}-\d{2}$/.test(examDateIso.trim());

  if (category === '1' || category === '2') {
    const nextIso = hasDate ? addMonthsToIsoDate(examDateIso, 12) : '';
    return {
      label: 'Kontrolne NDTK za 12 mies.',
      targetDateText: nextIso ? formatIsoToPolishDate(nextIso) : 'za 12 mies. od daty badania',
    };
  }
  if (category === '3') {
    const nextIso = hasDate ? addMonthsToIsoDate(examDateIso, 6) : '';
    return {
      label: 'Kontrolne NDTK za 6 mies.',
      targetDateText: nextIso ? formatIsoToPolishDate(nextIso) : 'za 6 mies. od daty badania',
    };
  }
  if (category === '4A') {
    const nextIso = hasDate ? addMonthsToIsoDate(examDateIso, 3) : '';
    return {
      label: 'Kontrolne NDTK za 3 mies.',
      targetDateText: nextIso ? formatIsoToPolishDate(nextIso) : 'za 3 mies. od daty badania',
    };
  }
  if (category === '0') {
    const d1 = hasDate ? addMonthsToIsoDate(examDateIso, 1) : '';
    const d3 = hasDate ? addMonthsToIsoDate(examDateIso, 3) : '';
    return {
      label: 'Kontrolne NDTK za 1–3 mies. / uzupełnienie',
      targetDateText:
        d1 && d3
          ? `${formatIsoToPolishDate(d1)} – ${formatIsoToPolishDate(d3)}`
          : 'za 1–3 mies. od daty badania',
    };
  }
  return {
    label: 'Dalsza diagnostyka pogłębiona (TK+K / PET-TK / biopsja)',
    targetDateText: 'Tryb pilny / konsylium wielodyscyplinarne',
  };
}

export function buildSimpSummaryPlainText(
  state: ReportState,
  evaluation: LungRadsEvaluation
): string {
  const examDatePl = formatIsoToPolishDate(state.technique.examDateIso) || 'nie podano';
  const nextCtrl = computeSimpNextControlInfo(
    evaluation.finalCategory,
    state.technique.examDateIso
  );
  const rec = state.customRecommendation.trim() || evaluation.recommendation;

  const lines: string[] = [
    'KARTA DANYCH SIMP NFZ — NDTK (ACR Lung-RADS v2022)',
    `Data badania NDTK: ${examDatePl}`,
    `Tryb badania: ${
      state.technique.templateMode === 'followup' ? 'Badanie kontrolne' : 'Badanie wyjściowe'
    }`,
    `Kategoria Lung-RADS v2022: ${evaluation.categoryDisplay} (bazowa: ${evaluation.finalCategory}; Modyfikator S: ${
      evaluation.hasModifierS ? 'TAK' : 'NIE'
    })`,
    `Termin kolejnego badania / postępowanie: ${nextCtrl.targetDateText} (${nextCtrl.label})`,
    `Zalecenie: ${rec}`,
  ];

  // Key / dominant active nodules
  const activeNodules = state.nodules.filter(
    (n) => !n.resolvedInflammatory && n.dynamics !== 'resolved'
  );
  if (activeNodules.length > 0) {
    lines.push('Guzki płuc (zmiany aktywne):');
    activeNodules.forEach((nodule) => {
      const idx = state.nodules.findIndex((x) => x.id === nodule.id);
      const code = toRoman(idx + 1);
      const cat = evaluation.entityAssessments[nodule.id]?.category || '2';
      const mean = computeMeanDiameter(nodule.longAxisMm, nodule.shortAxisMm);
      const meanTxt = mean !== null ? `śr. ${formatMm(mean)} mm` : 'brak śr.';
      const volTxt = nodule.volumeMm3.trim() ? `${nodule.volumeMm3.trim()} mm³` : 'brak wolumetrii';
      const vdtTxt = nodule.vdtDays.trim() ? `, VDT ${nodule.vdtDays.trim()} dni` : '';
      lines.push(
        `- Guzek ${code} [${cat}]: ${expandLocationCode(nodule.locationCode)}, ${meanTxt}, obj. ${volTxt}${vdtTxt}`
      );
    });
  } else {
    lines.push('Guzki płuc: brak istotnych guzków aktywnych.');
  }

  // Modifier S by organ
  if (evaluation.activeSFindings.length > 0) {
    lines.push('Modyfikator S wg narządów:');
    evaluation.activeSFindings.forEach((s) => {
      lines.push(`- ${s.sourceSection}: ${s.label} — ${s.recommendation}`);
    });
  } else {
    lines.push('Modyfikator S: brak aktywnych znalezisk.');
  }

  return lines.join('\n');
}

export function SimpCardPanel({ state, evaluation, onChangeExamDate }: SimpCardPanelProps) {
  const [copied, setCopied] = useState(false);

  const nextCtrl = useMemo(
    () => computeSimpNextControlInfo(evaluation.finalCategory, state.technique.examDateIso),
    [evaluation.finalCategory, state.technique.examDateIso]
  );

  // Find dominant active nodule (highest severity rank)
  const dominantNodule = useMemo(() => {
    const active = state.nodules
      .map((nodule, idx) => ({
        nodule,
        idx,
        assessment: evaluation.entityAssessments[nodule.id],
      }))
      .filter((x) => !x.nodule.resolvedInflammatory && x.nodule.dynamics !== 'resolved');
    if (active.length === 0) return null;
    const rank: Record<LungRadsCategory, number> = {
      '0': 0,
      '1': 1,
      '2': 2,
      '3': 3,
      '4A': 4,
      '4B': 5,
      '4X': 6,
    };
    active.sort(
      (a, b) =>
        (rank[b.assessment?.category || '2'] ?? 0) - (rank[a.assessment?.category || '2'] ?? 0)
    );
    return active[0];
  }, [state.nodules, evaluation.entityAssessments]);

  const handleCopySimp = async () => {
    const payload = buildSimpSummaryPlainText(state, evaluation);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(payload);
      } else {
        const ta = document.createElement('textarea');
        ta.value = payload;
        ta.className = 'fixed opacity-0 pointer-events-none';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const dominantMean = dominantNodule
    ? computeMeanDiameter(dominantNodule.nodule.longAxisMm, dominantNodule.nodule.shortAxisMm)
    : null;

  return (
    <div className="p-4 rounded-2xl glass-card space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
          <div>
            <h3 className="text-[13px] font-semibold text-slate-900 dark:text-slate-50">
              Karta danych SIMP NFZ (1 klik do systemu sprawozdawczego)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Gotowe pola do przepisania lub wklejenia w SIMP wraz z kalendarzową datą kontroli.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopySimp}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
            copied
              ? 'bg-emerald-500 text-white dark:text-slate-950'
              : 'glass-primary-btn'
          }`}
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Skopiowano kartę SIMP' : 'Kopiuj kartę SIMP'}</span>
        </button>
      </div>

      {/* Compact Structured SIMP Fields Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="p-2.5 rounded-xl glass-subcard space-y-1">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Kod kategorii SIMP</div>
          <div className="text-base font-mono font-bold tabular-nums text-sky-700 dark:text-sky-300">
            {evaluation.categoryDisplay}
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-300">
            Bazowa: {evaluation.finalCategory} · Mod. S: {evaluation.hasModifierS ? 'TAK' : 'NIE'}
          </div>
        </div>

        <div className="p-2.5 rounded-xl glass-subcard space-y-1">
          <label className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
            <Calendar className="w-3 h-3 text-sky-600 dark:text-sky-400" />
            <span>Data badania bieżącego</span>
          </label>
          <input
            type="date"
            value={state.technique.examDateIso}
            onChange={(e) => onChangeExamDate(e.target.value)}
            className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-lg glass-input"
          />
        </div>

        <div className="p-2.5 rounded-xl glass-subcard space-y-1 sm:col-span-2">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Zalecany termin kolejnej kontroli (kalendarzowo)
          </div>
          <div className="text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {nextCtrl.targetDateText}
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-300">{nextCtrl.label}</div>
        </div>
      </div>

      {/* Dominant Nodule + Active S Findings summary rows */}
      <div className="pt-2.5 border-t border-slate-900/10 dark:border-sky-200/12 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="space-y-1">
          <div className="font-semibold text-slate-700 dark:text-slate-200">
            Najistotniejszy guzek płuca
          </div>
          {dominantNodule ? (
            <div className="text-slate-600 dark:text-slate-300 font-mono tabular-nums leading-relaxed">
              Guzek {toRoman(dominantNodule.idx + 1)} [Kat.{' '}
              {dominantNodule.assessment?.category || '2'}] ·{' '}
              {dominantNodule.nodule.locationCode || 'brak segmentu'} ·{' '}
              {dominantMean !== null ? `śr. ${formatMm(dominantMean)} mm` : 'brak śr.'} ·{' '}
              {dominantNodule.nodule.volumeMm3.trim()
                ? `${dominantNodule.nodule.volumeMm3.trim()} mm³`
                : 'brak mm³'}
              {dominantNodule.nodule.vdtDays.trim()
                ? ` · VDT ${dominantNodule.nodule.vdtDays.trim()} dni`
                : ''}
            </div>
          ) : (
            <div className="text-slate-500 dark:text-slate-400">
              Brak aktywnych guzków w miąższu płuc.
            </div>
          )}
        </div>

        <div className="space-y-1">
          <div className="font-semibold text-slate-700 dark:text-slate-200">
            Modyfikator S wg narządów ({evaluation.activeSFindings.length})
          </div>
          {evaluation.activeSFindings.length > 0 ? (
            <ul className="space-y-0.5 text-slate-600 dark:text-slate-300">
              {evaluation.activeSFindings.map((s) => (
                <li key={s.id} className="leading-snug">
                  <span className="font-medium text-amber-700 dark:text-amber-300">
                    {s.sourceSection}:
                  </span>{' '}
                  {s.label}
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-slate-500 dark:text-slate-400">
              Brak aktywnych znalezisk dodatkowych S.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
