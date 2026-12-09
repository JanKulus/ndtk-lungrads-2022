import {
  AirwayHistoryPoint,
  AirwayLevel,
  AirwayNodule,
  AtypicalCyst,
  BenignFeature,
  CatalogItem,
  CystHistoryPoint,
  JuxtapleuralPosition,
  JuxtapleuralShape,
  LungNodule,
  LungRadsCategory,
  NoduleHistoryPoint,
  NoduleMargins,
  NoduleShape,
  NoduleType,
  PriorExamInput,
  PriorImportSummary,
  PriorSMeasurementHistory,
  ReportState,
} from '../types/ndtk';
import {
  calculateVdtDays,
  computeMeanDiameter,
  createInitialReportState,
  formatMm,
  parseDecimal,
} from './lungRads2022';

export interface IntervalCalc {
  days: number;
  months: number;
  monthsFormatted: string;
}

export function computeIntervalBetweenDates(
  earlierIso: string,
  laterDateOrIso: string | Date = new Date()
): IntervalCalc | null {
  const m1 = earlierIso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m1) return null;
  const d1 = new Date(Number(m1[1]), Number(m1[2]) - 1, Number(m1[3]));

  let d2: Date;
  if (typeof laterDateOrIso === 'string') {
    const m2 = laterDateOrIso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m2) return null;
    d2 = new Date(Number(m2[1]), Number(m2[2]) - 1, Number(m2[3]));
  } else {
    d2 = new Date(
      laterDateOrIso.getFullYear(),
      laterDateOrIso.getMonth(),
      laterDateOrIso.getDate()
    );
  }

  const diffMs = d2.getTime() - d1.getTime();
  const days = Math.round(diffMs / (1000 * 60 * 60 * 24));
  if (!Number.isFinite(days) || days <= 0) return null;
  const monthsRaw = days / 30.4375;
  const monthsRounded =
    Math.abs(monthsRaw - Math.round(monthsRaw)) <= 0.25
      ? Math.round(monthsRaw)
      : Math.round(monthsRaw * 10) / 10;
  const months = Math.max(0.5, monthsRounded);
  const monthsFormatted = Number.isInteger(months)
    ? String(months)
    : months.toFixed(1).replace('.', ',');
  return { days, months, monthsFormatted };
}

export function computeIntervalFromDate(
  previousExamDateIso: string,
  referenceDate: Date = new Date()
): IntervalCalc | null {
  return computeIntervalBetweenDates(previousExamDateIso, referenceDate);
}

export function formatIsoToPolishDate(iso: string): string {
  const m = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  return `${m[3]}.${m[2]}.${m[1]}`;
}

function polishDateToIso(raw: string): string {
  const m = raw.trim().match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  if (!m) return '';
  const dd = m[1].padStart(2, '0');
  const mm = m[2].padStart(2, '0');
  const yyyy = m[3];
  return `${yyyy}-${mm}-${dd}`;
}

function extractExamDateFromText(cleanText: string): string {
  const headerDateMatch = cleanText.match(
    /(?:data\s+badania|data\s+wykonania|wykonano)\s*[:\-]\s*(\d{1,2}[./-]\d{1,2}[./-]\d{4})/i
  );
  if (headerDateMatch) {
    return polishDateToIso(headerDateMatch[1]);
  }
  return '';
}

function extractSegmentCode(text: string): string {
  const match = text.match(/\b(PS10|PS[1-9]|LS1\+2|LS10|LS[3-9])\b/i);
  if (match) {
    return match[1].toUpperCase();
  }
  return '';
}

function extractSeriesImage(text: string): string {
  // Match "seria 3 / obraz 142", "seria/obraz 3/142", "ser. 3/142", "seria 3-142"
  const fullMatch = text.match(/seria\s+(\d+)\s*[/\-]\s*obraz\s+(\d+)/i);
  if (fullMatch) {
    return `${fullMatch[1]}/${fullMatch[2]}`;
  }
  const compactMatch = text.match(/(?:ser\.?|seria(?:\/obraz)?)\s*(\d+\s*[/\-]\s*\d+)/i);
  if (compactMatch) {
    return compactMatch[1].replace(/\s+/g, '').replace('-', '/');
  }
  return '';
}

function extractCategoryBracket(text: string): LungRadsCategory | '' {
  const match = text.match(/\[(?:Kat\.?|Lung-RADS)\s*(4X|4B|4A|0|1|2|3)\]/i);
  if (match) {
    return match[1].toUpperCase() as LungRadsCategory;
  }
  return '';
}

function extractDimensionsFromFragment(fragment: string): {
  longMm: string;
  shortMm: string;
  meanMm: string;
  volumeMm3: string;
} {
  let longMm = '';
  let shortMm = '';
  let meanMm = '';
  let volumeMm3 = '';

  const pairMatch = fragment.match(
    /(\d+(?:[.,]\d+)?)\s*[×xX]\s*(\d+(?:[.,]\d+)?)\s*mm/i
  );
  if (pairMatch) {
    longMm = pairMatch[1].replace('.', ',');
    shortMm = pairMatch[2].replace('.', ',');
  } else {
    const singleMatch = fragment.match(
      /(?:wymiar(?:ze)?(?:\s+całkowity)?|komponenta\s+lita)\s+(\d+(?:[.,]\d+)?)\s*mm/i
    );
    if (singleMatch) {
      longMm = singleMatch[1].replace('.', ',');
    }
  }

  const meanMatch = fragment.match(/śr\.?\s*(\d+(?:[.,]\d+)?)\s*mm/i);
  if (meanMatch) {
    meanMm = meanMatch[1].replace('.', ',');
  } else if (longMm) {
    const computed = computeMeanDiameter(longMm, shortMm);
    if (computed !== null) {
      meanMm = formatMm(computed);
    }
  }

  const volMatch = fragment.match(
    /objętość(?:\s+komponenty\s+litej)?\s+(\d+(?:[.,]\d+)?)\s*mm[³3]/i
  );
  if (volMatch) {
    volumeMm3 = String(Math.round(parseDecimal(volMatch[1]) ?? 0));
  }

  return { longMm, shortMm, meanMm, volumeMm3 };
}

/**
 * Recalculates automatic short-term AND multi-exam longitudinal follow-up metrics
 * (intervalMonths, volumeChangePct, vdtDays, longitudinalVdtDays, dynamics,
 * solidCompDynamics, ggnDoublingInYear, and clinical longitudinalAlert).
 */
