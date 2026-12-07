import { useMemo, useState } from 'react';
import {
  calculateVdtDays,
  computeMeanDiameter,
  evaluateSingleNodule,
  formatMm,
  parseDecimal,
  sphereVolumeFromDiameter,
  VOLUMETRIC_EQUIVALENTS_V2022,
} from '../engine/lungRads2022';
import {
  LungNodule,
  LungRadsCategory,
  NoduleDynamics,
  NoduleMargins,
  NoduleType,
} from '../types/ndtk';

const SIMP_REC_BY_CAT: Record<LungRadsCategory, string> = {
  '0': 'Kontrolne NDTK za 1–3 mies. / uzupełnienie badań porównawczych.',
  '1': 'NDTK za 12 mies. (termin od daty badania).',
  '2': 'NDTK za 12 mies. (termin od daty badania).',
  '3': 'Kontrolne NDTK za 6 mies. (termin od daty badania).',
  '4A': 'Kontrolne NDTK za 3 mies. (termin od daty badania).',
  '4B': 'Dalsza diagnostyka (TK z kontrastem, PET-TK i/lub biopsja / konsultacja).',
  '4X': 'Dalsza diagnostyka (TK z kontrastem, PET-TK i/lub biopsja / konsultacja).',
};

const CAT_COLORS: Record<LungRadsCategory, string> = {
  '0': 'text-violet-300 border-violet-500/60 bg-violet-950/40',
  '1': 'text-emerald-300 border-emerald-500/60 bg-emerald-950/35',
  '2': 'text-teal-300 border-teal-500/60 bg-teal-950/35',
  '3': 'text-amber-300 border-amber-500/60 bg-amber-950/35',
  '4A': 'text-orange-300 border-orange-500/60 bg-orange-950/35',
  '4B': 'text-rose-300 border-rose-500/70 bg-rose-950/40',
  '4X': 'text-rose-200 border-rose-400 bg-rose-950/55',
};

