import {
  AirwayLevel,
  AirwayNodule,
  AtypicalCyst,
  BenignFeature,
  CatalogItem,
  JuxtapleuralPosition,
  JuxtapleuralShape,
  LungNodule,
  LungRadsCategory,
  NoduleMargins,
  NoduleShape,
  NoduleType,
  PriorImportSummary,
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

export function computeIntervalFromDate(
  previousExamDateIso: string,
  referenceDate: Date = new Date()
): IntervalCalc | null {
  const m = previousExamDateIso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const prev = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const curr = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffMs = curr.getTime() - prev.getTime();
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

/**
 * Recalculates automatic follow-up comparison metrics (intervalMonths, volumeChangePct,
 * vdtDays, and automatic dynamics / solidCompDynamics) when new dimensions or previous date change.
 */
export function recalculateNoduleMetrics(
  nodule: LungNodule,
  previousExamDateIso: string,
  options?: { syncInterval?: boolean; autoDynamics?: boolean }
): LungNodule {
  const syncInterval = options?.syncInterval ?? false;
  const autoDynamics = options?.autoDynamics ?? true;
  const next: LungNodule = { ...nodule };

  if (next.resolvedInflammatory || next.dynamics === 'resolved') {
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

  // 1. Auto-calculate diameter delta & dynamics for imported/prior nodules
  const currMean = computeMeanDiameter(next.longAxisMm, next.shortAxisMm);
  const prevMean = parseDecimal(next.prevMeanMm);
  if (autoDynamics && currMean !== null && prevMean !== null && next.dynamics !== 'new') {
    const delta = Math.round((currMean - prevMean) * 10) / 10;
    if (delta > 1.5 && (intervalMonthsNum === null || intervalMonthsNum <= 12)) {
      next.dynamics = 'growing';
    } else if (delta > 1.5) {
      next.dynamics = 'slow_growth';
    } else if (delta < -1.5) {
      next.dynamics = 'shrinking';
    } else {
      next.dynamics = 'stable';
    }
  }

  // 2. For part-solid: auto-compare solid component against prior solid component
  if (autoDynamics && next.type === 'part_solid') {
    const currSolid = computeMeanDiameter(next.solidLongAxisMm, next.solidShortAxisMm);
    const prevSolid = parseDecimal(next.solidCompPrevMm);
    if (currSolid !== null && prevSolid !== null) {
      const solidDelta = Math.round((currSolid - prevSolid) * 10) / 10;
      if (solidDelta > 1.5) {
        next.solidCompDynamics = 'growing';
      } else {
        next.solidCompDynamics = 'unchanged';
      }
    } else if (currSolid !== null && prevSolid === null && next.importedFromPrior) {
      next.solidCompDynamics = 'new';
    }
  }

  // 3. Auto-calculate Volume % change and VDT when both prior and current volumes exist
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
  }

  return next;
}

function polishDateToIso(raw: string): string {
  const m = raw.trim().match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  if (!m) return '';
  const dd = m[1].padStart(2, '0');
  const mm = m[2].padStart(2, '0');
  const yyyy = m[3];
  return `${yyyy}-${mm}-${dd}`;
}

function extractSegmentCode(text: string): string {
  // Prefer canonical PS1..PS10 / LS1+2 / LS3..LS10 anywhere in line
  const match = text.match(/\b(PS10|PS[1-9]|LS1\+2|LS10|LS[3-9])\b/i);
  if (match) {
    return match[1].toUpperCase();
  }
  return '';
}

function extractSeriesImage(text: string): string {
  const match = text.match(/(?:ser\.?|seria)\s*([0-9]+\s*[/\-]\s*[0-9]+)/i);
  if (match) {
    return match[1].replace(/\s+/g, '').replace('-', '/');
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

  // Match "L × S mm" or "L x S mm"
  const pairMatch = fragment.match(
    /(\d+(?:[.,]\d+)?)\s*[×xX]\s*(\d+(?:[.,]\d+)?)\s*mm/i
  );
  if (pairMatch) {
    longMm = pairMatch[1].replace('.', ',');
    shortMm = pairMatch[2].replace('.', ',');
  } else {
    const singleMatch = fragment.match(/wymiar(?:ze)?(?:\s+całkowity)?\s+(\d+(?:[.,]\d+)?)\s*mm/i);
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

function parseSingleNoduleLine(
  line: string,
  comparisonLine: string,
  priorWasBaseline: boolean,
  intervalFormatted: string,
  index: number
): LungNodule | null {
  // Skip already resolved nodules
  if (/ustąpił(?:a)?\s+całkowicie|uległ\s+całkowitej\s+regresji/i.test(line)) {
    return null;
  }

  // Identify morphological type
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
  const prevCategory = extractCategoryBracket(line);

  // Split part-solid total vs solid component fragment cleanly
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

  // Margins
  let margins: NoduleMargins = 'gladkie';
  if (/spikularn/i.test(line)) margins = 'spikularne';
  else if (/płatowat/i.test(line)) margins = 'platowate';

  // Shape
  let shape: NoduleShape = 'okragly';
  if (/nieregularn/i.test(line)) shape = 'nieregularny';
  else if (/owaln/i.test(line)) shape = 'owalny';

  // Calcification
  const calcification = /niecharakterystyczn.*zwapnien/i.test(line)
    ? 'niecharakterystyczne'
    : 'brak';

  // Juxtapleural details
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

  // Benign details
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

  // Baseline diameter from comparison line (if prior report was already a follow-up)
  let baselineMeanMm = '';
  const baseMeanMatch = comparisonLine.match(/wyjściowo\s+śr\.?\s*(\d+(?:[.,]\d+)?)\s*mm/i);
  if (baseMeanMatch) {
    baselineMeanMm = baseMeanMatch[1].replace('.', ',');
  } else if (priorWasBaseline && totalDims.meanMm) {
    baselineMeanMm = totalDims.meanMm;
  }

  return {
    id: `nod_imp_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 5)}`,
    type,
    locationCode,
    seriesImage,
    // Leave current measurement fields empty so radiologist enters new CT measurements
    // (or clicks "Stabilny (jak poprzednio)" in 1 click)
    longAxisMm: '',
    shortAxisMm: '',
    volumeMm3: '',
    shape,
    margins,
    calcification,
    dynamics: 'stable',
    solidLongAxisMm: '',
    solidShortAxisMm: '',
    solidVolumeMm3: '',
    solidCompDynamics: 'unchanged',
    solidCompPrevMm: solidDims.meanMm,
    ggnDoublingInYear: false,
    juxtaPosition,
    juxtaFissureDetail,
    juxtaShape,
    benignFeature,
    benignFatHu,
    benignDiagnosis,
    prevMeanMm: totalDims.meanMm,
    baselineMeanMm,
    intervalMonths: intervalFormatted,
    volumeChangePct: '',
    vdtDays: '',
    prevCategory: prevCategory || (type === 'benign' ? '1' : '2'),
    resolvedInflammatory: false,
    customNote: '',
    importedFromPrior: true,
    prevLongAxisMm: totalDims.longMm,
    prevShortAxisMm: totalDims.shortMm,
    prevVolumeMm3: totalDims.volumeMm3,
    prevSolidLongAxisMm: solidDims.longMm,
    prevSolidShortAxisMm: solidDims.shortMm,
    prevSolidVolumeMm3: solidDims.volumeMm3,
  };
}

function parseAtypicalCystLine(
  line: string,
  intervalFormatted: string,
  index: number
): AtypicalCyst | null {
  if (/ustąpił/i.test(line)) return null;
  const locationCode = extractSegmentCode(line);
  const seriesImage = extractSeriesImage(line);
  const prevCategory = extractCategoryBracket(line) || '4A';

  const diamMatch = line.match(/,\s*śr\.?\s*(\d+(?:[.,]\d+)?)\s*mm/i);
  const prevDiam = diamMatch ? diamMatch[1].replace('.', ',') : '';

  const morphology: AtypicalCyst['morphology'] = /wielokomorow/i.test(line)
    ? 'wielokomorowa'
    : 'gruboscienna';

  const wallMatch = line.match(/ściana\s*(\d+(?:[.,]\d+)?)\s*mm/i);
  const prevWall = wallMatch ? wallMatch[1].replace('.', ',') : '2,5';

  let wallType: AtypicalCyst['wallType'] = 'asymetryczne';
  if (/jednolit/i.test(line)) wallType = 'jednolite';
  else if (/guzkow/i.test(line)) wallType = 'guzkowe';

  let muralNodule: AtypicalCyst['muralNodule'] = 'brak';
  let muralNoduleMm = '';
  if (/guzkiem\s+przyściennym/i.test(line)) {
    if (/częściowo\s+litym/i.test(line)) muralNodule = 'part_solid';
    else if (/GGN/i.test(line)) muralNodule = 'ggn';
    else muralNodule = 'lity';
    const muralMatch = line.match(/guzkiem\s+przyściennym[^,\[]*śr\.?\s*(\d+(?:[.,]\d+)?)\s*mm/i);
    if (muralMatch) muralNoduleMm = muralMatch[1].replace('.', ',');
  }

  return {
    id: `cys_imp_${Date.now()}_${index}`,
    locationCode,
    seriesImage,
    diameterMm: prevDiam,
    morphology,
    wallThicknessMm: prevWall,
    wallType,
    muralNodule,
    muralNoduleMm,
    dynamics: prevCategory === '4A' ? 'stable_3m' : 'stable',
    prevCategory,
    intervalMonths: intervalFormatted,
    customNote: '',
    importedFromPrior: true,
    prevDiameterMm: prevDiam,
    prevWallThicknessMm: prevWall,
  };
}

function parseAirwayLine(line: string, index: number): AirwayNodule | null {
  if (/ustąpił/i.test(line)) return null;

  let level: AirwayLevel = 'segmentowe';
  if (/tchawic/i.test(line)) level = 'tchawica';
  else if (/oskrzelu\s+głównym\s+prawym/i.test(line)) level = 'oskrzele_glowne_prawe';
  else if (/oskrzelu\s+głównym\s+lewym/i.test(line)) level = 'oskrzele_glowne_lewe';
  else if (/płatowym/i.test(line)) level = 'platowe';
  else if (/podsegmentowym/i.test(line)) level = 'podsegmentowe';

  const seriesImage = extractSeriesImage(line);
  const sizeMatch = line.match(/wymiar(?:ze)?\s+(\d+(?:[.,]\d+)?)\s*mm/i);
  const prevSize = sizeMatch ? sizeMatch[1].replace('.', ',') : '';
  const containsAirSecretion = /z\s+zawartością\s+pęcherzyków\s+powietrza/i.test(line);

  let locationDetail = '';
  const detailMatch = line.match(
    /(?:tchawicy|oskrzelu\s+(?:głównym\s+(?:prawym|lewym)|płatowym|segmentowym|podsegmentowym))\s*\(([^)]+)\)/i
  );
  if (detailMatch && !/^ser\.?/i.test(detailMatch[1].trim())) {
    locationDetail = detailMatch[1].trim();
  }

  return {
    id: `air_imp_${Date.now()}_${index}`,
    level,
    locationDetail,
    seriesImage,
    sizeMm: prevSize,
    containsAirSecretion,
    dynamics: 'persistent_3m',
    customNote: '',
    importedFromPrior: true,
    prevSizeMm: prevSize,
  };
}

export interface ParsePriorResult {
  nextState: ReportState;
  summary: PriorImportSummary;
  recognizedAnything: boolean;
}

export function parsePriorReportText(
  rawText: string,
  catalog: CatalogItem[],
  manualPreviousDateIso = ''
): ParsePriorResult {
  const cleanText = rawText.replace(/\r\n/g, '\n').trim();
  const lines = cleanText.split('\n').map((l) => l.trim());
  const next = createInitialReportState();

  next.technique.templateMode = 'followup';

  // 1. Detect if prior report was baseline vs follow-up (and annual round number)
  const priorWasBaseline =
    /Badanie\s+wyjściowe/i.test(cleanText) && !/BADANIE\s+KONTROLNE/i.test(cleanText);
  const roundMatch = cleanText.match(/runda\s+(\d+)/i);

  // 2. Detect previous Lung-RADS category from WNIOSKI
  let previousCategory: LungRadsCategory | '' = '';
  const wnioskiCatMatch = cleanText.match(
    /Lung-RADS(?:\s+v2022)?\s*[:\-]\s*(?:kategoria\s*)?(4X|4B|4A|0|1|2|3)S?\b/i
  );
  if (wnioskiCatMatch) {
    previousCategory = wnioskiCatMatch[1].toUpperCase() as LungRadsCategory;
  }
  next.technique.previousCategory = previousCategory;

  // Auto-select follow-up type based on prior category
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
    if (roundMatch) {
      next.technique.annualRoundNumber = String(Number(roundMatch[1]) + 1);
    } else if (priorWasBaseline) {
      next.technique.annualRoundNumber = '2';
    }
  }

  // 3. Detect dates: manual previous date takes priority; also scan RIS header for "Data badania: DD.MM.RRRR"
  let detectedDateIso = manualPreviousDateIso.trim();
  if (!detectedDateIso) {
    const headerDateMatch = cleanText.match(
      /data\s+badania\s*[:\-]\s*(\d{1,2}[./-]\d{1,2}[./-]\d{4})/i
    );
    if (headerDateMatch) {
      detectedDateIso = polishDateToIso(headerDateMatch[1]);
    }
  }
  next.technique.previousExamDate = detectedDateIso;

  // Detect earlier baseline date if prior report was already a follow-up
  let baselineDateIso = '';
  const baseDateMatch = cleanText.match(
    /badaniem\s+wyjściowym\s+z\s+dnia\s+(\d{1,2}[./-]\d{1,2}[./-]\d{4})/i
  );
  if (baseDateMatch) {
    baselineDateIso = polishDateToIso(baseDateMatch[1]);
    next.technique.baselineExamDate = baselineDateIso;
  }

  const intervalCalc = detectedDateIso ? computeIntervalFromDate(detectedDateIso) : null;
  const intervalFormatted = intervalCalc?.monthsFormatted ?? '';

  // 4. Parse Nodules (supports Roman I., II., III. AND legacy G1:, G2: formats!)
  const noduleLineRegex = /^(?:(?:[IVX]{1,5})\.|G\d+[:.])\s+Guzek\b/i;
  const cystLineRegex = /^(?:[-•]\s*)?T\d+[:.]\s*torbiel\s+atypowa/i;
  const airwayLineRegex = /^(?:[-•]\s*)?D\d+[:.]\s*zmiana\s+wewnątrzoskrzelowa/i;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line) continue;

    if (noduleLineRegex.test(line)) {
      const nextLine = lines[i + 1] ?? '';
      const compLine = /^Porównanie:/i.test(nextLine) ? nextLine : '';
      const parsed = parseSingleNoduleLine(
        line,
        compLine,
        priorWasBaseline,
        intervalFormatted,
        next.nodules.length
      );
      if (parsed) {
        next.nodules.push(parsed);
      }
      continue;
    }

    if (cystLineRegex.test(line)) {
      const parsedCyst = parseAtypicalCystLine(line, intervalFormatted, next.cysts.length);
      if (parsedCyst) {
        next.cysts.push(parsedCyst);
      }
      continue;
    }

    if (airwayLineRegex.test(line)) {
      const parsedAirway = parseAirwayLine(line, next.airways.length);
      if (parsedAirway) {
        next.airways.push(parsedAirway);
      }
      continue;
    }
  }

  // 5. Parse Prior Modifier S Findings (and chronic structured findings) -> pre-mark as known/stable (excluded from S)
  const knownSIds: string[] = [];
  const knownSLabels: string[] = [];
  const registerKnownS = (id: string, label: string) => {
    if (!knownSIds.includes(id)) {
      knownSIds.push(id);
      knownSLabels.push(label);
    }
  };

  // Extract the OPIS body (before WNIOSKI) and the WNIOSKI S-line separately
  const [bodyPart, wnioskiPart = ''] = cleanText.split(/\nWNIOSKI:/i);
  const sLineMatch = wnioskiPart.match(/Znaleziska\s+dodatkowe\s*\(S\)\s*:\s*([^\n]+)/i);
  const sSourceText = `${bodyPart}\n${sLineMatch ? sLineMatch[1] : ''}`;

  // Emphysema
  if (/umiarkowana\s*\/?\s*ciężka\s+rozedma/i.test(sSourceText)) {
    next.emphysema = 'moderate_severe';
    registerKnownS('s_emphysema', 'umiarkowana / ciężka rozedma płuc');
  } else if (/łagodna\s+rozedma/i.test(bodyPart)) {
    next.emphysema = 'mild';
  }

  // CAC
  if (/zwapnienia\s+w\s+tętnicach\s+wieńcowych\s*:\s*ciężkie|ciężkie\s+zwapnienia\s+w\s+tętnicach\s+wieńcowych/i.test(sSourceText)) {
    next.cacGrade = 'severe';
    registerKnownS('s_cac', 'ciężkie zwapnienia w tętnicach wieńcowych');
  } else if (/zwapnienia\s+w\s+tętnicach\s+wieńcowych\s*:\s*umiarkowane|umiarkowane\s+zwapnienia\s+w\s+tętnicach\s+wieńcowych/i.test(sSourceText)) {
    next.cacGrade = 'moderate';
    registerKnownS('s_cac', 'umiarkowane zwapnienia w tętnicach wieńcowych');
  } else if (/zwapnienia\s+w\s+tętnicach\s+wieńcowych\s*:\s*łagodne/i.test(bodyPart)) {
    next.cacGrade = 'mild';
  }

  // Pleural effusion
  if (/umiarkowan[ay]\s*\/?\s*duż[ay]\s+(?:ilość\s+płynu|płyn)\s+w\s+jamie\s+opłucnej/i.test(sSourceText)) {
    next.pleuralEffusion = 'moderate_large';
    if (/obustronn/i.test(sSourceText)) next.pleuralEffusionSide = 'obustronnie';
    else if (/lewej|lewostronn/i.test(sSourceText)) next.pleuralEffusionSide = 'lewa';
    else next.pleuralEffusionSide = 'prawa';
    registerKnownS('s_pleural_effusion', 'płyn w jamie opłucnej');
  }

  // Pericardial effusion
  if (/umiarkowana\s*\/?\s*duża\s+ilość\s+płynu\s+w\s+worku\s+osierdziowym/i.test(sSourceText)) {
    next.pericardialEffusion = 'moderate_large';
    registerKnownS('s_pericardial_effusion', 'płyn w worku osierdziowym');
  }

  // Cardiomegaly
  if (/kardiomegalia|powiększenie\s+sylwetki\s+serca/i.test(bodyPart)) {
    next.cardiomegaly = true;
  }

  // Thoracic aorta dilation
  const aortaMatch = sSourceText.match(
    /poszerzenie\s+aorty\s+piersiowej(?:\s+do\s+(\d+(?:[.,]\d+)?)\s*mm|\s*\((\d+(?:[.,]\d+)?)\s*mm\))?/i
  );
  if (aortaMatch) {
    next.aortaDilation = true;
    const d = aortaMatch[1] || aortaMatch[2];
    if (d) next.aortaDiameterMm = d.replace('.', ',');
    registerKnownS('s_aorta_dilation', 'poszerzenie aorty piersiowej');
  }

  // Pulmonary trunk dilation
  const ptMatch = sSourceText.match(
    /poszerzenie\s+pnia\s+płucnego(?:\s+do\s+(\d+(?:[.,]\d+)?)\s*mm|\s*\((\d+(?:[.,]\d+)?)\s*mm\))?/i
  );
  if (ptMatch) {
    next.pulmonaryTrunkDilation = true;
    const d = ptMatch[1] || ptMatch[2];
    if (d) next.pulmonaryTrunkMm = d.replace('.', ',');
    registerKnownS('s_pulmonary_trunk', 'poszerzenie pnia płucnego');
  }

  // Thyroid >= 15 mm
  if (/tarczycy\s*≥\s*15\s*mm/i.test(sSourceText)) {
    next.thyroid = 'over_15';
    registerKnownS('s_thyroid_over15', 'zmiana ogniskowa tarczycy ≥15 mm');
  } else if (/tarczycy\s*<\s*15\s*mm/i.test(bodyPart)) {
    next.thyroid = 'under_15';
  }

  // Mediastinal mass
  if (/guz\s+śródpiersia/i.test(sSourceText)) {
    next.mediastinalMass = true;
    registerKnownS('s_mediastinal_mass', 'zmiana ogniskowa / guz śródpiersia');
  }

  // Isolated enlarged lymph nodes
  if (/izolowane\s+powiększenie\s+węzłów\s+chłonnych/i.test(sSourceText)) {
    next.lymphNodes = 'enlarged_isolated';
    registerKnownS('s_lymph_nodes_isolated', 'powiększone węzły chłonne śródpiersia');
  }

  // Liver, adrenals, kidney, AAA
  if (/w\s+wątrobie\s*>\s*10\s*mm|wątroby\s*>\s*10\s*mm/i.test(sSourceText)) {
    next.liverLesion = true;
    registerKnownS('s_liver_lesion', 'zmiana ogniskowa wątroby >10 mm');
  }
  if (/nadnercza\s*≥\s*10\s*mm|>\s*10\s*HU/i.test(sSourceText)) {
    next.adrenals = 'suspicious';
    registerKnownS('s_adrenal_suspicious', 'zmiana ogniskowa nadnercza');
  } else if (/gruczolaka\s*\(≤10\s*HU\)/i.test(bodyPart)) {
    next.adrenals = 'adenoma';
  }
  if (/podejrzana\s+zmiana\s+ogniskowa\s+nerki/i.test(sSourceText)) {
    next.renalLesion = true;
    registerKnownS('s_renal_lesion', 'zmiana ogniskowa nerki');
  }
  const aaaMatch = sSourceText.match(
    /tętniak\s+aorty\s+brzusznej(?:\s+o\s+średnicy\s+(\d+(?:[.,]\d+)?)\s*mm|\s*\((\d+(?:[.,]\d+)?)\s*mm\))?/i
  );
  if (aaaMatch) {
    next.aaa = true;
    const d = aaaMatch[1] || aaaMatch[2];
    if (d) next.aaaDiameterMm = d.replace('.', ',');
    registerKnownS('s_aaa', 'tętniak aorty brzusznej');
  }

  // Match catalog items that appear in prior body text (especially S-triggering items like ILD, bronchiectasis, etc.)
  const lowerBody = bodyPart.toLowerCase();
  const lowerS = sSourceText.toLowerCase();
  catalog.forEach((item) => {
    const rep = item.reportText.trim().toLowerCase();
    const sum = (item.sSummary || '').trim().toLowerCase();
    if ((rep.length >= 12 && lowerBody.includes(rep)) || (item.triggersS && sum.length >= 10 && lowerS.includes(sum))) {
      if (!next.selectedCatalogIds.includes(item.id)) {
        next.selectedCatalogIds.push(item.id);
      }
      if (item.triggersS) {
        registerKnownS(`s_cat_${item.id}`, item.sSummary || item.label.toLowerCase());
      }
    }
  });

  // Thin-walled cysts
  if (/Torbiele\s+cienkościenne/i.test(bodyPart)) {
    next.thinWalledCysts = true;
  }

  // Pre-exclude all prior S findings as "znane/stabilne — bez S" (user can re-enable in Step 8 if progressed)
  next.priorKnownSIds = [...knownSIds];
  next.excludedSIds = [...knownSIds];

  const notes: string[] = [];
  if (!detectedDateIso) {
    notes.push('Wpisz datę poprzedniego badania, aby automatycznie wyliczyć odstęp (mies.) i VDT.');
  }
  if (next.nodules.length > 0) {
    notes.push(
      'Przejdź do Kroku 2 (Płuca) i wpisz nowe wymiary lub kliknij „Stabilny (jak poprzednio)”.'
    );
  }
  if (knownSIds.length > 0) {
    notes.push(
      `Znaleziska S z poprzedniego badania (${knownSIds.length}) zostały domyślnie oznaczone jako znane/stabilne — bez Modyfikatora S (do zmiany w Kroku 8).`
    );
  }

  const summary: PriorImportSummary = {
    previousCategory,
    noduleCount: next.nodules.length,
    cystCount: next.cysts.length,
    airwayCount: next.airways.length,
    knownSCount: knownSIds.length,
    knownSLabels,
    detectedDateIso,
    baselineDateIso,
    notes,
  };

  next.priorImportSummary = summary;

  const recognizedAnything =
    previousCategory !== '' ||
    next.nodules.length > 0 ||
    next.cysts.length > 0 ||
    next.airways.length > 0 ||
    knownSIds.length > 0 ||
    next.selectedCatalogIds.length > 0;

  return { nextState: next, summary, recognizedAnything };
}