export function recalculateNoduleMetrics(
  nodule: LungNodule,
  previousExamDateIso: string,
  options?: {
    syncInterval?: boolean;
    autoDynamics?: boolean;
    baselineExamDateIso?: string;
  }
): LungNodule {
  const syncInterval = options?.syncInterval ?? false;
  const autoDynamics = options?.autoDynamics ?? true;
  const next: LungNodule = { ...nodule };

  if (next.resolvedInflammatory || next.dynamics === 'resolved') {
    next.longitudinalAlert = 'Zmiana ustąpiła w badaniu kontrolnym (charakter zapalny).';
    return next;
  }

  const intervalInfo = computeIntervalFromDate(previousExamDateIso);
  if (intervalInfo && (syncInterval || !next.intervalMonths.trim())) {
    next.intervalMonths = intervalInfo.monthsFormatted;
  }

  const intervalMonthsNum = parseDecimal(next.intervalMonths);
  const effectiveDays =
    intervalInfo?.days ??
    (intervalMonthsNum !== null && intervalMonthsNum > 0
      ? Math.round(intervalMonthsNum * 30.4375)
      : null);

  const currMean = computeMeanDiameter(next.longAxisMm, next.shortAxisMm);
  const prevMean = parseDecimal(next.prevMeanMm);
  const activeHistory = (next.history ?? []).filter((h) => !h.resolved);
  const earliestPoint = activeHistory.length > 0 ? activeHistory[0] : null;
  const baseMean =
    parseDecimal(next.baselineMeanMm) ?? parseDecimal(earliestPoint?.meanMm ?? '');

  // Short-term volumetric delta & VDT (last prior -> today)
  const v1 = parseDecimal(next.prevVolumeMm3 ?? '');
  const v2 = parseDecimal(next.volumeMm3);
  if (v1 !== null && v2 !== null && v1 > 0 && v2 > 0) {
    const pct = Math.round(((v2 - v1) / v1) * 100);
    next.volumeChangePct = pct > 0 ? `+${pct}` : String(pct);
    if (v2 > v1 && effectiveDays !== null && effectiveDays > 0) {
      const vdt = calculateVdtDays(v1, v2, effectiveDays);
      next.vdtDays = vdt !== null ? String(vdt) : '';
    } else {
      next.vdtDays = '';
    }
  } else if (v1 !== null && v2 === null) {
    next.volumeChangePct = '';
    next.vdtDays = '';
  }

  // Longitudinal VDT (earliest baseline -> today) when >= 2 prior exams exist
  const baseVol =
    parseDecimal(next.baselineVolumeMm3 ?? '') ??
    parseDecimal(earliestPoint?.volumeMm3 ?? '');
  const baseDateIso =
    next.baselineExamDateIso ||
    earliestPoint?.examDateIso ||
    options?.baselineExamDateIso ||
    '';
  const totalInterval = baseDateIso ? computeIntervalFromDate(baseDateIso) : null;
  const hasMultiExamSpan = activeHistory.length >= 2;
  let longVdtNum: number | null = null;

  if (
    hasMultiExamSpan &&
    baseVol !== null &&
    v2 !== null &&
    baseVol > 0 &&
    v2 > baseVol &&
    totalInterval !== null &&
    totalInterval.days > (effectiveDays ?? 0)
  ) {
    longVdtNum = calculateVdtDays(baseVol, v2, totalInterval.days);
    next.longitudinalVdtDays = longVdtNum !== null ? String(longVdtNum) : '';
  } else {
    next.longitudinalVdtDays = '';
  }

  // Compute longitudinal diameter series (priors + today) for multi-exam trend detection
  const historicalMeans = activeHistory
    .map((h) => parseDecimal(h.meanMm))
    .filter((v): v is number => v !== null);

  if (currMean !== null && next.dynamics !== 'new') {
    const deltaShort =
      prevMean !== null ? Math.round((currMean - prevMean) * 10) / 10 : null;
    const deltaTotal =
      baseMean !== null ? Math.round((currMean - baseMean) * 10) / 10 : null;

    // Evaluate multi-exam monotonic drift across >= 3 total timepoints
    const fullSeries = [...historicalMeans, currMean];
    let positiveSteps = 0;
    let hasShrinkStep = false;
    for (let i = 1; i < fullSeries.length; i += 1) {
      const stepDiff = Math.round((fullSeries[i] - fullSeries[i - 1]) * 10) / 10;
      if (stepDiff >= 0.3) positiveSteps += 1;
      if (stepDiff <= -0.3) hasShrinkStep = true;
    }

    const cumulativeVolPct =
      baseVol !== null && v2 !== null && baseVol > 0
        ? Math.round(((v2 - baseVol) / baseVol) * 100)
        : null;

    const isRapidGrowth =
      deltaShort !== null &&
      deltaShort > 1.5 &&
      (intervalMonthsNum === null || intervalMonthsNum <= 12);

    const hasCurrentPositiveStep = deltaShort === null || deltaShort >= 0.2;

    const isSlowGrowthByCumulative =
      fullSeries.length >= 3 &&
      deltaTotal !== null &&
      deltaTotal > 1.5 &&
      hasCurrentPositiveStep;

    const isSlowGrowthByMonotonicTrend =
      fullSeries.length >= 3 &&
      positiveSteps >= 2 &&
      !hasShrinkStep &&
      deltaTotal !== null &&
      deltaTotal >= 1.2 &&
      hasCurrentPositiveStep;

    const isSlowGrowthByVolume =
      fullSeries.length >= 3 &&
      longVdtNum !== null &&
      longVdtNum >= 30 &&
      longVdtNum <= 600 &&
      cumulativeVolPct !== null &&
      cumulativeVolPct >= 35 &&
      deltaTotal !== null &&
      deltaTotal >= 0.8 &&
      hasCurrentPositiveStep;

    const isSlowGrowthLongInterval =
      deltaShort !== null &&
      deltaShort > 1.5 &&
      intervalMonthsNum !== null &&
      intervalMonthsNum > 12;

    const isSlowGrowth =
      !isRapidGrowth &&
      (isSlowGrowthByCumulative ||
        isSlowGrowthByMonotonicTrend ||
        isSlowGrowthByVolume ||
        isSlowGrowthLongInterval);

    const isCumulativePriorDriftNowStable =
      !isRapidGrowth &&
      !isSlowGrowth &&
      fullSeries.length >= 3 &&
      deltaTotal !== null &&
      deltaTotal > 1.5 &&
      deltaShort !== null &&
      deltaShort >= -0.2 &&
      deltaShort < 0.2;

    const isShrinking =
      (deltaShort !== null && deltaShort < -1.5) ||
      (deltaTotal !== null && deltaTotal < -1.5 && (deltaShort === null || deltaShort <= 0));

    // GGN doubling in <= 1 year check (auto-set and auto-clear if user corrects typo)
    if (autoDynamics && next.type === 'ggn' && prevMean !== null && prevMean > 0) {
      const doubledInYear =
        currMean >= prevMean * 2 && (intervalMonthsNum === null || intervalMonthsNum <= 13);
      next.ggnDoublingInYear = doubledInYear;
    }

    if (autoDynamics) {
      if (next.type === 'benign') {
        next.dynamics = isShrinking ? 'shrinking' : 'stable';
      } else if (next.type === 'ggn') {
        if (next.ggnDoublingInYear) {
          next.dynamics = 'growing';
        } else if (isRapidGrowth || isSlowGrowth) {
          next.dynamics = 'slow_growth';
        } else if (isShrinking) {
          next.dynamics = 'shrinking';
        } else {
          next.dynamics = 'stable';
        }
      } else {
        if (isRapidGrowth) {
          next.dynamics = 'growing';
        } else if (isSlowGrowth) {
          next.dynamics = 'slow_growth';
        } else if (isShrinking) {
          next.dynamics = 'shrinking';
        } else {
          next.dynamics = 'stable';
        }
      }
    }

    // Compose clear Polish longitudinal clinical alert
    if (next.type === 'ggn' && next.ggnDoublingInYear && prevMean !== null) {
      next.longitudinalAlert = `Podwojenie wymiaru GGN w ciągu ≤1 roku (${formatMm(prevMean)} → ${formatMm(currMean)} mm) → Kat. 4X.`;
    } else if (isRapidGrowth && deltaShort !== null && prevMean !== null) {
      const vdtTxt = next.vdtDays ? ` · VDT ${next.vdtDays} dni` : '';
      next.longitudinalAlert = `Istotny wzrost (${formatMm(prevMean)} → ${formatMm(currMean)} mm, +${formatMm(deltaShort)} mm${vdtTxt}).`;
    } else if (isSlowGrowth && deltaTotal !== null && baseMean !== null) {
      const longVdtTxt = next.longitudinalVdtDays
        ? ` · VDT całk. ${next.longitudinalVdtDays} dni`
        : '';
      if (next.type === 'ggn') {
        next.longitudinalAlert = `Powolny wzrost GGN w ${fullSeries.length} badaniach (${formatMm(baseMean)} → ${formatMm(currMean)} mm, +${formatMm(deltaTotal)} mm${longVdtTxt}) — bez komponenty litej pozostaje Kat. 2.`;
      } else if (next.type !== 'benign') {
        next.longitudinalAlert = `Wykryto powolny wzrost w ${fullSeries.length} badaniach (${formatMm(baseMean)} → ${formatMm(currMean)} mm, +${formatMm(deltaTotal)} mm${longVdtTxt}) → Kat. 4B wg ACR v2022.`;
      }
    } else if (isCumulativePriorDriftNowStable && deltaTotal !== null && baseMean !== null) {
      next.longitudinalAlert = `Stabilny względem ostatniego badania, ale +${formatMm(deltaTotal)} mm od badania wyjściowego (${formatMm(baseMean)} → ${formatMm(currMean)} mm) — zweryfikuj trend.`;
    } else if (isShrinking && (baseMean !== null || prevMean !== null)) {
      const ref = baseMean ?? prevMean!;
      next.longitudinalAlert = `Zmniejszenie wymiaru (${formatMm(ref)} → ${formatMm(currMean)} mm).`;
    } else if (fullSeries.length >= 3 && deltaTotal !== null) {
      const spanTxt = totalInterval ? ` (${totalInterval.monthsFormatted} mies.)` : '';
      const sign = deltaTotal > 0 ? '+' : '';
      next.longitudinalAlert = `Stabilny w ${fullSeries.length} kolejnych badaniach${spanTxt} — łączna zmiana ${sign}${formatMm(deltaTotal)} mm.`;
    } else if (deltaShort !== null) {
      const sign = deltaShort > 0 ? '+' : '';
      next.longitudinalAlert = `Bez istotnej dynamiki względem poprzedniego badania (${sign}${formatMm(deltaShort)} mm).`;
    }
  }

  // Part-solid: auto-compare solid component against both previous & earliest baseline solid component
  if (autoDynamics && next.type === 'part_solid') {
    const currSolid = computeMeanDiameter(next.solidLongAxisMm, next.solidShortAxisMm);
    const prevSolid = parseDecimal(next.solidCompPrevMm);
    const earliestSolid = activeHistory
      .map((h) => parseDecimal(h.solidMeanMm ?? ''))
      .find((v): v is number => v !== null) ?? null;

    if (currSolid !== null && prevSolid !== null) {
      const solidDeltaShort = Math.round((currSolid - prevSolid) * 10) / 10;
      const solidDeltaTotal =
        earliestSolid !== null ? Math.round((currSolid - earliestSolid) * 10) / 10 : null;
      if (
        solidDeltaShort > 1.5 ||
        (solidDeltaTotal !== null && solidDeltaTotal > 1.5 && solidDeltaShort >= 0)
      ) {
        next.solidCompDynamics = 'growing';
        const refSolid = solidDeltaShort > 1.5 ? prevSolid : earliestSolid!;
        next.longitudinalAlert = `Wzrost komponenty litej (${formatMm(refSolid)} → ${formatMm(currSolid)} mm) → ${currSolid >= 4 ? 'Kat. 4B' : 'Kat. 4A'}.`;
      } else {
        next.solidCompDynamics = 'unchanged';
      }
    } else if (currSolid !== null && prevSolid === null && next.importedFromPrior) {
      next.solidCompDynamics = 'new';
      next.longitudinalAlert = `Nowa komponenta lita (${formatMm(currSolid)} mm) → ${currSolid >= 4 ? 'Kat. 4B' : 'Kat. 4A'}.`;
    }
  }

  return next;
}