export function CalculatorTab() {
  const [type, setType] = useState<NoduleType>('solid');
  const [dynamics, setDynamics] = useState<NoduleDynamics>('baseline');
  const [longAxisMm, setLongAxisMm] = useState('7,4');
  const [shortAxisMm, setShortAxisMm] = useState('6,2');
  const [solidLongAxisMm, setSolidLongAxisMm] = useState('4,5');
  const [solidShortAxisMm, setSolidShortAxisMm] = useState('3,9');
  const [solidCompDynamics, setSolidCompDynamics] =
    useState<LungNodule['solidCompDynamics']>('unchanged');
  const [margins, setMargins] = useState<NoduleMargins>('gladkie');
  const [ggnDoublingInYear, setGgnDoublingInYear] = useState(false);
  const [prevCategory, setPrevCategory] = useState<LungRadsCategory | ''>('');
  const [intervalMonths, setIntervalMonths] = useState('');

  // VDT helper state
  const [v1Str, setV1Str] = useState('120');
  const [v2Str, setV2Str] = useState('195');
  const [daysStr, setDaysStr] = useState('180');

  const mean = computeMeanDiameter(longAxisMm, shortAxisMm);
  const solidMean = computeMeanDiameter(solidLongAxisMm, solidShortAxisMm);
  const theoreticalSphereVol = mean !== null ? sphereVolumeFromDiameter(mean) : null;

  const assessment = useMemo(() => {
    const tempNodule: LungNodule = {
      id: 'calc_nodule',
      type,
      locationCode: 'PS6',
      seriesImage: '',
      longAxisMm,
      shortAxisMm,
      volumeMm3: '100',
      shape: 'okragly',
      margins,
      calcification: 'brak',
      dynamics,
      solidLongAxisMm,
      solidShortAxisMm,
      solidVolumeMm3: '50',
      solidCompDynamics,
      solidCompPrevMm: '',
      ggnDoublingInYear,
      juxtaPosition: 'przy_szczelinie',
      juxtaFissureDetail: '',
      juxtaShape: 'soczewkowaty',
      benignFeature: 'zwapnienie_calkowite',
      benignFatHu: '',
      benignDiagnosis: 'ziarniniak',
      prevMeanMm: '',
      baselineMeanMm: '',
      intervalMonths,
      volumeChangePct: '',
      vdtDays: '',
      prevCategory,
      resolvedInflammatory: false,
      customNote: '',
    };
    return evaluateSingleNodule(tempNodule, 0);
  }, [
    type,
    dynamics,
    longAxisMm,
    shortAxisMm,
    solidLongAxisMm,
    solidShortAxisMm,
    solidCompDynamics,
    margins,
    ggnDoublingInYear,
    prevCategory,
    intervalMonths,
  ]);

  const vdtResult = useMemo(() => {
    const v1 = parseDecimal(v1Str);
    const v2 = parseDecimal(v2Str);
    const d = parseDecimal(daysStr);
    if (v1 === null || v2 === null || d === null || v1 <= 0 || v2 <= 0 || d <= 0) {
      return null;
    }
    const pctChange = Math.round(((v2 - v1) / v1) * 100);
    const vdt = calculateVdtDays(v1, v2, d);
    return { pctChange, vdt };
  }, [v1Str, v2Str, daysStr]);

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">
            Kalkulator ACR Lung-RADS v2022 i równoważniki objętościowe
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Szybka weryfikacja pojedynczego guzka (precyzja 0,1 mm), stepped management oraz kalkulator
            VDT.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Single Nodule Calculator */}
          <div className="lg:col-span-7 p-5 rounded-md bg-[#111724] border border-[#222E44] space-y-5">
            <h2 className="text-sm font-semibold text-slate-100">Parametry guzka</h2>

            {/* Type buttons */}
            <div className="space-y-1.5">
              <div className="text-xs text-slate-400">Typ morfologiczny</div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'solid', label: 'Lity' },
                    { id: 'part_solid', label: 'Częściowo lity' },
                    { id: 'ggn', label: 'GGN (mleczna szyba)' },
                    { id: 'juxtapleural', label: 'Przyopłucnowy' },
                    { id: 'benign', label: 'Łagodny (zwapn./tłuszcz)' },
                  ] as Array<{ id: NoduleType; label: string }>
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setType(t.id)}
                    className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors ${
                      type === t.id
                        ? 'bg-[#192A44] border-sky-500 text-sky-200'
                        : 'bg-[#0C111B] border-[#24314A] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Dynamics & Margins */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs text-slate-400">Dynamika</label>
                <select
                  value={dynamics}
                  onChange={(e) => setDynamics(e.target.value as NoduleDynamics)}
                  className="w-full px-3 py-2 text-xs rounded bg-[#0B101A] border border-[#283650] text-slate-100"
                >
                  <option value="baseline">Wyjściowy</option>
                  <option value="new">Nowy</option>
                  <option value="stable">Stabilny (stepped management)</option>
                  <option value="growing">Rosnący (&gt;1,5 mm w ≤12 mies.)</option>
                  <option value="slow_growth">Powolny wzrost w kolejnych badaniach</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs text-slate-400">Brzegi</label>
                <select
                  value={margins}
                  onChange={(e) => setMargins(e.target.value as NoduleMargins)}
                  className="w-full px-3 py-2 text-xs rounded bg-[#0B101A] border border-[#283650] text-slate-100"
                >
                  <option value="gladkie">Gładkie</option>
                  <option value="platowate">Płatowate</option>
                  <option value="spikularne">Spikularne (-&gt; 4X)</option>
                </select>
              </div>
            </div>

            {/* Dimensions */}
            <div className="grid grid-cols-3 gap-3 items-end">
              <div className="space-y-1">
                <label className="block text-xs text-slate-400">Oś długa L (mm)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={longAxisMm}
                  onChange={(e) => setLongAxisMm(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded bg-[#0B101A] border border-[#283650] text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs text-slate-400">Oś krótka S (mm)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={shortAxisMm}
                  onChange={(e) => setShortAxisMm(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded bg-[#0B101A] border border-[#283650] text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <div className="text-xs text-slate-400">Średnia śr. (0,1 mm)</div>
                <div className="px-3 py-2 text-sm font-mono font-semibold tabular-nums rounded bg-[#0D1522] border border-[#23324D] text-sky-300">
                  {mean !== null ? `${formatMm(mean)} mm` : '—'}
                </div>
              </div>
            </div>

            {theoreticalSphereVol !== null && (
              <div className="text-xs text-slate-400">
                Orientacyjna objętość kuli o średnicy {formatMm(mean!)} mm:{' '}
                <span className="font-mono font-semibold text-slate-200 tabular-nums">
                  {theoreticalSphereVol} mm³
                </span>{' '}
                (w opisie zawsze podawaj pomiar z wolumetrii PACS/CAD).
              </div>
            )}

            {/* Part-solid component */}
            {type === 'part_solid' && (
              <div className="p-3.5 rounded bg-[#0E1522] border border-orange-500/35 space-y-3">
                <div className="text-xs font-semibold text-orange-300">Komponenta lita</div>
                <div className="grid grid-cols-3 gap-3 items-end">
                  <div className="space-y-1">
                    <label className="block text-xs text-slate-400">Komp. lita L (mm)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={solidLongAxisMm}
                      onChange={(e) => setSolidLongAxisMm(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0B101A] border border-[#283650] text-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs text-slate-400">Komp. lita S (mm)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={solidShortAxisMm}
                      onChange={(e) => setSolidShortAxisMm(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0B101A] border border-[#283650] text-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs text-slate-400">Śr. lita</div>
                    <div className="px-2.5 py-1.5 text-xs font-mono font-semibold tabular-nums rounded bg-[#0B101A] border border-[#23324D] text-orange-300">
                      {solidMean !== null ? `${formatMm(solidMean)} mm` : '—'}
                    </div>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs text-slate-400">Dynamika komponenty litej</label>
                  <select
                    value={solidCompDynamics}
                    onChange={(e) =>
                      setSolidCompDynamics(e.target.value as LungNodule['solidCompDynamics'])
                    }
                    className="w-full px-2.5 py-1.5 text-xs rounded bg-[#0B101A] border border-[#283650] text-slate-100"
                  >
                    <option value="unchanged">Bez zmian / wyjściowa</option>
                    <option value="new">Nowa komponenta lita</option>
                    <option value="growing">Rosnąca komponenta lita (&gt;1,5 mm)</option>
                  </select>
                </div>
              </div>
            )}

            {/* GGN Doubling */}
            {type === 'ggn' && (
              <label className="flex items-center gap-2 text-xs text-rose-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ggnDoublingInYear}
                  onChange={(e) => setGgnDoublingInYear(e.target.checked)}
                  className="accent-rose-500"
                />
                <span>Podwojenie wymiaru w ciągu roku (-&gt; Kat. 4X)</span>
              </label>
            )}

            {/* Stepped management inputs when stable */}
            {dynamics === 'stable' && (
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#1E2A3F]">
                <div className="space-y-1">
                  <label className="block text-xs text-slate-400">Poprzednia kategoria</label>
                  <select
                    value={prevCategory}
                    onChange={(e) => setPrevCategory(e.target.value as LungRadsCategory | '')}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded bg-[#0B101A] border border-[#283650] text-slate-100"
                  >
                    <option value="">— brak —</option>
                    <option value="2">Kat. 2</option>
                    <option value="3">Kat. 3</option>
                    <option value="4A">Kat. 4A</option>
                    <option value="4B">Kat. 4B</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs text-slate-400">Odstęp stabilności (mies.)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={intervalMonths}
                    onChange={(e) => setIntervalMonths(e.target.value)}
                    placeholder="np. 6"
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0B101A] border border-[#283650] text-slate-100"
                  />
                </div>
              </div>
            )}

            {/* Result Box */}
            <div className={`p-4 rounded-md border ${CAT_COLORS[assessment.category]} space-y-1.5`}>
              <div className="text-xs opacity-80">Wynik klasyfikacji ACR Lung-RADS v2022</div>
              <div className="text-2xl font-mono font-bold tabular-nums">
                Kategoria {assessment.category}
              </div>
              <div className="text-xs leading-relaxed text-slate-200">{assessment.reason}</div>
              <div className="text-xs text-slate-300 pt-1">
                <strong>Zalecenie:</strong> {SIMP_REC_BY_CAT[assessment.category]}
              </div>
            </div>
          </div>

          {/* Right: Volumetric Equivalents v2022 + VDT Calculator */}
          <div className="lg:col-span-5 space-y-5">
            <div className="p-5 rounded-md bg-[#111724] border border-[#222E44] space-y-3">
              <h2 className="text-sm font-semibold text-slate-100">
                Równoważniki objętościowe ACR Lung-RADS v2022
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#25334C] text-slate-400 text-left">
                      <th className="py-2 pr-3 font-medium">Średnica</th>
                      <th className="py-2 pr-3 font-medium">Objętość</th>
                      <th className="py-2 font-medium">Znaczenie kliniczne v2022</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1B2538]">
                    {VOLUMETRIC_EQUIVALENTS_V2022.map((row) => (
                      <tr key={row.diameterMm} className="hover:bg-[#151E30]">
                        <td className="py-2.5 pr-3 font-mono font-semibold text-sky-300 tabular-nums whitespace-nowrap">
                          {row.diameterMm} mm
                        </td>
                        <td className="py-2.5 pr-3 font-mono font-semibold text-slate-100 tabular-nums whitespace-nowrap">
                          {row.volumeMm3} mm³
                        </td>
                        <td className="py-2.5 text-slate-300 leading-snug">
                          {row.clinicalThreshold}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* VDT Calculator */}
            <div className="p-5 rounded-md bg-[#111724] border border-[#222E44] space-y-3.5">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Kalkulator VDT (czas podwojenia objętości)
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Wzór: VDT = (Δt · ln 2) / ln(V₂ / V₁)
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <label className="block text-[11px] text-slate-400">V₁ poprz. (mm³)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={v1Str}
                    onChange={(e) => setV1Str(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0B101A] border border-[#283650] text-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] text-slate-400">V₂ obecna (mm³)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={v2Str}
                    onChange={(e) => setV2Str(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0B101A] border border-[#283650] text-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] text-slate-400">Odstęp Δt (dni)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={daysStr}
                    onChange={(e) => setDaysStr(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded bg-[#0B101A] border border-[#283650] text-slate-100"
                  />
                </div>
              </div>

              {vdtResult ? (
                <div className="p-3 rounded bg-[#0C121E] border border-[#24324B] flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[11px] text-slate-400">Zmiana objętości</div>
                    <div className="text-base font-mono font-semibold tabular-nums text-slate-100">
                      {vdtResult.pctChange > 0 ? `+${vdtResult.pctChange}%` : `${vdtResult.pctChange}%`}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-slate-400">VDT</div>
                    <div
                      className={`text-base font-mono font-semibold tabular-nums ${
                        vdtResult.vdt !== null && vdtResult.vdt < 400
                          ? 'text-rose-300'
                          : 'text-emerald-300'
                      }`}
                    >
                      {vdtResult.vdt !== null ? `${vdtResult.vdt} dni` : 'brak wzrostu'}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-500">
                  Wpisz dodatnie wartości V₁, V₂ oraz odstęp czasu w dniach.
                </div>
              )}
              <div className="text-[11px] text-slate-400">
                Orientacyjnie: VDT &lt;400 dni (szczególnie 100–400 dni) przemawia za wysokim
                ryzykiem złośliwości; VDT &lt;30 dni częściej odpowiada zmianom zapalnym.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
