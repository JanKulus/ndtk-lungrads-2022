import { useState } from 'react';
import { Check, Copy, Plus, Table2, Trash2 } from 'lucide-react';
import { LOBE_SEGMENT_PRESETS, toRoman } from '../../data/defaultCatalog';
import { computeMeanDiameter, formatMm, parseDecimal } from '../../engine/lungRads2022';
import { recalculateNoduleMetrics } from '../../engine/priorReportParser';
import { buildNoduleDynamicsTableText } from '../../engine/reportGenerator';
import {
  AtypicalCyst,
  CatalogItem,
  EmphysemaGrade,
  EntityAssessment,
  InflammatoryFinding,
  InflammationType,
  LungNodule,
  LungRadsCategory,
  LungRadsEvaluation,
  NoduleDynamics,
  NoduleType,
  ReportState,
} from '../../types/ndtk';
import { CatalogPicker } from '../CatalogPicker';
import { NoduleTrendChart } from '../NoduleTrendChart';

interface Step2LungsProps {
  state: ReportState;
  evaluation: LungRadsEvaluation;
  assessments: Record<string, EntityAssessment>;
  catalog: CatalogItem[];
  onChangeState: (updater: (prev: ReportState) => ReportState) => void;
  onToggleCatalogItem: (id: string) => void;
  onUpdateCatalog: (updater: (prev: CatalogItem[]) => CatalogItem[]) => void;
}

const NODULE_TYPE_LABELS: Record<NoduleType, string> = {
  solid: 'Guzek lity',
  juxtapleural: 'Guzek przyopłucnowy',
  part_solid: 'Guzek częściowo lity (part-solid)',
  ggn: 'Guzek GGN (mleczna szyba)',
  benign: 'Guzek łagodny (Kat. 1)',
};

const CAT_TEXT_STYLE: Record<LungRadsCategory, string> = {
  '0': 'text-violet-700 dark:text-violet-300',
  '1': 'text-emerald-700 dark:text-emerald-300',
  '2': 'text-teal-700 dark:text-teal-300',
  '3': 'text-amber-700 dark:text-amber-300',
  '4A': 'text-orange-700 dark:text-orange-300',
  '4B': 'text-rose-700 dark:text-rose-300',
  '4X': 'text-rose-700 dark:text-rose-200',
};

const RIGHT_SEGMENTS = LOBE_SEGMENT_PRESETS.filter((p) => p.code.startsWith('PS'));
const LEFT_SEGMENTS = LOBE_SEGMENT_PRESETS.filter((p) => p.code.startsWith('LS'));
const PRESET_CODES = new Set(LOBE_SEGMENT_PRESETS.map((p) => p.code));

interface SegmentSelectProps {
  value: string;
  onChange: (val: string) => void;
  compact?: boolean;
}

function SegmentSelect({ value, onChange, compact = false }: SegmentSelectProps) {
  const trimmed = value.trim();
  const isCustomValue = trimmed !== '' && !PRESET_CODES.has(trimmed);
  const [customMode, setCustomMode] = useState(isCustomValue);
  const showCustomInput = customMode || isCustomValue;
  const selectValue = showCustomInput ? '__custom__' : trimmed;
  const textSize = compact ? 'text-xs' : 'text-[13px]';

  return (
    <div className="space-y-1.5">
      <select
        value={selectValue}
        onChange={(e) => {
          const next = e.target.value;
          if (next === '__custom__') {
            setCustomMode(true);
            if (PRESET_CODES.has(trimmed)) {
              onChange('');
            }
          } else {
            setCustomMode(false);
            onChange(next);
          }
        }}
        className={`w-full px-2.5 py-1.5 ${textSize} font-mono rounded-lg glass-input`}
      >
        <option value="">— wybierz segment —</option>
        <optgroup label="Płuco prawe (PS)">
          {RIGHT_SEGMENTS.map((p) => (
            <option key={p.code} value={p.code}>
              {p.label}
            </option>
          ))}
        </optgroup>
        <optgroup label="Płuco lewe (LS)">
          {LEFT_SEGMENTS.map((p) => (
            <option key={p.code} value={p.code}>
              {p.label}
            </option>
          ))}
        </optgroup>
        <option value="__custom__">Inna lokalizacja (wpisz ręcznie)…</option>
      </select>
      {showCustomInput && (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="np. na granicy PS1/PS2"
          className={`w-full px-2.5 py-1.5 ${textSize} rounded-lg glass-input`}
        />
      )}
    </div>
  );
}

function createNewNodule(type: NoduleType, isFollowup: boolean): LungNodule {
  return {
    id: `nod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type,
    locationCode: '',
    seriesImage: '',
    longAxisMm: '',
    shortAxisMm: '',
    volumeMm3: '',
    shape: 'okragly',
    margins: 'gladkie',
    calcification: 'brak',
    dynamics: isFollowup ? 'stable' : 'baseline',
    solidLongAxisMm: '',
    solidShortAxisMm: '',
    solidVolumeMm3: '',
    solidCompDynamics: 'unchanged',
    solidCompPrevMm: '',
    ggnDoublingInYear: false,
    juxtaPosition: 'przy_szczelinie',
    juxtaFissureDetail: '',
    juxtaShape: 'soczewkowaty',
    benignFeature: 'zwapnienie_calkowite',
    benignFatHu: '',
    benignDiagnosis: 'ziarniniak',
    prevMeanMm: '',
    baselineMeanMm: '',
    intervalMonths: '',
    volumeChangePct: '',
    vdtDays: '',
    prevCategory: '',
    resolvedInflammatory: false,
    customNote: '',
  };
}

function createNewCyst(isFollowup: boolean): AtypicalCyst {
  return {
    id: `cys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    locationCode: '',
    seriesImage: '',
    diameterMm: '',
    morphology: 'gruboscienna',
    wallThicknessMm: '2,5',
    wallType: 'asymetryczne',
    muralNodule: 'brak',
    muralNoduleMm: '',
    dynamics: isFollowup ? 'stable' : 'baseline',
    prevCategory: '',
    intervalMonths: '',
    customNote: '',
  };
}