interface SnapshotNodule {
  type: NoduleType;
  locationCode: string;
  seriesImage: string;
  longAxisMm: string;
  shortAxisMm: string;
  meanMm: string;
  volumeMm3: string;
  shape: NoduleShape;
  margins: NoduleMargins;
  calcification: LungNodule['calcification'];
  solidLongAxisMm: string;
  solidShortAxisMm: string;
  solidMeanMm: string;
  solidVolumeMm3: string;
  juxtaPosition: JuxtapleuralPosition;
  juxtaFissureDetail: string;
  juxtaShape: JuxtapleuralShape;
  benignFeature: BenignFeature;
  benignFatHu: string;
  benignDiagnosis: 'ziarniniak' | 'hamartoma';
  baselineMeanFromComp: string;
  category: LungRadsCategory | '';
  resolved: boolean;
}

interface SnapshotCyst {
  locationCode: string;
  seriesImage: string;
  diameterMm: string;
  morphology: AtypicalCyst['morphology'];
  wallThicknessMm: string;
  wallType: AtypicalCyst['wallType'];
  muralNodule: AtypicalCyst['muralNodule'];
  muralNoduleMm: string;
  category: LungRadsCategory | '';
  resolved: boolean;
}

interface SnapshotAirway {
  level: AirwayLevel;
  locationDetail: string;
  seriesImage: string;
  sizeMm: string;
  containsAirSecretion: boolean;
  resolved: boolean;
}

interface ParsedExamSnapshot {
  inputId: string;
  orderIndex: number;
  examDateIso: string;
  dateLabel: string;
  isBaseline: boolean;
  annualRoundNumber: number | null;
  reportCategory: LungRadsCategory | '';
  referencedBaselineDateIso: string;
  nodules: SnapshotNodule[];
  cysts: SnapshotCyst[];
  airways: SnapshotAirway[];
  knownSIds: string[];
  knownSLabels: Record<string, string>;
  sMeasurements: Array<{ sId: string; label: string; detail: string }>;
  organState: {
    emphysema: ReportState['emphysema'];
    cacGrade: ReportState['cacGrade'];
    cacAgatstonScore: string;
    pleuralEffusion: ReportState['pleuralEffusion'];
    pleuralEffusionSide: ReportState['pleuralEffusionSide'];
    pleuralEffusionThicknessMm: string;
    pericardialEffusion: ReportState['pericardialEffusion'];
    pericardialThicknessMm: string;
    cardiomegaly: boolean;
    aortaDilation: boolean;
    aortaDiameterMm: string;
    pulmonaryTrunkDilation: boolean;
    pulmonaryTrunkMm: string;
    thyroid: ReportState['thyroid'];
    thyroidDetail: string;
    mediastinalMass: boolean;
    mediastinalMassDetail: string;
    lymphNodes: ReportState['lymphNodes'];
    lymphNodeStation: string;
    lymphNodeShortAxisMm: string;
    liverLesion: boolean;
    liverLesionDetail: string;
    adrenals: ReportState['adrenals'];
    adrenalDetail: string;
    renalLesion: boolean;
    renalLesionDetail: string;
    aaa: boolean;
    aaaDiameterMm: string;
    thinWalledCysts: boolean;
    catalogIds: string[];
  };
  recognizedAnything: boolean;
}

function parseSnapshotNoduleLine(line: string, comparisonLine: string): SnapshotNodule {
  const resolved = /ustąpił(?:a)?\s+całkowicie|uległ\s+całkowitej\s+regresji/i.test(line);

  let type: NoduleType = 'solid';
  if (/częściowo\s+lity|part[\s-]?solid/i.test(line)) {
    type = 'part_solid';
  } else if (/mlecznej\s+szyby|\bGGN\b/i.test(line)) {
    type = 'ggn';
  } else if (/przyopłucnowy/i.test(line)) {
    type = 'juxtapleural';
  } else if (
    /guzek\s+łagodny|całkowicie\s+uwapnion|hamartoma|ziarniniak/i.test(line)
  ) {
    type = 'benign';
  }

  const locationCode = extractSegmentCode(line);
  const seriesImage = extractSeriesImage(line);
  const category = extractCategoryBracket(line);

  let totalFragment = line;
  let solidFragment = '';
  if (type === 'part_solid') {
    const splitIdx = line.search(/komponenta\s+lita/i);
    if (splitIdx !== -1) {
      totalFragment = line.slice(0, splitIdx);
      solidFragment = line.slice(splitIdx);
    }
  }

  const totalDims = extractDimensionsFromFragment(totalFragment);
  const solidDims = solidFragment
    ? extractDimensionsFromFragment(solidFragment)
    : { longMm: '', shortMm: '', meanMm: '', volumeMm3: '' };

  let margins: NoduleMargins = 'gladkie';
  if (/spikularn/i.test(line)) margins = 'spikularne';
  else if (/płatowat/i.test(line)) margins = 'platowate';

  let shape: NoduleShape = 'okragly';
  if (/nieregularn/i.test(line)) shape = 'nieregularny';
  else if (/owaln/i.test(line)) shape = 'owalny';

  const calcification: LungNodule['calcification'] = /niecharakterystyczn.*zwapnien/i.test(line)
    ? 'niecharakterystyczne'
    : 'brak';

  let juxtaPosition: JuxtapleuralPosition = 'przy_szczelinie';
  let juxtaFissureDetail = '';
  if (/opłucnej\s+żebrowej/i.test(line)) juxtaPosition = 'oplucna_zebrowa';
  else if (/opłucnej\s+śródpiersiowej/i.test(line)) juxtaPosition = 'oplucna_srodpiersiowa';
  else if (/opłucnej\s+przeponowej/i.test(line)) juxtaPosition = 'oplucna_przeponowa';
  else {
    const fisMatch = line.match(/przy\s+szczelinie\s+([^),]+)/i);
    if (fisMatch && !/międzypłatowej/i.test(fisMatch[1])) {
      juxtaFissureDetail = fisMatch[1].trim();
    }
  }

  let juxtaShape: JuxtapleuralShape = 'soczewkowaty';
  if (/trójkątn/i.test(line)) juxtaShape = 'trojkatny';
  else if (/owaln/i.test(line)) juxtaShape = 'owalny';

  let benignFeature: BenignFeature = 'zwapnienie_calkowite';
  let benignFatHu = '';
  if (/popcorn/i.test(line)) benignFeature = 'zwapnienie_popcorn';
  else if (/warstwow|koncentryczn/i.test(line)) benignFeature = 'zwapnienie_warstwowe';
  else if (/centraln/i.test(line)) benignFeature = 'zwapnienie_centralne';
  else if (/tłuszczow/i.test(line)) {
    benignFeature = 'tluszcz';
    const huMatch = line.match(/(-?\d+)\s*HU/i);
    if (huMatch) benignFatHu = huMatch[1];
  }
  const benignDiagnosis: 'ziarniniak' | 'hamartoma' = /hamartoma/i.test(line)
    ? 'hamartoma'
    : 'ziarniniak';

  let baselineMeanFromComp = '';
  const baseMeanMatch = comparisonLine.match(/wyjściowo\s+śr\.?\s*(\d+(?:[.,]\d+)?)\s*mm/i);
  if (baseMeanMatch) {
    baselineMeanFromComp = baseMeanMatch[1].replace('.', ',');
  }

  return {
    type,
    locationCode,
    seriesImage,
    longAxisMm: totalDims.longMm,
    shortAxisMm: totalDims.shortMm,
    meanMm: totalDims.meanMm,
    volumeMm3: totalDims.volumeMm3,
    shape,
    margins,
    calcification,
    solidLongAxisMm: solidDims.longMm,
    solidShortAxisMm: solidDims.shortMm,
    solidMeanMm: solidDims.meanMm,
    solidVolumeMm3: solidDims.volumeMm3,
    juxtaPosition,
    juxtaFissureDetail,
    juxtaShape,
    benignFeature,
    benignFatHu,
    benignDiagnosis,
    baselineMeanFromComp,
    category: category || (type === 'benign' ? '1' : '2'),
    resolved,
  };
}

function parseSnapshotCystLine(line: string): SnapshotCyst {
  const resolved = /ustąpił/i.test(line);
  const locationCode = extractSegmentCode(line);
  const seriesImage = extractSeriesImage(line);
  const category = extractCategoryBracket(line) || '4A';

  const diamMatch = line.match(/,\s*śr\.?\s*(\d+(?:[.,]\d+)?)\s*mm/i);
  const diameterMm = diamMatch ? diamMatch[1].replace('.', ',') : '';

  const morphology: AtypicalCyst['morphology'] = /wielokomorow/i.test(line)
    ? 'wielokomorowa'
    : 'gruboscienna';

  const wallMatch = line.match(/ściana\s*(\d+(?:[.,]\d+)?)\s*mm/i);
  const wallThicknessMm = wallMatch ? wallMatch[1].replace('.', ',') : '2,5';

  let wallType: AtypicalCyst['wallType'] = 'asymetryczne';
  if (/jednolit/i.test(line)) wallType = 'jednolite';
  else if (/guzkow/i.test(line)) wallType = 'guzkowe';

  let muralNodule: AtypicalCyst['muralNodule'] = 'brak';
  let muralNoduleMm = '';
  if (/guzkiem\s+przyściennym/i.test(line)) {
    if (/częściowo\s+litym/i.test(line)) muralNodule = 'part_solid';
    else if (/GGN/i.test(line)) muralNodule = 'ggn';
    else muralNodule = 'lity';
    const muralMatch = line.match(
      /guzkiem\s+przyściennym[^,\[]*śr\.?\s*(\d+(?:[.,]\d+)?)\s*mm/i
    );
    if (muralMatch) muralNoduleMm = muralMatch[1].replace('.', ',');
  }

  return {
    locationCode,
    seriesImage,
    diameterMm,
    morphology,
    wallThicknessMm,
    wallType,
    muralNodule,
    muralNoduleMm,
    category,
    resolved,
  };
}

function parseSnapshotAirwayLine(line: string): SnapshotAirway {
  const resolved = /ustąpił/i.test(line);

  let level: AirwayLevel = 'segmentowe';
  if (/tchawic/i.test(line)) level = 'tchawica';
  else if (/oskrzelu\s+głównym\s+prawym/i.test(line)) level = 'oskrzele_glowne_prawe';
  else if (/oskrzelu\s+głównym\s+lewym/i.test(line)) level = 'oskrzele_glowne_lewe';
  else if (/płatowym/i.test(line)) level = 'platowe';
  else if (/podsegmentowym/i.test(line)) level = 'podsegmentowe';

  const seriesImage = extractSeriesImage(line);
  const sizeMatch = line.match(/wymiar(?:ze)?\s+(\d+(?:[.,]\d+)?)\s*mm/i);
  const sizeMm = sizeMatch ? sizeMatch[1].replace('.', ',') : '';
  const containsAirSecretion = /z\s+zawartością\s+pęcherzyków\s+powietrza/i.test(line);

  let locationDetail = '';
  const detailMatch = line.match(
    /(?:tchawicy|oskrzelu\s+(?:głównym\s+(?:prawym|lewym)|płatowym|segmentowym|podsegmentowym))\s*\(([^)]+)\)/i
  );
  if (detailMatch && !/^ser\.?/i.test(detailMatch[1].trim())) {
    locationDetail = detailMatch[1].trim();
  }

  return {
    level,
    locationDetail,
    seriesImage,
    sizeMm,
    containsAirSecretion,
    resolved,
  };
}