export function Step2Lungs({
  state,
  evaluation,
  assessments,
  catalog,
  onChangeState,
  onToggleCatalogItem,
  onUpdateCatalog,
}: Step2LungsProps) {
  const isFollowup = state.technique.templateMode === 'followup';
  const [copiedTrendTable, setCopiedTrendTable] = useState(false);

  const handleCopyTrendTable = async () => {
    const txt = buildNoduleDynamicsTableText(state, evaluation);
    if (!txt) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(txt);
      } else {
        const ta = document.createElement('textarea');
        ta.value = txt;
        ta.className = 'fixed opacity-0 pointer-events-none';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedTrendTable(true);
      setTimeout(() => setCopiedTrendTable(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const toggleEmphysemaSubtype = (phrase: string) => {
    onChangeState((prev) => {
      const current = prev.emphysemaDetail.trim();
      if (!current) return { ...prev, emphysemaDetail: phrase };
      const parts = current
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
      const exists = parts.some((p) => p.toLowerCase() === phrase.toLowerCase());
      const nextParts = exists
        ? parts.filter((p) => p.toLowerCase() !== phrase.toLowerCase())
        : [...parts, phrase];
      return { ...prev, emphysemaDetail: nextParts.join(', ') };
    });
  };

  const addNodule = (type: NoduleType) => {
    onChangeState((prev) => ({
      ...prev,
      nodules: [...prev.nodules, createNewNodule(type, isFollowup)],
    }));
  };

  const updateNodule = (
    id: string,
    patch: Partial<LungNodule>,
    options?: { recalcFollowup?: boolean; autoDynamics?: boolean }
  ) => {
    onChangeState((prev) => ({
      ...prev,
      nodules: prev.nodules.map((n) => {
        if (n.id !== id) return n;
        const merged = { ...n, ...patch };
        if (options?.recalcFollowup && prev.technique.templateMode === 'followup') {
          return recalculateNoduleMetrics(merged, prev.technique.previousExamDate, {
            syncInterval: false,
            autoDynamics: options.autoDynamics ?? true,
            baselineExamDateIso: prev.technique.baselineExamDate,
          });
        }
        return merged;
      }),
    }));
  };

  const applyStableFromPrior = (nodule: LungNodule) => {
    onChangeState((prev) => ({
      ...prev,
      nodules: prev.nodules.map((n) => {
        if (n.id !== nodule.id) return n;
        const stableNodule: LungNodule = {
          ...n,
          longAxisMm: n.prevLongAxisMm || n.prevMeanMm || n.longAxisMm,
          shortAxisMm: n.prevShortAxisMm || n.prevMeanMm || n.shortAxisMm,
          volumeMm3: n.prevVolumeMm3 || n.volumeMm3,
          solidLongAxisMm:
            n.type === 'part_solid'
              ? n.prevSolidLongAxisMm || n.solidCompPrevMm || n.solidLongAxisMm
              : n.solidLongAxisMm,
          solidShortAxisMm:
            n.type === 'part_solid'
              ? n.prevSolidShortAxisMm || n.solidCompPrevMm || n.solidShortAxisMm
              : n.solidShortAxisMm,
          solidVolumeMm3:
            n.type === 'part_solid'
              ? n.prevSolidVolumeMm3 || n.solidVolumeMm3
              : n.solidVolumeMm3,
          dynamics: 'stable',
          solidCompDynamics: 'unchanged',
          resolvedInflammatory: false,
          volumeChangePct: n.prevVolumeMm3 ? '0' : n.volumeChangePct,
          vdtDays: '',
        };
        return recalculateNoduleMetrics(stableNodule, prev.technique.previousExamDate, {
          syncInterval: false,
          autoDynamics: false,
          baselineExamDateIso: prev.technique.baselineExamDate,
        });
      }),
    }));
  };

  const removeNodule = (id: string) => {
    onChangeState((prev) => ({
      ...prev,
      nodules: prev.nodules.filter((n) => n.id !== id),
    }));
  };

  const addCyst = () => {
    onChangeState((prev) => ({
      ...prev,
      cysts: [...prev.cysts, createNewCyst(isFollowup)],
    }));
  };

  const updateCyst = (id: string, patch: Partial<AtypicalCyst>) => {
    onChangeState((prev) => ({
      ...prev,
      cysts: prev.cysts.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const removeCyst = (id: string) => {
    onChangeState((prev) => ({
      ...prev,
      cysts: prev.cysts.filter((c) => c.id !== id),
    }));
  };

  const addInflammatory = (type: InflammationType) => {
    const item: InflammatoryFinding = {
      id: `inf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      locationCode: '',
      description: '',
    };
    onChangeState((prev) => ({
      ...prev,
      inflammatory: [...prev.inflammatory, item],
    }));
  };

  const updateInflammatory = (id: string, patch: Partial<InflammatoryFinding>) => {
    onChangeState((prev) => ({
      ...prev,
      inflammatory: prev.inflammatory.map((x) => (x.id === id ? { ...x, ...patch } : x)),
    }));
  };

  const removeInflammatory = (id: string) => {
    onChangeState((prev) => ({
      ...prev,
      inflammatory: prev.inflammatory.filter((x) => x.id !== id),
    }));
  };

  return (
    <div className="space-y-5">
      {/* Quick-Add Bar */}
      <div className="space-y-2">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Dodaj zmianę ogniskową płuc (każda numerowana osobno: I, II… / T1, T2…)
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => addNodule('solid')}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold glass-btn text-sky-700 dark:text-sky-200 border-sky-500/40 flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Lity</span>
          </button>
          <button
            type="button"
            onClick={() => addNodule('juxtapleural')}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold glass-btn text-teal-700 dark:text-teal-200 border-teal-500/40 flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Przyopłucnowy</span>
          </button>
          <button
            type="button"
            onClick={() => addNodule('part_solid')}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold glass-btn text-orange-700 dark:text-orange-200 border-orange-500/40 flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Part-solid</span>
          </button>
          <button
            type="button"
            onClick={() => addNodule('ggn')}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold glass-btn text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>GGN</span>
          </button>
          <button
            type="button"
            onClick={() => addNodule('benign')}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold glass-btn text-emerald-700 dark:text-emerald-200 border-emerald-500/40 flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Łagodny Kat. 1</span>
          </button>
          <button
            type="button"
            onClick={addCyst}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold glass-btn text-purple-700 dark:text-purple-200 border-purple-500/40 flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Torbiel atypowa (T)</span>
          </button>
        </div>
      </div>

      {/* Active Nodules List */}
      {state.nodules.length === 0 ? (
        <div className="px-4 py-3.5 rounded-2xl glass-card text-xs text-slate-600 dark:text-slate-400">
          Brak dodanych guzków — opis domyślny: płuca bez podejrzanych guzków (Lung-RADS 1). Kliknij
          powyżej, aby dodać guzek I.
        </div>
      ) : (
        <div className="space-y-3.5">
          {state.nodules.map((nodule, idx) => {
            const code = `${toRoman(idx + 1)}.`;
            const assessment = assessments[nodule.id];
            const cat = assessment?.category || '2';
            const mean = computeMeanDiameter(nodule.longAxisMm, nodule.shortAxisMm);
            const solidMean = computeMeanDiameter(nodule.solidLongAxisMm, nodule.solidShortAxisMm);
            const isResolved = nodule.resolvedInflammatory || nodule.dynamics === 'resolved';
            const missingVol = !isResolved && !nodule.volumeMm3.trim();
            const missingSolidVol =
              !isResolved && nodule.type === 'part_solid' && !nodule.solidVolumeMm3.trim();

            return (
              <div
                key={nodule.id}
                className="rounded-2xl glass-card overflow-hidden"
              >
                {/* Card Header */}
                <div className="px-4 py-2.5 bg-slate-900/[0.03] dark:bg-sky-300/[0.05] border-b border-slate-900/10 dark:border-sky-200/12 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[13px]">
                    <span className="font-mono font-bold text-sky-700 dark:text-sky-300">
                      {code}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-50">
                      {NODULE_TYPE_LABELS[nodule.type]}
                    </span>
                    <span className="text-slate-400" aria-hidden="true">
                      ·
                    </span>
                    <span className={`font-mono text-xs font-semibold ${CAT_TEXT_STYLE[cat]}`}>
                      Kat. {cat}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeNodule(nodule.id)}
                    className="text-xs text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 flex items-center gap-1 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Usuń</span>
                  </button>
                </div>

                {/* Card Body */}
                <div className="p-4 space-y-3.5">
                  {/* Prior-Report Reference & Multi-Exam Longitudinal Timeline */}
                  {nodule.importedFromPrior && (
                    <div className="px-3 py-2.5 rounded-xl bg-sky-500/10 border border-sky-500/30 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-slate-700 dark:text-slate-200 leading-snug">
                          <strong className="text-sky-700 dark:text-sky-300">Poprzednio:</strong>{' '}
                          {nodule.prevLongAxisMm && nodule.prevShortAxisMm
                            ? `${nodule.prevLongAxisMm} × ${nodule.prevShortAxisMm} mm`
                            : ''}
                          {nodule.prevMeanMm ? ` (śr. ${nodule.prevMeanMm} mm)` : ''}
                          {nodule.prevVolumeMm3 ? ` · obj. ${nodule.prevVolumeMm3} mm³` : ''}
                          {nodule.type === 'part_solid' && nodule.solidCompPrevMm
                            ? ` · komp. lita ${nodule.solidCompPrevMm} mm`
                            : ''}
                          {nodule.prevCategory ? ` · Kat. ${nodule.prevCategory}` : ''}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => applyStableFromPrior(nodule)}
                            className="px-2.5 py-1 rounded-full text-[11px] font-semibold glass-btn-active flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" />
                            <span>Stabilny (jak poprzednio)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateNodule(nodule.id, {
                                dynamics: 'resolved',
                                resolvedInflammatory: true,
                              })
                            }
                            className={`px-2.5 py-1 rounded-full text-[11px] font-medium ${
                              isResolved
                                ? 'bg-emerald-500/15 border border-emerald-500/50 text-emerald-700 dark:text-emerald-200'
                                : 'glass-btn text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            Ustąpił
                          </button>
                        </div>
                      </div>

                      {/* Chronological History Strip (when >= 2 prior exams tracked) */}
                      {nodule.history && nodule.history.length >= 2 && (
                        <div className="flex flex-wrap items-center gap-1 text-[11px] pt-1 border-t border-sky-500/20">
                          <span className="text-slate-500 dark:text-slate-400 font-medium mr-0.5">
                            Historia ({nodule.history.length}):
                          </span>
                          {nodule.history.map((pt, hIdx) => (
                            <span
                              key={`${pt.label}_${hIdx}`}
                              className="inline-flex items-center gap-1"
                            >
                              <span className="px-1.5 py-0.5 rounded-md bg-white/60 dark:bg-slate-900/50 border border-slate-900/10 dark:border-sky-200/15 font-mono tabular-nums text-slate-700 dark:text-slate-200">
                                {pt.label}: {pt.meanMm ? `${pt.meanMm} mm` : '?'}
                                {pt.volumeMm3 ? ` (${pt.volumeMm3} mm³)` : ''}
                                {pt.solidMeanMm ? ` [lita ${pt.solidMeanMm}]` : ''}
                              </span>
                              <span className="text-slate-400">→</span>
                            </span>
                          ))}
                          <span className="px-1.5 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/40 font-mono tabular-nums font-semibold text-sky-700 dark:text-sky-200">
                            Dziś: {mean !== null ? `${formatMm(mean)} mm` : 'wpisz'}
                            {nodule.volumeMm3.trim() ? ` (${nodule.volumeMm3.trim()} mm³)` : ''}
                          </span>
                        </div>
                      )}

                      {/* Automatic Longitudinal Trend Alert */}
                      {nodule.longitudinalAlert && (
                        <div
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium leading-snug ${
                            /wzrost|4B|4X|Podwojenie/i.test(nodule.longitudinalAlert)
                              ? 'bg-rose-500/12 border border-rose-500/40 text-rose-800 dark:text-rose-200'
                              : /Stabilny|Zmniejszenie|ustąpił/i.test(nodule.longitudinalAlert)
                              ? 'bg-emerald-500/12 border border-emerald-500/35 text-emerald-800 dark:text-emerald-200'
                              : 'bg-amber-500/12 border border-amber-500/35 text-amber-800 dark:text-amber-200'
                          }`}
                        >
                          {nodule.longitudinalAlert}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Row 1: Location & Series/Image & Dynamics */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-5 space-y-1">
                      <label className="block text-xs text-slate-500 dark:text-slate-400">
                        Segment płuca
                      </label>
                      <SegmentSelect
                        value={nodule.locationCode}
                        onChange={(val) => updateNodule(nodule.id, { locationCode: val })}
                      />
                    </div>

                    <div className="sm:col-span-3 space-y-1">
                      <label className="block text-xs text-slate-500 dark:text-slate-400">
                        Seria / obraz
                      </label>
                      <input
                        type="text"
                        value={nodule.seriesImage}
                        onChange={(e) => updateNodule(nodule.id, { seriesImage: e.target.value })}
                        placeholder="np. 3/142"
                        className="w-full px-2.5 py-1.5 text-[13px] font-mono tabular-nums rounded-lg glass-input"
                      />
                    </div>

                    <div className="sm:col-span-4 space-y-1">
                      <label className="block text-xs text-slate-500 dark:text-slate-400">
                        Dynamika
                      </label>
                      <select
                        value={nodule.dynamics}
                        onChange={(e) => {
                          const val = e.target.value as NoduleDynamics;
                          updateNodule(nodule.id, {
                            dynamics: val,
                            resolvedInflammatory: val === 'resolved',
                          });
                        }}
                        className="w-full px-2.5 py-1.5 text-[13px] rounded-lg glass-input"
                      >
                        <option value="baseline">Wyjściowy</option>
                        <option value="new">Nowy</option>
                        <option value="stable">Stabilny (bez zmian)</option>
                        <option value="growing">Rosnący (&gt;1,5 mm / ≤12 mies.)</option>
                        <option value="slow_growth">
                          {nodule.type === 'ggn'
                            ? 'Powolny wzrost (pozostaje Kat. 2)'
                            : 'Powolny wzrost w kolejnych badaniach (-> 4B)'}
                        </option>
                        <option value="shrinking">Zmniejszenie wymiaru</option>
                        <option value="resolved">Ustąpił (charakter zapalny)</option>
                      </select>
                    </div>
                  </div>

                  {/* Row 2: Dimensions (0.1 mm precision) & Volume */}
                  {!isResolved && (() => {
                    const prevMeanVal = parseDecimal(nodule.prevMeanMm);
                    const deltaMm =
                      mean !== null && prevMeanVal !== null
                        ? Math.round((mean - prevMeanVal) * 10) / 10
                        : null;
                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-3 space-y-1">
                          <label className="block text-xs text-slate-500 dark:text-slate-400">
                            {nodule.type === 'part_solid' ? 'Całość L (mm)' : 'Oś długa L (mm)'}
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={nodule.longAxisMm}
                            onChange={(e) =>
                              updateNodule(
                                nodule.id,
                                { longAxisMm: e.target.value },
                                { recalcFollowup: true }
                              )
                            }
                            placeholder={nodule.prevLongAxisMm ? `poprz. ${nodule.prevLongAxisMm}` : 'np. 6,5'}
                            className="w-full px-2.5 py-1.5 text-[13px] font-mono tabular-nums rounded-lg glass-input"
                          />
                        </div>

                        <div className="sm:col-span-3 space-y-1">
                          <label className="block text-xs text-slate-500 dark:text-slate-400">
                            {nodule.type === 'part_solid' ? 'Całość S (mm)' : 'Oś krótka S (mm)'}
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={nodule.shortAxisMm}
                            onChange={(e) =>
                              updateNodule(
                                nodule.id,
                                { shortAxisMm: e.target.value },
                                { recalcFollowup: true }
                              )
                            }
                            placeholder={nodule.prevShortAxisMm ? `poprz. ${nodule.prevShortAxisMm}` : 'np. 5,3'}
                            className="w-full px-2.5 py-1.5 text-[13px] font-mono tabular-nums rounded-lg glass-input"
                          />
                        </div>

                        <div className="sm:col-span-2 space-y-1">
                          <div className="flex items-center justify-between gap-1 text-xs text-slate-500 dark:text-slate-400">
                            <span>Śr. (0,1 mm)</span>
                            {deltaMm !== null && (
                              <span
                                className={`font-mono text-[10.5px] font-semibold tabular-nums ${
                                  deltaMm > 1.5
                                    ? 'text-rose-600 dark:text-rose-300'
                                    : deltaMm < -1.5
                                    ? 'text-emerald-600 dark:text-emerald-300'
                                    : 'text-teal-600 dark:text-teal-300'
                                }`}
                              >
                                {deltaMm > 0 ? `+${formatMm(deltaMm)}` : formatMm(deltaMm)}
                              </span>
                            )}
                          </div>
                          <div className="px-2.5 py-1.5 text-[13px] font-mono tabular-nums font-semibold rounded-lg glass-subcard text-sky-700 dark:text-sky-300">
                            {mean !== null ? `${formatMm(mean)} mm` : '—'}
                          </div>
                        </div>

                        <div className="sm:col-span-4 space-y-1">
                          <label className="block text-xs text-slate-500 dark:text-slate-400">
                            {nodule.type === 'part_solid'
                              ? 'Obj. całkowita (mm³)'
                              : 'Objętość wolumetryczna (mm³)'}
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={nodule.volumeMm3}
                            onChange={(e) =>
                              updateNodule(
                                nodule.id,
                                { volumeMm3: e.target.value },
                                { recalcFollowup: true, autoDynamics: false }
                              )
                            }
                            placeholder={nodule.prevVolumeMm3 ? `poprz. ${nodule.prevVolumeMm3}` : 'np. 124'}
                            className={`w-full px-2.5 py-1.5 text-[13px] font-mono tabular-nums rounded-lg glass-input ${
                              missingVol ? '!border-b-2 !border-b-amber-500/80 dark:!border-b-amber-400/80' : ''
                            }`}
                          />
                        </div>
                      </div>
                    );
                  })()}

                  {/* Part-solid: Separate Solid Component Row */}
                  {!isResolved && nodule.type === 'part_solid' && (
                    <div className="p-3 rounded-xl glass-subcard border-orange-500/30 space-y-3">
                      <div className="text-xs font-semibold text-orange-700 dark:text-orange-300">
                        Komponenta lita guzka częściowo litego
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-3 space-y-1">
                          <label className="block text-xs text-slate-500 dark:text-slate-400">
                            Komp. lita L (mm)
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={nodule.solidLongAxisMm}
                            onChange={(e) =>
                              updateNodule(
                                nodule.id,
                                { solidLongAxisMm: e.target.value },
                                { recalcFollowup: true }
                              )
                            }
                            placeholder={nodule.prevSolidLongAxisMm ? `poprz. ${nodule.prevSolidLongAxisMm}` : 'np. 4,2'}
                            className="w-full px-2.5 py-1.5 text-[13px] font-mono tabular-nums rounded-lg glass-input"
                          />
                        </div>
                        <div className="sm:col-span-3 space-y-1">
                          <label className="block text-xs text-slate-500 dark:text-slate-400">
                            Komp. lita S (mm)
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={nodule.solidShortAxisMm}
                            onChange={(e) =>
                              updateNodule(
                                nodule.id,
                                { solidShortAxisMm: e.target.value },
                                { recalcFollowup: true }
                              )
                            }
                            placeholder={nodule.prevSolidShortAxisMm ? `poprz. ${nodule.prevSolidShortAxisMm}` : 'np. 3,8'}
                            className="w-full px-2.5 py-1.5 text-[13px] font-mono tabular-nums rounded-lg glass-input"
                          />
                        </div>
                        <div className="sm:col-span-2 space-y-1">
                          <div className="text-xs text-slate-500 dark:text-slate-400">Śr. lita</div>
                          <div className="px-2.5 py-1.5 text-[13px] font-mono tabular-nums font-semibold rounded-lg glass-subcard text-orange-700 dark:text-orange-300">
                            {solidMean !== null ? `${formatMm(solidMean)} mm` : '—'}
                          </div>
                        </div>
                        <div className="sm:col-span-4 space-y-1">
                          <label className="block text-xs text-slate-500 dark:text-slate-400">
                            Obj. komp. litej (mm³)
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={nodule.solidVolumeMm3}
                            onChange={(e) =>
                              updateNodule(nodule.id, { solidVolumeMm3: e.target.value })
                            }
                            placeholder="np. 38"
                            className={`w-full px-2.5 py-1.5 text-[13px] font-mono tabular-nums rounded-lg glass-input ${
                              missingSolidVol ? '!border-b-2 !border-b-amber-500/80 dark:!border-b-amber-400/80' : ''
                            }`}
                          />
                        </div>
                      </div>

                      {isFollowup && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div className="space-y-1">
                            <label className="block text-xs text-slate-500 dark:text-slate-400">
                              Porównanie komponenty litej
                            </label>
                            <select
                              value={nodule.solidCompDynamics}
                              onChange={(e) =>
                                updateNodule(nodule.id, {
                                  solidCompDynamics: e.target
                                    .value as LungNodule['solidCompDynamics'],
                                })
                              }
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                            >
                              <option value="unchanged">Komponenta lita bez zmian</option>
                              <option value="new">Nowa komponenta lita (&lt;4: 4A, ≥4: 4B)</option>
                              <option value="growing">
                                Wzrost komponenty litej (&lt;4: 4A, ≥4: 4B)
                              </option>
                            </select>
                          </div>
                          {nodule.solidCompDynamics === 'growing' && (
                            <div className="space-y-1">
                              <label className="block text-xs text-slate-500 dark:text-slate-400">
                                Poprzednia śr. komp. litej (mm)
                              </label>
                              <input
                                type="text"
                                inputMode="decimal"
                                value={nodule.solidCompPrevMm}
                                onChange={(e) =>
                                  updateNodule(nodule.id, { solidCompPrevMm: e.target.value })
                                }
                                placeholder="np. 2,5"
                                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg glass-input"
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Type-specific morphology controls */}
                  {!isResolved && nodule.type === 'solid' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="block text-xs text-slate-500 dark:text-slate-400">
                          Kształt
                        </label>
                        <select
                          value={nodule.shape}
                          onChange={(e) =>
                            updateNodule(nodule.id, {
                              shape: e.target.value as LungNodule['shape'],
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                        >
                          <option value="okragly">Okrągły</option>
                          <option value="owalny">Owalny</option>
                          <option value="nieregularny">Nieregularny</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs text-slate-500 dark:text-slate-400">
                          Brzegi
                        </label>
                        <select
                          value={nodule.margins}
                          onChange={(e) =>
                            updateNodule(nodule.id, {
                              margins: e.target.value as LungNodule['margins'],
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                        >
                          <option value="gladkie">Gładkie</option>
                          <option value="platowate">Płatowate</option>
                          <option value="spikularne">Spikularne (-&gt; 4X przy ≥Kat. 3)</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs text-slate-500 dark:text-slate-400">
                          Zwapnienia
                        </label>
                        <select
                          value={nodule.calcification}
                          onChange={(e) =>
                            updateNodule(nodule.id, {
                              calcification: e.target.value as LungNodule['calcification'],
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                        >
                          <option value="brak">Brak</option>
                          <option value="niecharakterystyczne">Niecharakterystyczne</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {!isResolved && nodule.type === 'part_solid' && (
                    <div className="max-w-xs space-y-1">
                      <label className="block text-xs text-slate-500 dark:text-slate-400">
                        Brzegi guzka
                      </label>
                      <select
                        value={nodule.margins}
                        onChange={(e) =>
                          updateNodule(nodule.id, {
                            margins: e.target.value as LungNodule['margins'],
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                      >
                        <option value="gladkie">Gładkie</option>
                        <option value="platowate">Płatowate</option>
                        <option value="spikularne">Spikularne (-&gt; 4X przy ≥Kat. 3)</option>
                      </select>
                    </div>
                  )}

                  {!isResolved && nodule.type === 'ggn' && (
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-rose-700 dark:text-rose-200">
                      <input
                        type="checkbox"
                        checked={nodule.ggnDoublingInYear}
                        onChange={(e) =>
                          updateNodule(nodule.id, { ggnDoublingInYear: e.target.checked })
                        }
                        className="accent-rose-500"
                      />
                      <span>Podwojenie wymiaru w ciągu roku (-&gt; Kat. 4X)</span>
                    </label>
                  )}

                  {!isResolved && nodule.type === 'juxtapleural' && (
                    <div
                      className={`grid grid-cols-1 gap-3 ${
                        nodule.juxtaPosition === 'przy_szczelinie'
                          ? 'sm:grid-cols-2 lg:grid-cols-4'
                          : 'sm:grid-cols-3'
                      }`}
                    >
                      <div className="space-y-1">
                        <label className="block text-xs text-slate-500 dark:text-slate-400">
                          Położenie
                        </label>
                        <select
                          value={nodule.juxtaPosition}
                          onChange={(e) =>
                            updateNodule(nodule.id, {
                              juxtaPosition: e.target.value as LungNodule['juxtaPosition'],
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                        >
                          <option value="przy_szczelinie">Przy szczelinie</option>
                          <option value="oplucna_zebrowa">Przy opłucnej żebrowej</option>
                          <option value="oplucna_srodpiersiowa">Przy opłucnej śródpiersiowej</option>
                          <option value="oplucna_przeponowa">Przy opłucnej przeponowej</option>
                        </select>
                      </div>
                      {nodule.juxtaPosition === 'przy_szczelinie' && (
                        <div className="space-y-1">
                          <label className="block text-xs text-slate-500 dark:text-slate-400">
                            Szczegół szczeliny
                          </label>
                          <input
                            type="text"
                            value={nodule.juxtaFissureDetail}
                            onChange={(e) =>
                              updateNodule(nodule.id, { juxtaFissureDetail: e.target.value })
                            }
                            placeholder="np. skośnej lewej / poziomej"
                            className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                          />
                        </div>
                      )}
                      <div className="space-y-1">
                        <label className="block text-xs text-slate-500 dark:text-slate-400">
                          Kształt
                        </label>
                        <select
                          value={nodule.juxtaShape}
                          onChange={(e) =>
                            updateNodule(nodule.id, {
                              juxtaShape: e.target.value as LungNodule['juxtaShape'],
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                        >
                          <option value="owalny">Owalny (typowy)</option>
                          <option value="soczewkowaty">Soczewkowaty (typowy)</option>
                          <option value="trojkatny">Trójkątny (typowy)</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs text-slate-500 dark:text-slate-400">
                          Brzegi
                        </label>
                        <select
                          value={nodule.margins}
                          onChange={(e) =>
                            updateNodule(nodule.id, {
                              margins: e.target.value as LungNodule['margins'],
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                        >
                          <option value="gladkie">Gładkie (Kat. 2 przy &lt;10 mm)</option>
                          <option value="platowate">Płatowate (ocena jak lity)</option>
                          <option value="spikularne">Spikularne (ocena jak lity)</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {!isResolved && nodule.type === 'benign' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="block text-xs text-slate-500 dark:text-slate-400">
                          Cecha łagodna
                        </label>
                        <select
                          value={nodule.benignFeature}
                          onChange={(e) =>
                            updateNodule(nodule.id, {
                              benignFeature: e.target.value as LungNodule['benignFeature'],
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                        >
                          <option value="zwapnienie_calkowite">Zwapnienie całkowite</option>
                          <option value="zwapnienie_centralne">Zwapnienie centralne</option>
                          <option value="zwapnienie_warstwowe">Zwapnienie warstwowe</option>
                          <option value="zwapnienie_popcorn">Zwapnienie typu popcorn</option>
                          <option value="tluszcz">Zawartość tłuszczu (HU)</option>
                        </select>
                      </div>
                      {nodule.benignFeature === 'tluszcz' && (
                        <div className="space-y-1">
                          <label className="block text-xs text-slate-500 dark:text-slate-400">
                            Gęstość (HU)
                          </label>
                          <input
                            type="text"
                            value={nodule.benignFatHu}
                            onChange={(e) =>
                              updateNodule(nodule.id, { benignFatHu: e.target.value })
                            }
                            placeholder="np. -65"
                            className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg glass-input"
                          />
                        </div>
                      )}
                      <div className="space-y-1">
                        <label className="block text-xs text-slate-500 dark:text-slate-400">
                          Rozpoznanie typowe
                        </label>
                        <select
                          value={nodule.benignDiagnosis}
                          onChange={(e) =>
                            updateNodule(nodule.id, {
                              benignDiagnosis: e.target.value as 'ziarniniak' | 'hamartoma',
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                        >
                          <option value="ziarniniak">Ziarniniak (Kat. 1)</option>
                          <option value="hamartoma">Hamartoma (Kat. 1)</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Template 2 Follow-up Comparison Section */}
                  {isFollowup && (
                    <div className="pt-3 border-t border-slate-900/10 dark:border-sky-200/12 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                          Porównanie w Szablonie 2
                        </span>
                        <label className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={nodule.resolvedInflammatory}
                            onChange={(e) =>
                              updateNodule(nodule.id, {
                                resolvedInflammatory: e.target.checked,
                                dynamics: e.target.checked ? 'resolved' : 'stable',
                              })
                            }
                            className="accent-emerald-500"
                          />
                          <span>Ustąpił (charakter zapalny)</span>
                        </label>
                      </div>

                      {!isResolved && (
                        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                          <div className="space-y-1">
                            <label className="block text-[11px] text-slate-500 dark:text-slate-400">
                              Poprz. śr. (mm)
                            </label>
                            <input
                              type="text"
                              inputMode="decimal"
                              value={nodule.prevMeanMm}
                              onChange={(e) =>
                                updateNodule(nodule.id, { prevMeanMm: e.target.value })
                              }
                              placeholder="mm"
                              className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-lg glass-input"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] text-slate-500 dark:text-slate-400">
                              Wyjśc. śr. (mm)
                            </label>
                            <input
                              type="text"
                              inputMode="decimal"
                              value={nodule.baselineMeanMm}
                              onChange={(e) =>
                                updateNodule(nodule.id, { baselineMeanMm: e.target.value })
                              }
                              placeholder="mm"
                              className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-lg glass-input"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] text-slate-500 dark:text-slate-400">
                              Odstęp (mies.)
                            </label>
                            <input
                              type="text"
                              inputMode="decimal"
                              value={nodule.intervalMonths}
                              onChange={(e) =>
                                updateNodule(
                                  nodule.id,
                                  { intervalMonths: e.target.value },
                                  { recalcFollowup: true }
                                )
                              }
                              placeholder="np. 6"
                              className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-lg glass-input"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] text-slate-500 dark:text-slate-400">
                              Zm. obj. (%)
                            </label>
                            <input
                              type="text"
                              value={nodule.volumeChangePct}
                              onChange={(e) =>
                                updateNodule(nodule.id, { volumeChangePct: e.target.value })
                              }
                              placeholder="np. +18"
                              className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-lg glass-input"
                            />
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                              <span>VDT (dni)</span>
                              {nodule.longitudinalVdtDays &&
                                nodule.longitudinalVdtDays !== nodule.vdtDays && (
                                  <span
                                    title="VDT liczone od badania wyjściowego do dziś"
                                    className="font-mono text-[10px] text-amber-600 dark:text-amber-300 tabular-nums"
                                  >
                                    wyj: {nodule.longitudinalVdtDays}d
                                  </span>
                                )}
                            </div>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={nodule.vdtDays}
                              onChange={(e) =>
                                updateNodule(nodule.id, { vdtDays: e.target.value })
                              }
                              placeholder="np. 320"
                              className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-lg glass-input"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] text-slate-500 dark:text-slate-400">
                              Poprz. kat.
                            </label>
                            <select
                              value={nodule.prevCategory}
                              onChange={(e) =>
                                updateNodule(nodule.id, {
                                  prevCategory: e.target.value as LungRadsCategory | '',
                                })
                              }
                              className="w-full px-2 py-1 text-xs font-mono rounded-lg glass-input"
                            >
                              <option value="">—</option>
                              <option value="2">2</option>
                              <option value="3">3</option>
                              <option value="4A">4A</option>
                              <option value="4B">4B</option>
                              <option value="4X">4X</option>
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Local SVG Growth Trend Chart (auto-shown when >=2 timepoints exist) */}
                  {!isResolved && (
                    <NoduleTrendChart
                      nodule={nodule}
                      previousExamDateIso={state.technique.previousExamDate}
                      baselineExamDateIso={state.technique.baselineExamDate}
                      currentExamDateIso={state.technique.examDateIso}
                    />
                  )}

                  {/* Optional per-nodule free-text note */}
                  <div className="space-y-1">
                    <label className="block text-xs text-slate-500 dark:text-slate-400">
                      Wpis ręczny — dodatkowy opis guzka (opcjonalnie)
                    </label>
                    <input
                      type="text"
                      value={nodule.customNote}
                      onChange={(e) => updateNodule(nodule.id, { customNote: e.target.value })}
                      placeholder="np. z wciągnięciem opłucnej / z bronchogramem powietrznym / kawitacja"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                    />
                  </div>

                  {/* Rule rationale line */}
                  {assessment && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                      Reguła v2022:{' '}
                      <span className="text-slate-700 dark:text-slate-300">{assessment.reason}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Follow-up Tabular Dynamics Summary Control */}
          {isFollowup && state.nodules.some((n) => !n.resolvedInflammatory && n.dynamics !== 'resolved') && (
            <div className="p-3 rounded-xl glass-subcard flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={state.includeNoduleTrendTable}
                  onChange={(e) =>
                    onChangeState((prev) => ({
                      ...prev,
                      includeNoduleTrendTable: e.target.checked,
                    }))
                  }
                  className="accent-sky-500"
                />
                <Table2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                <span>Dołącz zestawienie tabelaryczne dynamiki guzków do opisu</span>
              </label>

              <button
                type="button"
                onClick={handleCopyTrendTable}
                className="px-2.5 py-1 rounded-lg text-xs font-medium glass-btn flex items-center gap-1.5 whitespace-nowrap"
              >
                {copiedTrendTable ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                )}
                <span>{copiedTrendTable ? 'Skopiowano zestawienie' : 'Kopiuj zestawienie'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Template 2 Resolved Summary Field */}
      {isFollowup && (
        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Zmiany, które ustąpiły (opcjonalny opis dodatkowy dla Szablonu 2)
          </label>
          <input
            type="text"
            value={state.resolvedSummary}
            onChange={(e) =>
              onChangeState((prev) => ({ ...prev, resolvedSummary: e.target.value }))
            }
            placeholder="np. drobny guzek II z poprzedniego badania w PS10 uległ całkowitej regresji"
            className="w-full px-3 py-2 text-[13px] rounded-xl glass-input"
          />
        </div>
      )}

      {/* Atypical Cysts (T1, T2...) */}
      {state.cysts.length > 0 && (
        <div className="space-y-3 pt-2">
          <div className="text-xs font-semibold text-purple-700 dark:text-purple-300">
            Torbiele atypowe płuc (T1, T2…)
          </div>
          {state.cysts.map((cyst, idx) => {
            const code = `T${idx + 1}`;
            const assessment = assessments[cyst.id];
            const cat = assessment?.category || '4A';

            return (
              <div
                key={cyst.id}
                className="rounded-2xl glass-card border-purple-500/35 overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-purple-500/[0.06] border-b border-purple-500/20 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[13px]">
                    <span className="font-mono font-semibold text-purple-700 dark:text-purple-300">
                      {code}
                    </span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      Torbiel atypowa
                    </span>
                    <span className="text-slate-400" aria-hidden="true">
                      ·
                    </span>
                    <span className={`font-mono text-xs font-semibold ${CAT_TEXT_STYLE[cat]}`}>
                      Kat. {cat}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeCyst(cyst.id)}
                    className="text-xs text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Usuń</span>
                  </button>
                </div>

                <div className="p-4 space-y-3">
                  {cyst.importedFromPrior && (
                    <div className="px-3 py-2 rounded-xl bg-purple-500/10 border border-purple-500/30 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-slate-700 dark:text-slate-200">
                          <strong className="text-purple-700 dark:text-purple-300">Poprzednio:</strong>{' '}
                          {cyst.prevDiameterMm ? `śr. ${cyst.prevDiameterMm} mm` : 'torbiel atypowa'}
                          {cyst.prevWallThicknessMm ? ` · ściana ${cyst.prevWallThicknessMm} mm` : ''}
                          {cyst.prevCategory ? ` · Kat. ${cyst.prevCategory}` : ''}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateCyst(cyst.id, {
                                dynamics: cyst.prevCategory === '4A' ? 'stable_3m' : 'stable',
                              })
                            }
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                              cyst.dynamics === 'stable_3m' || cyst.dynamics === 'stable'
                                ? 'glass-btn-active'
                                : 'glass-btn'
                            }`}
                          >
                            {cyst.prevCategory === '3' || cyst.prevCategory === '2'
                              ? 'Stabilna (Kat. 2)'
                              : cyst.prevCategory === '4B' || cyst.prevCategory === '4X'
                              ? `Stabilna (Kat. ${cyst.prevCategory})`
                              : 'Stabilna (Kat. 3)'}
                          </button>
                          <button
                            type="button"
                            onClick={() => updateCyst(cyst.id, { dynamics: 'growth' })}
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                              cyst.dynamics === 'growth'
                                ? 'bg-rose-500/15 border border-rose-500/50 text-rose-700 dark:text-rose-200'
                                : 'glass-btn'
                            }`}
                          >
                            Progresja (4B)
                          </button>
                          <button
                            type="button"
                            onClick={() => updateCyst(cyst.id, { dynamics: 'resolved' })}
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                              cyst.dynamics === 'resolved'
                                ? 'bg-emerald-500/15 border border-emerald-500/50 text-emerald-700 dark:text-emerald-200'
                                : 'glass-btn'
                            }`}
                          >
                            Ustąpiła
                          </button>
                        </div>
                      </div>

                      {cyst.history && cyst.history.length >= 2 && (
                        <div className="flex flex-wrap items-center gap-1 text-[11px] pt-1 border-t border-purple-500/20">
                          <span className="text-slate-500 dark:text-slate-400 font-medium mr-0.5">
                            Historia ({cyst.history.length}):
                          </span>
                          {cyst.history.map((pt, hIdx) => (
                            <span
                              key={`${pt.label}_${hIdx}`}
                              className="inline-flex items-center gap-1"
                            >
                              <span className="px-1.5 py-0.5 rounded-md bg-white/60 dark:bg-slate-900/50 border border-slate-900/10 dark:border-purple-200/15 font-mono tabular-nums text-slate-700 dark:text-slate-200">
                                {pt.label}: {pt.diameterMm ? `${pt.diameterMm} mm` : '?'}
                                {pt.wallThicknessMm ? ` (śc. ${pt.wallThicknessMm})` : ''}
                              </span>
                              {hIdx < cyst.history!.length - 1 && (
                                <span className="text-slate-400">→</span>
                              )}
                            </span>
                          ))}
                        </div>
                      )}

                      {cyst.longitudinalAlert && (
                        <div className="px-2.5 py-1 rounded-lg bg-amber-500/12 border border-amber-500/35 text-[11px] font-medium text-amber-800 dark:text-amber-200">
                          {cyst.longitudinalAlert}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs text-slate-500 dark:text-slate-400">
                        Segment płuca
                      </label>
                      <SegmentSelect
                        value={cyst.locationCode}
                        onChange={(val) => updateCyst(cyst.id, { locationCode: val })}
                        compact
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs text-slate-500 dark:text-slate-400">
                        Seria / obraz
                      </label>
                      <input
                        type="text"
                        value={cyst.seriesImage}
                        onChange={(e) => updateCyst(cyst.id, { seriesImage: e.target.value })}
                        placeholder="np. 3/88"
                        className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg glass-input"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs text-slate-500 dark:text-slate-400">
                        Śr. torbieli (mm)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={cyst.diameterMm}
                        onChange={(e) => updateCyst(cyst.id, { diameterMm: e.target.value })}
                        placeholder="np. 14,0"
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg glass-input"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs text-slate-500 dark:text-slate-400">
                        Morfologia
                      </label>
                      <select
                        value={cyst.morphology}
                        onChange={(e) =>
                          updateCyst(cyst.id, {
                            morphology: e.target.value as AtypicalCyst['morphology'],
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                      >
                        <option value="gruboscienna">Grubościenna (≥2 mm)</option>
                        <option value="wielokomorowa">Wielokomorowa</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    {cyst.morphology === 'gruboscienna' && (
                      <>
                        <div className="space-y-1">
                          <label className="block text-xs text-slate-500 dark:text-slate-400">
                            Grubość ściany (mm)
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={cyst.wallThicknessMm}
                            onChange={(e) =>
                              updateCyst(cyst.id, { wallThicknessMm: e.target.value })
                            }
                            placeholder="≥2,0"
                            className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg glass-input"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-xs text-slate-500 dark:text-slate-400">
                            Typ pogrubienia
                          </label>
                          <select
                            value={cyst.wallType}
                            onChange={(e) =>
                              updateCyst(cyst.id, {
                                wallType: e.target.value as AtypicalCyst['wallType'],
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                          >
                            <option value="jednolite">Jednolite</option>
                            <option value="asymetryczne">Asymetryczne</option>
                            <option value="guzkowe">Guzkowe</option>
                          </select>
                        </div>
                      </>
                    )}
                    <div className="space-y-1">
                      <label className="block text-xs text-slate-500 dark:text-slate-400">
                        Guzek przyścienny
                      </label>
                      <select
                        value={cyst.muralNodule}
                        onChange={(e) =>
                          updateCyst(cyst.id, {
                            muralNodule: e.target.value as AtypicalCyst['muralNodule'],
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                      >
                        <option value="brak">Brak</option>
                        <option value="lity">Lity</option>
                        <option value="part_solid">Częściowo lity</option>
                        <option value="ggn">GGN</option>
                      </select>
                    </div>
                    {cyst.muralNodule !== 'brak' && (
                      <div className="space-y-1">
                        <label className="block text-xs text-slate-500 dark:text-slate-400">
                          Śr. guzka (mm)
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={cyst.muralNoduleMm}
                          onChange={(e) => updateCyst(cyst.id, { muralNoduleMm: e.target.value })}
                          placeholder="np. 5,0"
                          className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg glass-input"
                        />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="block text-xs text-slate-500 dark:text-slate-400">
                        Dynamika torbieli
                      </label>
                      <select
                        value={cyst.dynamics}
                        onChange={(e) =>
                          updateCyst(cyst.id, {
                            dynamics: e.target.value as AtypicalCyst['dynamics'],
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                      >
                        <option value="baseline">Wyjściowa (-&gt; 4A)</option>
                        <option value="new">Nowa (-&gt; 4A)</option>
                        <option value="stable">Stabilna</option>
                        <option value="stable_3m">
                          Stabilna Kat. 4A po ≥3 mies. (stepped management -&gt; Kat. 3)
                        </option>
                        <option value="growth">Wzrost wymiaru (-&gt; 4B)</option>
                        <option value="wall_thickening">Pogrubienie ściany (-&gt; 4B)</option>
                        <option value="more_septa">Przybytek przegród (-&gt; 4B)</option>
                        <option value="new_opacity">Nowe zagęszczenie / guzek (-&gt; 4B)</option>
                        <option value="resolved">Ustąpiła (-&gt; Kat. 1)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs text-slate-500 dark:text-slate-400">
                        Odstęp (mies.)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={cyst.intervalMonths}
                        onChange={(e) => updateCyst(cyst.id, { intervalMonths: e.target.value })}
                        placeholder="np. 3"
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg glass-input"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs text-slate-500 dark:text-slate-400">
                      Wpis ręczny — dodatkowy opis torbieli (opcjonalnie)
                    </label>
                    <input
                      type="text"
                      value={cyst.customNote}
                      onChange={(e) => updateCyst(cyst.id, { customNote: e.target.value })}
                      placeholder="np. przylega do opłucnej / drobne przegrody wewnętrzne"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg glass-input"
                    />
                  </div>
                  {assessment && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Reguła v2022:{' '}
                      <span className="text-slate-700 dark:text-slate-300">{assessment.reason}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Thin-walled cysts checkbox + Emphysema */}
      <div className="p-4 rounded-2xl glass-card space-y-4">
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={state.thinWalledCysts}
            onChange={(e) =>
              onChangeState((prev) => ({ ...prev, thinWalledCysts: e.target.checked }))
            }
            className="mt-0.5 accent-sky-500"
          />
          <span className="text-[13px] text-slate-800 dark:text-slate-200">
            Torbiele cienkościenne (ściana &lt;2 mm), jednokomorowe — bez kategorii Lung-RADS
          </span>
        </label>

        <div className="pt-3 border-t border-slate-900/10 dark:border-sky-200/12 space-y-2.5">
          <div>
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Rozedma płuc — klasyfikacja wizualna wg Fleischnera
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Stopnie umiarkowana, zlewająca się i zaawansowana uruchamiają Modyfikator S (o ile nie są znane i stabilne).
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {(
              [
                { id: 'none', label: 'Brak', sub: 'norma' },
                { id: 'trace', label: 'Śladowa', sub: '<0,5% · bez S' },
                { id: 'mild', label: 'Łagodna', sub: '0,5–5% · bez S' },
                { id: 'moderate', label: 'Umiarkowana -> S', sub: '>5% miąższu' },
                { id: 'confluent', label: 'Zlewająca się -> S', sub: 'ogniska zlewne' },
                { id: 'advanced', label: 'Zaawansowana -> S', sub: 'destrukcyjna' },
              ] as Array<{ id: EmphysemaGrade; label: string; sub: string }>
            ).map((opt) => {
              const isS =
                opt.id === 'moderate' ||
                opt.id === 'confluent' ||
                opt.id === 'advanced';
              const isActive =
                state.emphysema === opt.id ||
                (opt.id === 'moderate' && state.emphysema === 'moderate_severe');
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeState((prev) => ({ ...prev, emphysema: opt.id }))}
                  className={`px-3 py-2 rounded-xl text-left transition-all ${
                    isActive
                      ? isS
                        ? 'bg-amber-500/15 border border-amber-500/60 text-amber-900 dark:text-amber-100'
                        : 'glass-btn-active'
                      : 'glass-btn'
                  }`}
                >
                  <div className="text-xs font-semibold leading-tight">{opt.label}</div>
                  <div className="text-[10.5px] opacity-75 mt-0.5">{opt.sub}</div>
                </button>
              );
            })}
          </div>
          {state.emphysema !== 'none' && (
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap gap-1.5">
                {[
                  'środkowozrazikowa',
                  'okołoprzegrodowa',
                  'panlobularna',
                  'głównie w płatach górnych',
                ].map((phrase) => {
                  const active = state.emphysemaDetail
                    .toLowerCase()
                    .includes(phrase.toLowerCase());
                  return (
                    <button
                      key={phrase}
                      type="button"
                      onClick={() => toggleEmphysemaSubtype(phrase)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                        active ? 'glass-btn-active' : 'glass-btn'
                      }`}
                    >
                      {active ? `✓ ${phrase}` : `+ ${phrase}`}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-1">
                <label className="block text-xs text-slate-500 dark:text-slate-400">
                  Wpis ręczny — typ / lokalizacja rozedmy (opcjonalnie)
                </label>
                <input
                  type="text"
                  value={state.emphysemaDetail}
                  onChange={(e) =>
                    onChangeState((prev) => ({ ...prev, emphysemaDetail: e.target.value }))
                  }
                  placeholder="np. środkowozrazikowa i okołoprzegrodowa, głównie w płatach górnych"
                  className="w-full px-3 py-1.5 text-xs rounded-xl glass-input"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Module Z: Inflammatory / Infectious Findings */}
      <div className="p-4 rounded-2xl glass-card space-y-3">
        <div>
          <h3 className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
            Moduł Z — Zmiany o charakterze zapalnym / infekcyjnym
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Aktywne zmiany zapalne kwalifikują do Kat. 0 (kontrola 1–3 mies.) lub drzewo w pąkach
            bez cech nowotworu -&gt; Kat. 2
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'consolidation', label: '+ Konsolidacja (Kat. 0)' },
              { id: 'multiple_new_nodules', label: '+ Liczne >6 nowych guzków (Kat. 0)' },
              {
                id: 'new_large_short_interval',
                label: '+ Nowy duży guzek w krótkim odstępie (Kat. 0)',
              },
              { id: 'tree_in_bud_kat0', label: '+ Drzewo w pąkach zapalne (Kat. 0)' },
              { id: 'tree_in_bud_kat2', label: '+ Drzewo w pąkach bez nowotworu (Kat. 2)' },
            ] as Array<{ id: InflammationType; label: string }>
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => addInflammatory(btn.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium glass-btn transition-all ${
                btn.id === 'tree_in_bud_kat2'
                  ? 'text-teal-700 dark:text-teal-200 border-teal-500/40'
                  : 'text-violet-700 dark:text-violet-200 border-violet-500/40'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {state.inflammatory.length > 0 && (
          <div className="space-y-2 pt-1">
            {state.inflammatory.map((inf, idx) => {
              const cat = assessments[inf.id]?.category || '0';
              return (
                <div
                  key={inf.id}
                  className="p-3 rounded-xl glass-subcard space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-violet-700 dark:text-violet-300">
                        Z{idx + 1}
                      </span>
                      <span className="text-slate-400" aria-hidden="true">
                        ·
                      </span>
                      <span className={`font-mono font-semibold ${CAT_TEXT_STYLE[cat]}`}>
                        Kat. {cat}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeInflammatory(inf.id)}
                      className="text-xs text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
                    >
                      Usuń
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <SegmentSelect
                      value={inf.locationCode}
                      onChange={(val) => updateInflammatory(inf.id, { locationCode: val })}
                      compact
                    />
                    <input
                      type="text"
                      value={inf.description}
                      onChange={(e) => updateInflammatory(inf.id, { description: e.target.value })}
                      placeholder="Dodatkowy opis (opcjonalnie)"
                      className="sm:col-span-2 px-2.5 py-1.5 text-xs rounded-lg glass-input"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Editable Catalog & Contextual Notes */}
      <CatalogPicker
        section="lungs"
        title="Dodatkowe zmiany miąższu płucnego"
        catalog={catalog}
        selectedIds={state.selectedCatalogIds}
        onToggleItem={onToggleCatalogItem}
        onUpdateCatalog={onUpdateCatalog}
        noteValue={state.sectionNotes.lungs}
        onNoteChange={(val) =>
          onChangeState((prev) => ({
            ...prev,
            sectionNotes: { ...prev.sectionNotes, lungs: val },
          }))
        }
        notePlaceholder="np. głównie w płatach górnych, środkowozrazikowa (wplecie się w opis rozedmy)"
      />
    </div>
  );
}