function parseSingleExamSnapshot(
  input: PriorExamInput,
  orderIndex: number,
  catalog: CatalogItem[]
): ParsedExamSnapshot {
  const cleanText = input.rawText.replace(/\r\n/g, '\n').trim();
  const lines = cleanText.split('\n').map((l) => l.trim());

  const isBaseline =
    /Badanie\s+wyjściowe/i.test(cleanText) && !/BADANIE\s+KONTROLNE/i.test(cleanText);
  const roundMatch = cleanText.match(/runda\s+(\d+)/i);
  const annualRoundNumber = roundMatch ? Number(roundMatch[1]) : null;

  let reportCategory: LungRadsCategory | '' = '';
  const wnioskiCatMatch = cleanText.match(
    /Lung-RADS(?:\s+v2022)?\s*[:\-]\s*(?:kategoria\s*)?(4X|4B|4A|0|1|2|3)S?\b/i
  );
  if (wnioskiCatMatch) {
    reportCategory = wnioskiCatMatch[1].toUpperCase() as LungRadsCategory;
  }

  const examDateIso = input.examDateIso.trim() || extractExamDateFromText(cleanText);
  let referencedBaselineDateIso = '';
  const baseDateMatch = cleanText.match(
    /badaniem\s+wyjściowym\s+z\s+dnia\s+(\d{1,2}[./-]\d{1,2}[./-]\d{4})/i
  );
  if (baseDateMatch) {
    referencedBaselineDateIso = polishDateToIso(baseDateMatch[1]);
  }

  const nodules: SnapshotNodule[] = [];
  const cysts: SnapshotCyst[] = [];
  const airways: SnapshotAirway[] = [];

  const noduleLineRegex = /^(?:(?:[IVX]{1,5})\.|G\d+[:.])\s+Guzek\b/i;
  const cystLineRegex = /^(?:[-•]\s*)?T\d+[:.]\s*torbiel\s+atypowa/i;
  const airwayLineRegex = /^(?:[-•]\s*)?D\d+[:.]\s*zmiana\s+wewnątrzoskrzelowa/i;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line) continue;

    if (noduleLineRegex.test(line)) {
      const nextLine = lines[i + 1] ?? '';
      const compLine = /^Porównanie:/i.test(nextLine) ? nextLine : '';
      nodules.push(parseSnapshotNoduleLine(line, compLine));
      continue;
    }

    // Also detect nodules listed under "Zmiany, które ustąpiły: guzek I (w PS6) — ustąpił całkowicie..."
    if (/^Zmiany,\s*które\s+ustąpiły\s*:/i.test(line)) {
      const parts = line.replace(/^Zmiany,\s*które\s+ustąpiły\s*:/i, '').split(';');
      parts.forEach((part) => {
        const seg = extractSegmentCode(part);
        if (seg) {
          nodules.push({
            type: 'solid',
            locationCode: seg,
            seriesImage: '',
            longAxisMm: '',
            shortAxisMm: '',
            meanMm: '',
            volumeMm3: '',
            shape: 'okragly',
            margins: 'gladkie',
            calcification: 'brak',
            solidLongAxisMm: '',
            solidShortAxisMm: '',
            solidMeanMm: '',
            solidVolumeMm3: '',
            juxtaPosition: 'przy_szczelinie',
            juxtaFissureDetail: '',
            juxtaShape: 'soczewkowaty',
            benignFeature: 'zwapnienie_calkowite',
            benignFatHu: '',
            benignDiagnosis: 'ziarniniak',
            baselineMeanFromComp: '',
            category: '1',
            resolved: true,
          });
        }
      });
      continue;
    }

    if (cystLineRegex.test(line)) {
      cysts.push(parseSnapshotCystLine(line));
      continue;
    }

    if (airwayLineRegex.test(line)) {
      airways.push(parseSnapshotAirwayLine(line));
      continue;
    }
  }

  // Parse S findings & organ state
  const knownSIds: string[] = [];
  const knownSLabels: Record<string, string> = {};
  const sMeasurements: Array<{ sId: string; label: string; detail: string }> = [];

  const registerS = (sId: string, label: string, detail?: string) => {
    if (!knownSIds.includes(sId)) {
      knownSIds.push(sId);
      knownSLabels[sId] = label;
    }
    if (detail) {
      sMeasurements.push({ sId, label, detail });
    }
  };

  const [bodyPart, wnioskiPart = ''] = cleanText.split(/\nWNIOSKI:/i);
  const sLineMatch = wnioskiPart.match(/Znaleziska\s+dodatkowe\s*\(S\)\s*:\s*([^\n]+)/i);
  const sSourceText = `${bodyPart}\n${sLineMatch ? sLineMatch[1] : ''}`;

  const organState: ParsedExamSnapshot['organState'] = {
    emphysema: 'none',
    cacGrade: 'none',
    cacAgatstonScore: '',
    pleuralEffusion: 'none',
    pleuralEffusionSide: 'prawa',
    pleuralEffusionThicknessMm: '',
    pericardialEffusion: 'none',
    pericardialThicknessMm: '',
    cardiomegaly: false,
    aortaDilation: false,
    aortaDiameterMm: '',
    pulmonaryTrunkDilation: false,
    pulmonaryTrunkMm: '',
    thyroid: 'normal',
    thyroidDetail: '',
    mediastinalMass: false,
    mediastinalMassDetail: '',
    lymphNodes: 'normal',
    lymphNodeStation: '',
    lymphNodeShortAxisMm: '',
    liverLesion: false,
    liverLesionDetail: '',
    adrenals: 'normal',
    adrenalDetail: '',
    renalLesion: false,
    renalLesionDetail: '',
    aaa: false,
    aaaDiameterMm: '',
    thinWalledCysts: false,
    catalogIds: [],
  };

  if (/zaawansowana\s+(?:destrukcyjna\s+)?rozedma/i.test(sSourceText)) {
    organState.emphysema = 'advanced';
    registerS('s_emphysema', 'zaawansowana destrukcyjna rozedma płuc', 'zaawansowana (Fleischner)');
  } else if (/zlewająca\s+się\s+rozedma/i.test(sSourceText)) {
    organState.emphysema = 'confluent';
    registerS('s_emphysema', 'zlewająca się rozedma płuc', 'zlewająca się (Fleischner)');
  } else if (/umiarkowana\s*\/\s*ciężka\s+rozedma/i.test(sSourceText)) {
    organState.emphysema = 'moderate_severe';
    registerS('s_emphysema', 'umiarkowana / ciężka rozedma płuc', 'umiarkowana / ciężka');
  } else if (/umiarkowana\s+rozedma/i.test(sSourceText)) {
    organState.emphysema = 'moderate';
    registerS('s_emphysema', 'umiarkowana rozedma płuc', 'umiarkowana (Fleischner)');
  } else if (/łagodna\s+rozedma/i.test(bodyPart)) {
    organState.emphysema = 'mild';
  } else if (/śladowa\s+rozedma/i.test(bodyPart)) {
    organState.emphysema = 'trace';
  }

  const agMatch = bodyPart.match(/Agatston\s*(\d+(?:[.,]\d+)?)/i);
  if (agMatch) {
    organState.cacAgatstonScore = agMatch[1].replace('.', ',');
  }

  if (
    /zwapnienia\s+w\s+tętnicach\s+wieńcowych\s*:\s*(?:ciężkie|masywne)|(?:ciężkie|masywne)\s+zwapnienia\s+w\s+tętnicach\s+wieńcowych|\bCAC\s*3\b/i.test(
      sSourceText
    )
  ) {
    organState.cacGrade = 'severe';
    registerS(
      's_cac',
      'ciężkie zwapnienia w tętnicach wieńcowych',
      organState.cacAgatstonScore ? `CAC 3 (Agatston ${organState.cacAgatstonScore})` : 'CAC 3 / ciężkie'
    );
  } else if (
    /zwapnienia\s+w\s+tętnicach\s+wieńcowych\s*:\s*umiarkowane|umiarkowane\s+zwapnienia\s+w\s+tętnicach\s+wieńcowych|\bCAC\s*2\b/i.test(
      sSourceText
    )
  ) {
    organState.cacGrade = 'moderate';
    registerS(
      's_cac',
      'umiarkowane zwapnienia w tętnicach wieńcowych',
      organState.cacAgatstonScore ? `CAC 2 (Agatston ${organState.cacAgatstonScore})` : 'CAC 2 / umiarkowane'
    );
  } else if (/zwapnienia\s+w\s+tętnicach\s+wieńcowych\s*:\s*łagodne|\bCAC\s*1\b/i.test(bodyPart)) {
    organState.cacGrade = 'mild';
  }

  if (
    /umiarkowan[ay]\s*\/?\s*duż[ay]\s+(?:ilość\s+płynu|płyn)\s+w\s+jamie\s+opłucnej/i.test(
      sSourceText
    )
  ) {
    organState.pleuralEffusion = 'moderate_large';
    if (/obustronn/i.test(sSourceText)) organState.pleuralEffusionSide = 'obustronnie';
    else if (/lewej|lewostronn/i.test(sSourceText)) organState.pleuralEffusionSide = 'lewa';
    else organState.pleuralEffusionSide = 'prawa';
    const plThick = sSourceText.match(
      /jamie\s+opłucnej[^.\n]*warstwa\s+gr\.?\s*(\d+(?:[.,]\d+)?)\s*mm/i
    );
    if (plThick) {
      organState.pleuralEffusionThicknessMm = plThick[1].replace('.', ',');
    }
    registerS(
      's_pleural_effusion',
      'płyn w jamie opłucnej',
      organState.pleuralEffusionThicknessMm
        ? `warstwa ${organState.pleuralEffusionThicknessMm} mm`
        : 'umiarkowany / duży'
    );
  }

  if (/umiarkowana\s*\/?\s*duża\s+ilość\s+płynu\s+w\s+worku\s+osierdziowym/i.test(sSourceText)) {
    organState.pericardialEffusion = 'moderate_large';
    const perThick = sSourceText.match(
      /osierdziowym[^.\n]*warstwa\s+gr\.?\s*(\d+(?:[.,]\d+)?)\s*mm/i
    );
    if (perThick) {
      organState.pericardialThicknessMm = perThick[1].replace('.', ',');
    }
    registerS(
      's_pericardial_effusion',
      'płyn w worku osierdziowym',
      organState.pericardialThicknessMm
        ? `warstwa ${organState.pericardialThicknessMm} mm`
        : 'umiarkowany / duży'
    );
  }

  if (/kardiomegalia|powiększenie\s+sylwetki\s+serca/i.test(bodyPart)) {
    organState.cardiomegaly = true;
  }

  const aortaMatch = sSourceText.match(
    /poszerzenie\s+aorty\s+piersiowej(?:\s+do\s+(\d+(?:[.,]\d+)?)\s*mm|\s*\((\d+(?:[.,]\d+)?)\s*mm\))?/i
  );
  if (aortaMatch) {
    organState.aortaDilation = true;
    const d = aortaMatch[1] || aortaMatch[2];
    if (d) organState.aortaDiameterMm = d.replace('.', ',');
    registerS(
      's_aorta_dilation',
      'poszerzenie aorty piersiowej',
      organState.aortaDiameterMm ? `${organState.aortaDiameterMm} mm` : '≥42 mm'
    );
  }

  const ptMatch = sSourceText.match(
    /poszerzenie\s+pnia\s+płucnego(?:\s+do\s+(\d+(?:[.,]\d+)?)\s*mm|\s*\((\d+(?:[.,]\d+)?)\s*mm\))?/i
  );
  if (ptMatch) {
    organState.pulmonaryTrunkDilation = true;
    const d = ptMatch[1] || ptMatch[2];
    if (d) organState.pulmonaryTrunkMm = d.replace('.', ',');
    registerS(
      's_pulmonary_trunk',
      'poszerzenie pnia płucnego',
      organState.pulmonaryTrunkMm ? `${organState.pulmonaryTrunkMm} mm` : '≥31 mm'
    );
  }

  if (/tarczycy\s*≥\s*15\s*mm/i.test(sSourceText)) {
    organState.thyroid = 'over_15';
    const thDet = bodyPart.match(/tarczycy\s*≥\s*15\s*mm\s*\(([^)]+)\)/i);
    if (thDet) organState.thyroidDetail = thDet[1].trim();
    registerS(
      's_thyroid_over15',
      'zmiana ogniskowa tarczycy ≥15 mm',
      organState.thyroidDetail || '≥15 mm'
    );
  } else if (/tarczycy\s*<\s*15\s*mm/i.test(bodyPart)) {
    organState.thyroid = 'under_15';
    const thDet = bodyPart.match(/tarczycy\s*<\s*15\s*mm\s*\(([^)]+)\)/i);
    if (thDet) organState.thyroidDetail = thDet[1].trim();
  }

  if (/guz\s+śródpiersia/i.test(sSourceText)) {
    organState.mediastinalMass = true;
    const mmDet = bodyPart.match(/guz\s+śródpiersia\s*[—\-]\s*([^.;\n]+)/i);
    if (mmDet) organState.mediastinalMassDetail = mmDet[1].trim();
    registerS(
      's_mediastinal_mass',
      'zmiana ogniskowa / guz śródpiersia',
      organState.mediastinalMassDetail || 'obecny'
    );
  }

  if (/izolowane\s+powiększenie\s+węzłów\s+chłonnych|powiększone\s+węzły\s+chłonne\s+śródpiersia/i.test(sSourceText)) {
    organState.lymphNodes = 'enlarged_isolated';
    const stMatch = sSourceText.match(/węzły\s+chłonne\s+śródpiersia[^.\n]*w\s+stacji\s+([^,.;\n]+)/i);
    if (stMatch) organState.lymphNodeStation = stMatch[1].trim();
    const axMatch = sSourceText.match(/oś\s+krótka\s+(\d+(?:[.,]\d+)?)\s*mm/i);
    if (axMatch) organState.lymphNodeShortAxisMm = axMatch[1].replace('.', ',');
    registerS(
      's_lymph_nodes_isolated',
      'powiększone węzły chłonne śródpiersia',
      organState.lymphNodeShortAxisMm ? `${organState.lymphNodeShortAxisMm} mm` : '≥15 mm'
    );
  }

  if (/w\s+wątrobie\s*>\s*10\s*mm|wątroby\s*>\s*10\s*mm/i.test(sSourceText)) {
    organState.liverLesion = true;
    const livDet = bodyPart.match(/w\s+wątrobie\s*>\s*10\s*mm\s*\(([^)]+)\)/i);
    if (livDet) organState.liverLesionDetail = livDet[1].trim();
    registerS(
      's_liver_lesion',
      'zmiana ogniskowa wątroby >10 mm',
      organState.liverLesionDetail || '>10 mm'
    );
  }

  if (/nadnercza\s*≥\s*10\s*mm|>\s*10\s*HU/i.test(sSourceText)) {
    organState.adrenals = 'suspicious';
    const adrDet = bodyPart.match(/wymagająca\s+dalszej\s+diagnostyki\s*\(([^)]+)\)/i);
    if (adrDet) organState.adrenalDetail = adrDet[1].trim();
    registerS(
      's_adrenal_suspicious',
      'zmiana ogniskowa nadnercza',
      organState.adrenalDetail || '≥10 mm / >10 HU'
    );
  } else if (/gruczolaka\s*\(≤10\s*HU\)/i.test(bodyPart)) {
    organState.adrenals = 'adenoma';
    const adrDet = bodyPart.match(/gruczolaka\s*\(≤10\s*HU\)\s*\(([^)]+)\)/i);
    if (adrDet) organState.adrenalDetail = adrDet[1].trim();
  }

  if (/podejrzana\s+zmiana\s+ogniskowa\s+nerki/i.test(sSourceText)) {
    organState.renalLesion = true;
    const renDet = bodyPart.match(/podejrzana\s+zmiana\s+ogniskowa\s+nerki\s*\(([^)]+)\)/i);
    if (renDet) organState.renalLesionDetail = renDet[1].trim();
    registerS(
      's_renal_lesion',
      'zmiana ogniskowa nerki',
      organState.renalLesionDetail || 'obecna'
    );
  }

  const aaaMatch = sSourceText.match(
    /tętniak\s+aorty\s+brzusznej(?:\s+o\s+średnicy\s+(\d+(?:[.,]\d+)?)\s*mm|\s*\((\d+(?:[.,]\d+)?)\s*mm\))?/i
  );
  if (aaaMatch) {
    organState.aaa = true;
    const d = aaaMatch[1] || aaaMatch[2];
    if (d) organState.aaaDiameterMm = d.replace('.', ',');
    registerS(
      's_aaa',
      'tętniak aorty brzusznej',
      organState.aaaDiameterMm ? `${organState.aaaDiameterMm} mm` : '≥30 mm'
    );
  }

  const lowerBody = bodyPart.toLowerCase();
  const lowerS = sSourceText.toLowerCase();
  catalog.forEach((item) => {
    const rep = item.reportText.trim().toLowerCase();
    const sum = (item.sSummary || '').trim().toLowerCase();
    if (
      (rep.length >= 12 && lowerBody.includes(rep)) ||
      (item.triggersS && sum.length >= 10 && lowerS.includes(sum))
    ) {
      if (!organState.catalogIds.includes(item.id)) {
        organState.catalogIds.push(item.id);
      }
      if (item.triggersS) {
        registerS(`s_cat_${item.id}`, item.sSummary || item.label.toLowerCase(), 'obecne');
      }
    }
  });

  if (/Torbiele\s+cienkościenne/i.test(bodyPart)) {
    organState.thinWalledCysts = true;
  }

  const recognizedAnything =
    reportCategory !== '' ||
    nodules.length > 0 ||
    cysts.length > 0 ||
    airways.length > 0 ||
    knownSIds.length > 0 ||
    organState.catalogIds.length > 0;

  return {
    inputId: input.id,
    orderIndex,
    examDateIso,
    dateLabel: examDateIso
      ? formatIsoToPolishDate(examDateIso)
      : isBaseline
      ? 'Wyjściowe'
      : `Bad. #${orderIndex + 1}`,
    isBaseline,
    annualRoundNumber,
    reportCategory,
    referencedBaselineDateIso,
    nodules,
    cysts,
    airways,
    knownSIds,
    knownSLabels,
    sMeasurements,
    organState,
    recognizedAnything,
  };
}

export interface PriorExamSnippetPreview {
  hasContent: boolean;
  recognized: boolean;
  detectedDateIso: string;
  category: LungRadsCategory | '';
  noduleCount: number;
  cystCount: number;
  airwayCount: number;
  isBaseline: boolean;
}

/**
 * Fast lightweight preview for each paste slot in Step 1 so the radiologist immediately
 * sees what date, Lung-RADS category, and lesion count were detected in that pasted report.
 */
export function inspectPriorExamSnippet(
  rawText: string,
  manualDateIso = ''
): PriorExamSnippetPreview {
  const cleanText = rawText.replace(/\r\n/g, '\n').trim();
  if (!cleanText) {
    return {
      hasContent: false,
      recognized: false,
      detectedDateIso: manualDateIso.trim(),
      category: '',
      noduleCount: 0,
      cystCount: 0,
      airwayCount: 0,
      isBaseline: false,
    };
  }
  const snap = parseSingleExamSnapshot(
    { id: 'preview', examDateIso: manualDateIso, rawText: cleanText },
    0,
    []
  );
  return {
    hasContent: true,
    recognized: snap.recognizedAnything,
    detectedDateIso: snap.examDateIso,
    category: snap.reportCategory,
    noduleCount: snap.nodules.filter((n) => !n.resolved).length,
    cystCount: snap.cysts.filter((c) => !c.resolved).length,
    airwayCount: snap.airways.filter((a) => !a.resolved).length,
    isBaseline: snap.isBaseline,
  };
}

function areNoduleTypesCompatible(a: NoduleType, b: NoduleType): number {
  if (a === b) return 2; // exact match
  if (a === 'benign' || b === 'benign') return 0;
  // Allow biological transition ggn <-> part_solid or part_solid <-> solid
  if (
    (a === 'ggn' && b === 'part_solid') ||
    (a === 'part_solid' && b === 'ggn') ||
    (a === 'part_solid' && b === 'solid') ||
    (a === 'solid' && b === 'part_solid') ||
    (a === 'juxtapleural' && b === 'solid') ||
    (a === 'solid' && b === 'juxtapleural')
  ) {
    return 1;
  }
  return 0;
}

interface NoduleTrack {
  trackId: string;
  latest: SnapshotNodule;
  baselineMeanMm: string;
  baselineVolumeMm3: string;
  baselineExamDateIso: string;
  history: NoduleHistoryPoint[];
  resolvedInPrior: boolean;
}

function matchNoduleToTrack(
  candidate: SnapshotNodule,
  tracks: NoduleTrack[],
  usedTrackIds: Set<string>
): NoduleTrack | null {
  let bestTrack: NoduleTrack | null = null;
  let bestScore = -Infinity;
  const candMean = parseDecimal(candidate.meanMm);

  for (const track of tracks) {
    if (usedTrackIds.has(track.trackId) || track.resolvedInPrior) continue;

    const typeScore = areNoduleTypesCompatible(track.latest.type, candidate.type);
    if (typeScore === 0) continue;

    // Location compatibility
    const locA = track.latest.locationCode.trim().toUpperCase();
    const locB = candidate.locationCode.trim().toUpperCase();
    let locScore = 0;
    if (locA && locB) {
      if (locA !== locB) continue; // Different anatomical segment -> distinct nodule!
      locScore = 100;
    } else {
      locScore = 10; // Fallback if one report lacked segment code
    }

    // Size proximity breaks ties when multiple nodules share the same segment
    const trackMean = parseDecimal(track.latest.meanMm);
    let sizeScore = 0;
    if (candMean !== null && trackMean !== null) {
      const diff = Math.abs(candMean - trackMean);
      if (!locA || !locB) {
        if (diff > 6.0) continue;
      }
      sizeScore = Math.max(-30, 20 - diff * 3);
    }

    const totalScore = locScore + typeScore * 15 + sizeScore;
    if (totalScore > bestScore) {
      bestScore = totalScore;
      bestTrack = track;
    }
  }

  return bestTrack;
}

interface CystTrack {
  trackId: string;
  latest: SnapshotCyst;
  history: CystHistoryPoint[];
  resolvedInPrior: boolean;
}

function matchCystToTrack(
  candidate: SnapshotCyst,
  tracks: CystTrack[],
  usedTrackIds: Set<string>
): CystTrack | null {
  let bestTrack: CystTrack | null = null;
  let bestScore = -Infinity;
  const candDiam = parseDecimal(candidate.diameterMm);

  for (const track of tracks) {
    if (usedTrackIds.has(track.trackId) || track.resolvedInPrior) continue;
    const locA = track.latest.locationCode.trim().toUpperCase();
    const locB = candidate.locationCode.trim().toUpperCase();
    if (locA && locB && locA !== locB) continue;

    const prevDiam = parseDecimal(track.latest.diameterMm);
    const diff = candDiam !== null && prevDiam !== null ? Math.abs(candDiam - prevDiam) : 0;
    const score = (locA && locB ? 100 : 10) - diff;
    if (score > bestScore) {
      bestScore = score;
      bestTrack = track;
    }
  }
  return bestTrack;
}

interface AirwayTrack {
  trackId: string;
  latest: SnapshotAirway;
  history: AirwayHistoryPoint[];
  resolvedInPrior: boolean;
}

function matchAirwayToTrack(
  candidate: SnapshotAirway,
  tracks: AirwayTrack[],
  usedTrackIds: Set<string>
): AirwayTrack | null {
  for (const track of tracks) {
    if (usedTrackIds.has(track.trackId) || track.resolvedInPrior) continue;
    if (track.latest.level !== candidate.level) continue;
    const detA = track.latest.locationDetail.trim().toLowerCase();
    const detB = candidate.locationDetail.trim().toLowerCase();
    if (detA && detB && detA !== detB) continue;
    return track;
  }
  return null;
}

function buildPreInputTrendAlert(track: NoduleTrack): string | undefined {
  const active = track.history.filter((h) => !h.resolved);
  if (active.length < 2) return undefined;

  const firstMean = parseDecimal(active[0].meanMm);
  const lastMean = parseDecimal(active[active.length - 1].meanMm);
  if (firstMean === null || lastMean === null) return undefined;

  const delta = Math.round((lastMean - firstMean) * 10) / 10;
  if (delta > 1.5) {
    return `Uwaga: w poprzednich ${active.length} badaniach widoczny wzrost (${formatMm(firstMean)} → ${formatMm(lastMean)} mm, +${formatMm(delta)} mm) — wpisz obecne wymiary!`;
  }
  if (delta >= 0.8 && active.length >= 3) {
    return `Uwaga: łagodny trend wzrostowy w poprzednich ${active.length} badaniach (${formatMm(firstMean)} → ${formatMm(lastMean)} mm, +${formatMm(delta)} mm) — sprawdź obecne wymiary!`;
  }
  if (delta < -1.5) {
    return `W poprzednich ${active.length} badaniach zmniejszenie (${formatMm(firstMean)} → ${formatMm(lastMean)} mm).`;
  }
  return `Dotychczas stabilny w ${active.length} badaniach (${formatMm(firstMean)} → ${formatMm(lastMean)} mm).`;
}

export interface ParsePriorResult {
  nextState: ReportState;
  summary: PriorImportSummary;
  recognizedAnything: boolean;
}

/**
 * Parses 1 or many prior NDTK reports from RIS, sorts them chronologically from oldest
 * (baseline) to newest, links nodules/cysts/airways/Modifier S findings across time,
 * and pre-populates Template 2 with complete multi-exam longitudinal history.
 */
export function parseMultiplePriorReports(
  exams: PriorExamInput[],
  catalog: CatalogItem[]
): ParsePriorResult {
  const nonEmpty = exams.filter((e) => e.rawText.trim().length > 0);
  const rawSnapshots = nonEmpty.map((e, idx) => parseSingleExamSnapshot(e, idx, catalog));
  const validSnapshots = rawSnapshots.filter((s) => s.recognizedAnything);

  const next = createInitialReportState();
  next.technique.templateMode = 'followup';

  if (validSnapshots.length === 0) {
    const emptySummary: PriorImportSummary = {
      examCount: 0,
      examTimeline: [],
      previousCategory: '',
      noduleCount: 0,
      cystCount: 0,
      airwayCount: 0,
      knownSCount: 0,
      knownSLabels: [],
      priorSHistories: [],
      detectedDateIso: '',
      baselineDateIso: '',
      notes: [],
    };
    return { nextState: next, summary: emptySummary, recognizedAnything: false };
  }

  // Sort chronologically ascending (oldest -> newest):
  // - Dated exams sorted strictly by ISO date.
  // - Undated exams flagged as baseline go before dated exams; other undated keep input order.
  const sortedSnapshots = [...validSnapshots].sort((a, b) => {
    if (a.examDateIso && b.examDateIso) {
      const cmp = a.examDateIso.localeCompare(b.examDateIso);
      return cmp !== 0 ? cmp : a.orderIndex - b.orderIndex;
    }
    if (!a.examDateIso && a.isBaseline && (b.examDateIso || !b.isBaseline)) return -1;
    if (!b.examDateIso && b.isBaseline && (a.examDateIso || !a.isBaseline)) return 1;
    return a.orderIndex - b.orderIndex;
  });

  // Refresh human-readable labels after chronological sort
  sortedSnapshots.forEach((snap, idx) => {
    if (snap.examDateIso) {
      snap.dateLabel = formatIsoToPolishDate(snap.examDateIso);
    } else if (snap.isBaseline || (idx === 0 && sortedSnapshots.length > 1)) {
      snap.dateLabel = `Bad. #${idx + 1} (wyjśc.)`;
    } else {
      snap.dateLabel = `Bad. #${idx + 1}`;
    }
  });

  const earliestSnap = sortedSnapshots[0];
  const latestSnap = sortedSnapshots[sortedSnapshots.length - 1];

  // Technique dates & category from latest exam (+ baseline date from earliest exam or earlier referenced baseline)
  const detectedDateIso = latestSnap.examDateIso;
  let baselineDateIso = '';
  const referencedBaseCandidates = sortedSnapshots
    .map((s) => s.referencedBaselineDateIso)
    .filter(Boolean)
    .sort();
  if (sortedSnapshots.length >= 2 && earliestSnap.examDateIso) {
    baselineDateIso = earliestSnap.examDateIso;
    if (
      referencedBaseCandidates.length > 0 &&
      referencedBaseCandidates[0] < baselineDateIso
    ) {
      baselineDateIso = referencedBaseCandidates[0];
    }
    if (baselineDateIso === detectedDateIso) {
      baselineDateIso = '';
    }
  } else if (latestSnap.referencedBaselineDateIso && latestSnap.referencedBaselineDateIso !== detectedDateIso) {
    baselineDateIso = latestSnap.referencedBaselineDateIso;
  }

  next.technique.previousExamDate = detectedDateIso;
  next.technique.baselineExamDate = baselineDateIso;
  next.technique.previousCategory = latestSnap.reportCategory;

  const previousCategory = latestSnap.reportCategory;
  if (previousCategory === '3') {
    next.technique.followupType = 'control_6m';
    next.technique.followupAfterCategory = '3';
  } else if (previousCategory === '4A') {
    next.technique.followupType = 'control_3m';
    next.technique.followupAfterCategory = '4A';
  } else if (previousCategory === '0') {
    next.technique.followupType = 'control_1_3m';
    next.technique.followupAfterCategory = '0';
  } else {
    next.technique.followupType = 'annual';
    if (latestSnap.annualRoundNumber !== null) {
      next.technique.annualRoundNumber = String(latestSnap.annualRoundNumber + 1);
    } else {
      next.technique.annualRoundNumber = String(Math.max(2, sortedSnapshots.length + 1));
    }
  }

  const intervalCalc = detectedDateIso ? computeIntervalFromDate(detectedDateIso) : null;
  const intervalFormatted = intervalCalc?.monthsFormatted ?? '';

  // 1. Track Nodules across all chronological snapshots
  const noduleTracks: NoduleTrack[] = [];
  let resolvedInPriorCount = 0;

  sortedSnapshots.forEach((snap) => {
    const usedTrackIds = new Set<string>();
    snap.nodules.forEach((cand) => {
      const matched = matchNoduleToTrack(cand, noduleTracks, usedTrackIds);
      const point: NoduleHistoryPoint = {
        examDateIso: snap.examDateIso,
        label: snap.dateLabel,
        meanMm: cand.meanMm,
        longAxisMm: cand.longAxisMm,
        shortAxisMm: cand.shortAxisMm,
        volumeMm3: cand.volumeMm3,
        solidMeanMm: cand.solidMeanMm || undefined,
        category: cand.category,
        resolved: cand.resolved || undefined,
      };

      if (matched) {
        usedTrackIds.add(matched.trackId);
        matched.history.push(point);
        if (cand.resolved) {
          matched.resolvedInPrior = true;
          resolvedInPriorCount += 1;
        } else {
          matched.latest = cand;
          if (!matched.baselineMeanMm && cand.baselineMeanFromComp) {
            matched.baselineMeanMm = cand.baselineMeanFromComp;
          }
        }
      } else if (!cand.resolved) {
        const trackId = `trk_nod_${noduleTracks.length}`;
        usedTrackIds.add(trackId);
        const initBaselineMean =
          cand.baselineMeanFromComp ||
          (snap.isBaseline || sortedSnapshots.length >= 2 ? cand.meanMm : '');
        noduleTracks.push({
          trackId,
          latest: cand,
          baselineMeanMm: initBaselineMean,
          baselineVolumeMm3: cand.volumeMm3,
          baselineExamDateIso: snap.examDateIso,
          history: [point],
          resolvedInPrior: false,
        });
      }
    });
  });

  // Build imported LungNodule entries from active tracks
  noduleTracks
    .filter((t) => !t.resolvedInPrior)
    .forEach((track, idx) => {
      const latest = track.latest;
      const preAlert = buildPreInputTrendAlert(track);
      const importedNodule: LungNodule = {
        id: `nod_imp_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
        type: latest.type,
        locationCode: latest.locationCode,
        seriesImage: latest.seriesImage,
        longAxisMm: '',
        shortAxisMm: '',
        volumeMm3: '',
        shape: latest.shape,
        margins: latest.margins,
        calcification: latest.calcification,
        dynamics: 'stable',
        solidLongAxisMm: '',
        solidShortAxisMm: '',
        solidVolumeMm3: '',
        solidCompDynamics: 'unchanged',
        solidCompPrevMm: latest.solidMeanMm,
        ggnDoublingInYear: false,
        juxtaPosition: latest.juxtaPosition,
        juxtaFissureDetail: latest.juxtaFissureDetail,
        juxtaShape: latest.juxtaShape,
        benignFeature: latest.benignFeature,
        benignFatHu: latest.benignFatHu,
        benignDiagnosis: latest.benignDiagnosis,
        prevMeanMm: latest.meanMm,
        baselineMeanMm: track.baselineMeanMm,
        intervalMonths: intervalFormatted,
        volumeChangePct: '',
        vdtDays: '',
        prevCategory: latest.category || (latest.type === 'benign' ? '1' : '2'),
        resolvedInflammatory: false,
        customNote: '',
        importedFromPrior: true,
        prevLongAxisMm: latest.longAxisMm,
        prevShortAxisMm: latest.shortAxisMm,
        prevVolumeMm3: latest.volumeMm3,
        prevSolidLongAxisMm: latest.solidLongAxisMm,
        prevSolidShortAxisMm: latest.solidShortAxisMm,
        prevSolidVolumeMm3: latest.solidVolumeMm3,
        baselineVolumeMm3: track.baselineVolumeMm3 || undefined,
        baselineExamDateIso: track.baselineExamDateIso || undefined,
        longitudinalAlert: preAlert,
        history: track.history,
      };
      next.nodules.push(importedNodule);
    });

  // 2. Track Atypical Cysts (T) across all chronological snapshots
  const cystTracks: CystTrack[] = [];
  sortedSnapshots.forEach((snap) => {
    const used = new Set<string>();
    snap.cysts.forEach((cand) => {
      const matched = matchCystToTrack(cand, cystTracks, used);
      const pt: CystHistoryPoint = {
        examDateIso: snap.examDateIso,
        label: snap.dateLabel,
        diameterMm: cand.diameterMm,
        wallThicknessMm: cand.wallThicknessMm,
        category: cand.category,
        resolved: cand.resolved || undefined,
      };
      if (matched) {
        used.add(matched.trackId);
        matched.history.push(pt);
        if (cand.resolved) {
          matched.resolvedInPrior = true;
        } else {
          matched.latest = cand;
        }
      } else if (!cand.resolved) {
        const trackId = `trk_cys_${cystTracks.length}`;
        used.add(trackId);
        cystTracks.push({
          trackId,
          latest: cand,
          history: [pt],
          resolvedInPrior: false,
        });
      }
    });
  });

  cystTracks
    .filter((t) => !t.resolvedInPrior)
    .forEach((track, idx) => {
      const latest = track.latest;
      let alert: string | undefined;
      if (track.history.length >= 2) {
        const firstD = parseDecimal(track.history[0].diameterMm);
        const lastD = parseDecimal(latest.diameterMm);
        const cystDelta =
          firstD !== null && lastD !== null ? Math.round((lastD - firstD) * 10) / 10 : null;
        if (cystDelta !== null && cystDelta > 1.5) {
          alert = `Uwaga: torbiel powiększała się w poprzednich badaniach (${formatMm(firstD!)} → ${formatMm(lastD!)} mm) — sprawdź cechy progresji (Kat. 4B).`;
        } else {
          alert = `Widoczna w ${track.history.length} poprzednich badaniach — sprawdź stabilność (stepped management).`;
        }
      }

      next.cysts.push({
        id: `cys_imp_${Date.now()}_${idx}`,
        locationCode: latest.locationCode,
        seriesImage: latest.seriesImage,
        diameterMm: latest.diameterMm,
        morphology: latest.morphology,
        wallThicknessMm: latest.wallThicknessMm,
        wallType: latest.wallType,
        muralNodule: latest.muralNodule,
        muralNoduleMm: latest.muralNoduleMm,
        dynamics: latest.category === '4A' ? 'stable_3m' : 'stable',
        prevCategory: latest.category || '4A',
        intervalMonths: intervalFormatted,
        customNote: '',
        importedFromPrior: true,
        prevDiameterMm: latest.diameterMm,
        prevWallThicknessMm: latest.wallThicknessMm,
        longitudinalAlert: alert,
        history: track.history,
      });
    });

  // 3. Track Airway Lesions (D) across all chronological snapshots
  const airwayTracks: AirwayTrack[] = [];
  sortedSnapshots.forEach((snap) => {
    const used = new Set<string>();
    snap.airways.forEach((cand) => {
      const matched = matchAirwayToTrack(cand, airwayTracks, used);
      const pt: AirwayHistoryPoint = {
        examDateIso: snap.examDateIso,
        label: snap.dateLabel,
        sizeMm: cand.sizeMm,
        containsAirSecretion: cand.containsAirSecretion,
        resolved: cand.resolved || undefined,
      };
      if (matched) {
        used.add(matched.trackId);
        matched.history.push(pt);
        if (cand.resolved) {
          matched.resolvedInPrior = true;
        } else {
          matched.latest = cand;
        }
      } else if (!cand.resolved) {
        const trackId = `trk_air_${airwayTracks.length}`;
        used.add(trackId);
        airwayTracks.push({
          trackId,
          latest: cand,
          history: [pt],
          resolvedInPrior: false,
        });
      }
    });
  });

  airwayTracks
    .filter((t) => !t.resolvedInPrior)
    .forEach((track, idx) => {
      const latest = track.latest;
      const isSegmentalOrHigherNoAir =
        !latest.containsAirSecretion && latest.level !== 'podsegmentowe';
      const alert =
        track.history.length >= 2 && isSegmentalOrHigherNoAir
          ? `Zmiana przetrwała już w ${track.history.length} poprzednich badaniach — jeśli nadal obecna, eskalacja do Kat. 4B.`
          : undefined;

      next.airways.push({
        id: `air_imp_${Date.now()}_${idx}`,
        level: latest.level,
        locationDetail: latest.locationDetail,
        seriesImage: latest.seriesImage,
        sizeMm: latest.sizeMm,
        containsAirSecretion: latest.containsAirSecretion,
        dynamics: isSegmentalOrHigherNoAir ? 'persistent_3m' : 'baseline',
        customNote: '',
        importedFromPrior: true,
        prevSizeMm: latest.sizeMm,
        longitudinalAlert: alert,
        history: track.history,
      });
    });

  // 4. Merge organ state (preferring latest exam, accumulating chronic findings & ALL known S IDs)
  const knownSIds: string[] = [];
  const knownSLabels: string[] = [];
  const sHistoryMap = new Map<string, PriorSMeasurementHistory>();
  const mergedCatalogSet = new Set<string>();

  sortedSnapshots.forEach((snap) => {
    snap.knownSIds.forEach((sId) => {
      if (!knownSIds.includes(sId)) {
        knownSIds.push(sId);
        knownSLabels.push(snap.knownSLabels[sId] || sId);
      }
    });

    snap.sMeasurements.forEach((m) => {
      const existing = sHistoryMap.get(m.sId);
      if (existing) {
        existing.entries.push({ dateLabel: snap.dateLabel, detail: m.detail });
      } else {
        sHistoryMap.set(m.sId, {
          sId: m.sId,
          label: m.label,
          entries: [{ dateLabel: snap.dateLabel, detail: m.detail }],
        });
      }
    });

    const org = snap.organState;
    if (org.emphysema !== 'none') next.emphysema = org.emphysema;
    if (org.cacGrade !== 'none') next.cacGrade = org.cacGrade;
    if (org.cacAgatstonScore) next.cacAgatstonScore = org.cacAgatstonScore;
    if (org.pleuralEffusion !== 'none') {
      next.pleuralEffusion = org.pleuralEffusion;
      next.pleuralEffusionSide = org.pleuralEffusionSide;
      if (org.pleuralEffusionThicknessMm) {
        next.pleuralEffusionThicknessMm = org.pleuralEffusionThicknessMm;
      }
    }
    if (org.pericardialEffusion !== 'none') {
      next.pericardialEffusion = org.pericardialEffusion;
      if (org.pericardialThicknessMm) {
        next.pericardialThicknessMm = org.pericardialThicknessMm;
      }
    }
    if (org.cardiomegaly) next.cardiomegaly = true;
    if (org.aortaDilation) {
      next.aortaDilation = true;
      if (org.aortaDiameterMm) next.aortaDiameterMm = org.aortaDiameterMm;
    }
    if (org.pulmonaryTrunkDilation) {
      next.pulmonaryTrunkDilation = true;
      if (org.pulmonaryTrunkMm) next.pulmonaryTrunkMm = org.pulmonaryTrunkMm;
    }
    if (org.thyroid !== 'normal') {
      next.thyroid = org.thyroid;
      if (org.thyroidDetail) next.thyroidDetail = org.thyroidDetail;
    }
    if (org.mediastinalMass) {
      next.mediastinalMass = true;
      if (org.mediastinalMassDetail) next.mediastinalMassDetail = org.mediastinalMassDetail;
    }
    if (org.lymphNodes !== 'normal') {
      next.lymphNodes = org.lymphNodes;
      if (org.lymphNodeStation) next.lymphNodeStation = org.lymphNodeStation;
      if (org.lymphNodeShortAxisMm) next.lymphNodeShortAxisMm = org.lymphNodeShortAxisMm;
    }
    if (org.liverLesion) {
      next.liverLesion = true;
      if (org.liverLesionDetail) next.liverLesionDetail = org.liverLesionDetail;
    }
    if (org.adrenals !== 'normal') {
      next.adrenals = org.adrenals;
      if (org.adrenalDetail) next.adrenalDetail = org.adrenalDetail;
    }
    if (org.renalLesion) {
      next.renalLesion = true;
      if (org.renalLesionDetail) next.renalLesionDetail = org.renalLesionDetail;
    }
    if (org.aaa) {
      next.aaa = true;
      if (org.aaaDiameterMm) next.aaaDiameterMm = org.aaaDiameterMm;
    }
    if (org.thinWalledCysts) next.thinWalledCysts = true;
    org.catalogIds.forEach((cid) => mergedCatalogSet.add(cid));
  });

  next.selectedCatalogIds = Array.from(mergedCatalogSet);
  next.priorKnownSIds = [...knownSIds];
  next.excludedSIds = [...knownSIds];

  // Keep S histories that either have >= 2 longitudinal points or have an explicit measurement
  const priorSHistories = Array.from(sHistoryMap.values()).filter(
    (h) => h.entries.length >= 2 || (h.entries.length === 1 && /\d/.test(h.entries[0].detail))
  );

  const notes: string[] = [];
  if (!detectedDateIso) {
    notes.push(
      'Wpisz datę ostatniego badania poprzedniego, aby automatycznie wyliczyć odstęp (mies.) i VDT.'
    );
  }
  if (sortedSnapshots.length >= 2 && next.nodules.length > 0) {
    notes.push(
      `Połączono ${sortedSnapshots.length} badania w chronologiczną oś czasu — wpisanie obecnych wymiarów w Kroku 2 automatycznie wykryje powolny wzrost (Kat. 4B), VDT od wyjściowego oraz wieloletnią stabilność.`
    );
  } else if (next.nodules.length > 0) {
    notes.push(
      'Przejdź do Kroku 2 (Płuca) i wpisz nowe wymiary lub kliknij „Stabilny (jak poprzednio)”.'
    );
  }
  if (resolvedInPriorCount > 0) {
    notes.push(
      `Pominięto ${resolvedInPriorCount} zmianę(y), które ustąpiły już w poprzednich badaniach.`
    );
  }
  if (knownSIds.length > 0) {
    notes.push(
      `Znaleziska S z wcześniejszych badań (${knownSIds.length}) domyślnie oznaczono jako znane/stabilne — bez Modyfikatora S (historię wymiarów sprawdzisz w Kroku 8).`
    );
  }

  const summary: PriorImportSummary = {
    examCount: sortedSnapshots.length,
    examTimeline: sortedSnapshots.map((s) => ({
      dateLabel: s.dateLabel,
      examDateIso: s.examDateIso,
      category: s.reportCategory,
      noduleCount: s.nodules.filter((n) => !n.resolved).length,
    })),
    previousCategory,
    noduleCount: next.nodules.length,
    cystCount: next.cysts.length,
    airwayCount: next.airways.length,
    knownSCount: knownSIds.length,
    knownSLabels,
    priorSHistories,
    detectedDateIso,
    baselineDateIso,
    notes,
  };

  next.priorImportSummary = summary;

  return {
    nextState: next,
    summary,
    recognizedAnything: true,
  };
}

/**
 * Single-report convenience wrapper (delegates to parseMultiplePriorReports).
 */
export function parsePriorReportText(
  rawText: string,
  catalog: CatalogItem[],
  manualPreviousDateIso = ''
): ParsePriorResult {
  return parseMultiplePriorReports(
    [{ id: 'single_prior', examDateIso: manualPreviousDateIso, rawText }],
    catalog
  );
}
