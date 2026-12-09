import { expandLocationCode, formatSeriesImage, toRoman } from '../data/defaultCatalog';
import {
  AirwayNodule,
  AtypicalCyst,
  CatalogItem,
  InflammatoryFinding,
  LungNodule,
  LungRadsEvaluation,
  ReportState,
} from '../types/ndtk';
import { weaveNoteIntoClauses } from './contextWeaving';
import { computeMeanDiameter, formatMm, parseDecimal } from './lungRads2022';

function formatPolishDate(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  // Convert YYYY-MM-DD from <input type="date"> to DD.MM.RRRR
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return `${isoMatch[3]}.${isoMatch[2]}.${isoMatch[1]}`;
  }
  return trimmed;
}

function formatAxisPair(longRaw: string, shortRaw: string): { dimsText: string; meanText: string } {
  const l = parseDecimal(longRaw);
  const s = parseDecimal(shortRaw);
  const mean = computeMeanDiameter(longRaw, shortRaw);

  if (l !== null && s !== null) {
    return {
      dimsText: `${formatMm(l)} × ${formatMm(s)} mm`,
      meanText: mean !== null ? `śr. ${formatMm(mean)} mm` : '',
    };
  }
  if (l !== null) {
    return {
      dimsText: `${formatMm(l)} mm`,
      meanText: `śr. ${formatMm(l)} mm`,
    };
  }
  if (s !== null) {
    return {
      dimsText: `${formatMm(s)} mm`,
      meanText: `śr. ${formatMm(s)} mm`,
    };
  }
  return { dimsText: '[wymiar do uzupełnienia] mm', meanText: '' };
}

function formatVolumePhrase(rawVol: string, label = 'objętość'): string {
  const trimmed = rawVol.trim();
  if (!trimmed) {
    return `${label} [uzupełnić] mm³`;
  }
  const num = parseDecimal(trimmed);
  if (num !== null) {
    return `${label} ${Math.round(num)} mm³`;
  }
  return `${label} ${trimmed} mm³`;
}

function describeShape(shape: LungNodule['shape']): string {
  if (shape === 'okragly') return 'okrągły';
  if (shape === 'owalny') return 'owalny';
  return 'nieregularny';
}

function describeMargins(margins: LungNodule['margins']): string {
  if (margins === 'gladkie') return 'brzegi gładkie';
  if (margins === 'platowate') return 'brzegi płatowate';
  return 'brzegi spikularne';
}

function describeJuxtaPosition(nodule: LungNodule): string {
  if (nodule.juxtaPosition === 'przy_szczelinie') {
    const det = nodule.juxtaFissureDetail.trim();
    return det ? `przy szczelinie ${det}` : 'przy szczelinie międzypłatowej';
  }
  if (nodule.juxtaPosition === 'oplucna_zebrowa') return 'przy opłucnej żebrowej';
  if (nodule.juxtaPosition === 'oplucna_srodpiersiowa') return 'przy opłucnej śródpiersiowej';
  return 'przy opłucnej przeponowej';
}

function describeBenignFeature(nodule: LungNodule): string {
  switch (nodule.benignFeature) {
    case 'zwapnienie_calkowite':
      return 'całkowicie uwapniony';
    case 'zwapnienie_centralne':
      return 'ze zwapnieniem centralnym';
    case 'zwapnienie_warstwowe':
      return 'ze zwapnieniem warstwowym (koncentrycznym)';
    case 'zwapnienie_popcorn':
      return 'ze zwapnieniem typu popcorn';
    case 'tluszcz': {
      const hu = nodule.benignFatHu.trim();
      return hu ? `z zawartością tkanki tłuszczowej (${hu} HU)` : 'z zawartością tkanki tłuszczowej';
    }
  }
}

function describeNoduleLine(
  nodule: LungNodule,
  index: number,
  isFollowup: boolean,
  assessmentCat: string
): string[] {
  const code = toRoman(index + 1);
  const loc = expandLocationCode(nodule.locationCode);
  const serImg = formatSeriesImage(nodule.seriesImage);
  const serSuffix = serImg ? ` (${serImg})` : '';
  const { dimsText, meanText } = formatAxisPair(nodule.longAxisMm, nodule.shortAxisMm);
  const dimsJoined = meanText ? `${dimsText} (${meanText})` : dimsText;
  const volText = formatVolumePhrase(nodule.volumeMm3, 'objętość');

  const lines: string[] = [];
  const noteSuffix = nodule.customNote?.trim()
    ? `; ${nodule.customNote.trim().replace(/\.$/, '')}`
    : '';

  if (nodule.resolvedInflammatory || nodule.dynamics === 'resolved') {
    lines.push(
      `\t${code}. Guzek ${loc}${serSuffix} — ustąpił całkowicie w badaniu kontrolnym (charakter zapalny)${noteSuffix}.`
    );
    return lines;
  }

  let mainDesc = '';
  if (nodule.type === 'solid') {
    const calcTxt =
      nodule.calcification === 'niecharakterystyczne'
        ? ', z niecharakterystycznymi zwapnieniami'
        : ', bez zwapnień';
    mainDesc = `\t${code}. Guzek lity ${loc}${serSuffix}, wymiar ${dimsJoined}, ${volText}, kształt ${describeShape(
      nodule.shape
    )}, ${describeMargins(nodule.margins)}${calcTxt}${noteSuffix} [Kat. ${assessmentCat}].`;
  } else if (nodule.type === 'part_solid') {
    const solidPair = formatAxisPair(nodule.solidLongAxisMm, nodule.solidShortAxisMm);
    const solidDimsJoined = solidPair.meanText
      ? `${solidPair.dimsText} (${solidPair.meanText})`
      : solidPair.dimsText;
    const solidVolText = formatVolumePhrase(nodule.solidVolumeMm3, 'objętość komponenty litej');
    mainDesc = `\t${code}. Guzek częściowo lity ${loc}${serSuffix}, wymiar całkowity ${dimsJoined}, ${volText}; komponenta lita ${solidDimsJoined}, ${solidVolText}; ${describeMargins(
      nodule.margins
    )}${noteSuffix} [Kat. ${assessmentCat}].`;
  } else if (nodule.type === 'ggn') {
    const extraGgn = nodule.ggnDoublingInYear
      ? ', podwojenie wymiaru w ciągu roku'
      : nodule.dynamics === 'slow_growth'
      ? ', powolny wzrost bez pojawienia się komponenty litej'
      : '';
    mainDesc = `\t${code}. Guzek typu mlecznej szyby (GGN) ${loc}${serSuffix}, wymiar ${dimsJoined}, ${volText}${extraGgn}${noteSuffix} [Kat. ${assessmentCat}].`;
  } else if (nodule.type === 'juxtapleural') {
    const typicalTxt =
      assessmentCat === '2'
        ? ' — obraz typowy dla wewnątrzpłucnego węzła chłonnego'
        : '';
    mainDesc = `\t${code}. Guzek przyopłucnowy ${loc} (${describeJuxtaPosition(
      nodule
    )})${serSuffix}, kształt ${nodule.juxtaShape}, ${describeMargins(
      nodule.margins
    )}, wymiar ${dimsJoined}, ${volText}${typicalTxt}${noteSuffix} [Kat. ${assessmentCat}].`;
  } else {
    // benign
    const diagTxt = nodule.benignDiagnosis === 'hamartoma' ? 'obraz typowy dla hamartoma' : 'obraz typowy dla łagodnego ziarniniaka';
    mainDesc = `\t${code}. Guzek łagodny ${loc}${serSuffix}, wymiar ${dimsJoined}, ${volText}, ${describeBenignFeature(
      nodule
    )} — ${diagTxt}${noteSuffix} [Kat. 1].`;
  }

  lines.push(mainDesc);

  // Follow-up comparison indented line in Template 2
  if (isFollowup) {
    const compParts: string[] = [];

    if (nodule.dynamics === 'new') {
      compParts.push('nowa zmiana (nieobecna w badaniu poprzednim)');
    } else if (nodule.dynamics === 'stable') {
      compParts.push('bez istotnej dynamiki (stabilny)');
    } else if (nodule.dynamics === 'growing') {
      compParts.push('istotny wzrost wymiarów');
    } else if (nodule.dynamics === 'slow_growth') {
      compParts.push('powolny wzrost w kolejnych badaniach');
    } else if (nodule.dynamics === 'shrinking') {
      compParts.push('zmniejszenie wymiarów');
    } else {
      compParts.push('porównano z badaniem poprzednim');
    }

    if (nodule.prevMeanMm.trim()) {
      compParts.push(`poprzednio śr. ${nodule.prevMeanMm.trim().replace('.', ',')} mm`);
    }
    if (nodule.baselineMeanMm.trim()) {
      compParts.push(`wyjściowo śr. ${nodule.baselineMeanMm.trim().replace('.', ',')} mm`);
    }
    if (nodule.intervalMonths.trim()) {
      compParts.push(`odstęp ${nodule.intervalMonths.trim()} mies.`);
    }
    if (nodule.volumeChangePct.trim()) {
      compParts.push(`zmiana objętości ${nodule.volumeChangePct.trim()}%`);
    }
    if (nodule.vdtDays.trim()) {
      compParts.push(`VDT ${nodule.vdtDays.trim()} dni`);
    }
    if (
      nodule.longitudinalVdtDays?.trim() &&
      nodule.longitudinalVdtDays.trim() !== nodule.vdtDays.trim()
    ) {
      compParts.push(`VDT od wyjściowego ${nodule.longitudinalVdtDays.trim()} dni`);
    }
    if (nodule.prevCategory) {
      compParts.push(`poprzednio Kat. ${nodule.prevCategory}`);
    }

    if (nodule.type === 'part_solid') {
      const currSolidMean = computeMeanDiameter(nodule.solidLongAxisMm, nodule.solidShortAxisMm);
      if (nodule.solidCompDynamics === 'unchanged') {
        compParts.push('komponenta lita bez zmian');
      } else if (nodule.solidCompDynamics === 'new') {
        compParts.push(
          currSolidMean !== null
            ? `nowa komponenta lita (śr. ${formatMm(currSolidMean)} mm)`
            : 'nowa komponenta lita'
        );
      } else if (nodule.solidCompDynamics === 'growing') {
        const prevS = nodule.solidCompPrevMm.trim().replace('.', ',');
        const currS = currSolidMean !== null ? formatMm(currSolidMean) : '[uzupełnić]';
        compParts.push(
          prevS
            ? `wzrost komponenty litej z ${prevS} mm do ${currS} mm`
            : `wzrost komponenty litej (obecnie ${currS} mm)`
        );
      }
    }

    if (compParts.length > 0) {
      lines.push(`\t   Porównanie: ${compParts.join(', ')}.`);
    }
  }

  return lines;
}

function describeAtypicalCyst(cyst: AtypicalCyst, index: number, cat: string): string {
  const code = `T${index + 1}`;
  const loc = expandLocationCode(cyst.locationCode);
  const serImg = formatSeriesImage(cyst.seriesImage);
  const serSuffix = serImg ? ` (${serImg})` : '';
  const diam = cyst.diameterMm.trim() ? `, śr. ${cyst.diameterMm.trim().replace('.', ',')} mm` : '';

  if (cyst.dynamics === 'resolved') {
    return `- ${code}: torbiel atypowa ${loc}${serSuffix} — ustąpiła w badaniu kontrolnym.`;
  }

  const morphDesc =
    cyst.morphology === 'wielokomorowa'
      ? 'torbiel atypowa wielokomorowa'
      : `torbiel atypowa grubościenna (ściana ${
          cyst.wallThicknessMm.trim() ? `${cyst.wallThicknessMm.trim().replace('.', ',')} mm` : '≥2 mm'
        }, pogrubienie ${cyst.wallType})`;

  let muralDesc = '';
  if (cyst.muralNodule !== 'brak') {
    const mType =
      cyst.muralNodule === 'lity'
        ? 'litym'
        : cyst.muralNodule === 'part_solid'
        ? 'częściowo litym'
        : 'GGN';
    const mSize = cyst.muralNoduleMm.trim() ? ` śr. ${cyst.muralNoduleMm.trim().replace('.', ',')} mm` : '';
    muralDesc = `, z guzkiem przyściennym ${mType}${mSize}`;
  }

  const dynMap: Record<AtypicalCyst['dynamics'], string> = {
    baseline: '',
    new: ', zmiana nowa',
    stable: ', stabilna w porównaniu z poprzednim badaniem',
    stable_3m: ', stabilna w kontroli po ≥3 mies. (stepped management)',
    growth: ', wzrost wymiarów',
    wall_thickening: ', pogrubienie ściany w kontroli',
    more_septa: ', przybytek przegród / wielokomorowości',
    new_opacity: ', pojawienie się nowego zagęszczenia/guzka przyściennego',
    resolved: ', ustąpiła',
  };

  const noteSuffix = cyst.customNote?.trim()
    ? `; ${cyst.customNote.trim().replace(/\.$/, '')}`
    : '';
  return `- ${code}: ${morphDesc} ${loc}${serSuffix}${diam}${muralDesc}${dynMap[cyst.dynamics]}${noteSuffix} [Kat. ${cat}].`;
}

function describeAirwayNodule(airway: AirwayNodule, index: number, cat: string): string {
  const code = `D${index + 1}`;
  const levelMap: Record<AirwayNodule['level'], string> = {
    tchawica: 'w tchawicy',
    oskrzele_glowne_prawe: 'w oskrzelu głównym prawym',
    oskrzele_glowne_lewe: 'w oskrzelu głównym lewym',
    platowe: 'w oskrzelu płatowym',
    segmentowe: 'w oskrzelu segmentowym',
    podsegmentowe: 'w oskrzelu podsegmentowym',
  };
  const loc = airway.locationDetail.trim()
    ? `${levelMap[airway.level]} (${airway.locationDetail.trim()})`
    : levelMap[airway.level];
  const serImg = formatSeriesImage(airway.seriesImage);
  const serSuffix = serImg ? ` (${serImg})` : '';
  const size = airway.sizeMm.trim() ? `, wymiar ${airway.sizeMm.trim().replace('.', ',')} mm` : '';

  if (airway.dynamics === 'resolved') {
    return `- ${code}: zmiana wewnątrzoskrzelowa ${loc}${serSuffix} — ustąpiła całkowicie w badaniu kontrolnym.`;
  }

  const airTxt = airway.containsAirSecretion
    ? ', z zawartością pęcherzyków powietrza — obraz odpowiadający zalegającej wydzielinie'
    : ', bez zawartości powietrza';
  const dynTxt =
    airway.dynamics === 'persistent_3m'
      ? ', utrzymuje się w badaniu kontrolnym'
      : airway.dynamics === 'new'
      ? ', zmiana nowa'
      : '';

  const noteSuffix = airway.customNote?.trim()
    ? `; ${airway.customNote.trim().replace(/\.$/, '')}`
    : '';
  return `- ${code}: zmiana wewnątrzoskrzelowa ${loc}${serSuffix}${size}${airTxt}${dynTxt}${noteSuffix} [Kat. ${cat}].`;
}

function describeInflammatory(item: InflammatoryFinding, index: number, cat: string): string {
  const code = `Z${index + 1}`;
  const typeMap: Record<InflammatoryFinding['type'], string> = {
    consolidation: 'obszar konsolidacji miąższu o charakterze zapalnym',
    multiple_new_nodules: 'liczne (>6) nowe guzki o charakterze najpewniej zapalnym/infekcyjnym',
    new_large_short_interval: 'nowy duży guzek lity w krótkim odstępie czasowym (podejrzenie tła zapalnego)',
    tree_in_bud_kat0: 'zmiany typu „drzewo w pąkach” o charakterze zapalnym',
    tree_in_bud_kat2: 'drobne zmiany typu „drzewo w pąkach” bez cech procesu nowotworowego',
  };
  const loc = item.locationCode.trim() ? ` ${expandLocationCode(item.locationCode)}` : '';
  const extra = item.description.trim() ? ` — ${item.description.trim()}` : '';
  return `- ${code}: ${typeMap[item.type]}${loc}${extra} [Kat. ${cat}].`;
}

function formatClauseList(clauses: string[]): string {
  if (clauses.length === 0) return '';
  return clauses
    .map((c) => {
      const t = c.trim();
      if (!t) return '';
      const cap = t.charAt(0).toUpperCase() + t.slice(1);
      return /[.!?]$/.test(cap) ? cap : `${cap}.`;
    })
    .filter(Boolean)
    .join(' ');
}

export function buildNoduleDynamicsTableText(
  state: ReportState,
  evaluation: LungRadsEvaluation
): string {
  const activeNodules = state.nodules.filter(
    (n) => !n.resolvedInflammatory && n.dynamics !== 'resolved'
  );
  if (activeNodules.length === 0) return '';

  const rows: string[] = [];
  activeNodules.forEach((nodule) => {
    const idx = state.nodules.findIndex((x) => x.id === nodule.id);
    const code = toRoman(idx + 1);
    const loc = nodule.locationCode.trim() || 'brak lok.';
    const currMean = computeMeanDiameter(nodule.longAxisMm, nodule.shortAxisMm);
    const currMeanStr = currMean !== null ? `${formatMm(currMean)} mm` : '—';
    const currVolStr = nodule.volumeMm3.trim() ? ` (${nodule.volumeMm3.trim()} mm³)` : '';
    const cat = evaluation.entityAssessments[nodule.id]?.category || '2';

    const points: string[] = [];
    if (nodule.history && nodule.history.length > 0) {
      nodule.history.forEach((pt) => {
        if (pt.resolved) return;
        const m = pt.meanMm ? `${pt.meanMm.replace('.', ',')} mm` : '—';
        const v = pt.volumeMm3 ? ` (${pt.volumeMm3} mm³)` : '';
        points.push(`${pt.label}: ${m}${v}`);
      });
    } else {
      if (nodule.baselineMeanMm.trim()) {
        const bDate = formatPolishDate(state.technique.baselineExamDate) || 'wyjściowo';
        points.push(`${bDate}: ${nodule.baselineMeanMm.trim().replace('.', ',')} mm`);
      }
      if (
        nodule.prevMeanMm.trim() &&
        nodule.prevMeanMm.trim() !== nodule.baselineMeanMm.trim()
      ) {
        const pDate = formatPolishDate(state.technique.previousExamDate) || 'poprzednio';
        const pVol = nodule.prevVolumeMm3?.trim() ? ` (${nodule.prevVolumeMm3.trim()} mm³)` : '';
        points.push(`${pDate}: ${nodule.prevMeanMm.trim().replace('.', ',')} mm${pVol}`);
      }
    }

    const currDateLabel = formatPolishDate(state.technique.examDateIso) || 'obecnie';
    points.push(`${currDateLabel}: ${currMeanStr}${currVolStr}`);

    const metrics: string[] = [];
    if (nodule.volumeChangePct.trim()) metrics.push(`ΔV ${nodule.volumeChangePct.trim()}%`);
    if (nodule.vdtDays.trim()) metrics.push(`VDT ${nodule.vdtDays.trim()} dni`);
    if (
      nodule.longitudinalVdtDays?.trim() &&
      nodule.longitudinalVdtDays.trim() !== nodule.vdtDays.trim()
    ) {
      metrics.push(`VDT całk. ${nodule.longitudinalVdtDays.trim()} dni`);
    }
    const metricSuffix = metrics.length > 0 ? ` | ${metrics.join(', ')}` : '';
    rows.push(`\t${code} (${loc}): ${points.join(' -> ')}${metricSuffix} [Kat. ${cat}]`);
  });

  if (rows.length === 0) return '';
  return `Zestawienie dynamiki guzków:\n${rows.join('\n')}`;
}

export function generatePlainTextReport(
  state: ReportState,
  evaluation: LungRadsEvaluation,
  catalog: CatalogItem[]
): string {
  const isFollowup = state.technique.templateMode === 'followup';
  const selectedSet = new Set(state.selectedCatalogIds);
  const catalogBySection = (sec: CatalogItem['section']) =>
    catalog.filter((item) => item.section === sec && selectedSet.has(item.id));

  const lines: string[] = [];

  // === NAGŁÓWEK ===
  lines.push(
    isFollowup
      ? 'NISKODAWKOWA TOMOGRAFIA KOMPUTEROWA (NDTK) KLATKI PIERSIOWEJ - BADANIE KONTROLNE'
      : 'NISKODAWKOWA TOMOGRAFIA KOMPUTEROWA (NDTK) KLATKI PIERSIOWEJ'
  );
  lines.push('Program badań przesiewowych raka płuca (NFZ)');
  lines.push('');

  // === RODZAJ BADANIA ===
  if (!isFollowup) {
    lines.push('RODZAJ BADANIA: Badanie wyjściowe (pierwszorazowe NDTK).');
  } else {
    const ft = state.technique.followupType;
    let typeStr = 'Badanie kontrolne NDTK';
    if (ft === 'annual') {
      const round = state.technique.annualRoundNumber.trim();
      typeStr = round
        ? `Coroczne badanie kontrolne NDTK (runda ${round})`
        : 'Coroczne badanie kontrolne NDTK';
    } else {
      const periodMap = {
        control_1_3m: 'po 1-3 mies.',
        control_3m: 'po 3 mies.',
        control_6m: 'po 6 mies.',
      };
      const afterCat = state.technique.followupAfterCategory
        ? `, zalecone po kategorii Lung-RADS ${state.technique.followupAfterCategory}`
        : '';
      typeStr = `Badanie kontrolne NDTK ${periodMap[ft]}${afterCat}`;
    }
    lines.push(`RODZAJ BADANIA: ${typeStr}.`);
  }

  // === PORÓWNANIE ===
  if (!isFollowup) {
    const priorDate = formatPolishDate(state.technique.baselinePriorDate);
    if (state.technique.missingPriorExams) {
      lines.push('PORÓWNANIE: Brak badań poprzednich niezbędnych do oceny porównawczej.');
    } else if (priorDate) {
      lines.push(`PORÓWNANIE: Porównano z wcześniejszym badaniem TK z dnia ${priorDate}.`);
    } else {
      lines.push('PORÓWNANIE: Brak wcześniejszych badań TK w programie (badanie wyjściowe).');
    }
  } else {
    if (state.technique.missingPriorExams) {
      lines.push('PORÓWNANIE: Brak badań poprzednich niezbędnych do oceny porównawczej (Kat. 0).');
    } else {
      const parts: string[] = [];
      const prevDate = formatPolishDate(state.technique.previousExamDate);
      const baseDate = formatPolishDate(state.technique.baselineExamDate);
      if (prevDate) {
        const prevCatTxt = state.technique.previousCategory
          ? ` (poprzednio Lung-RADS ${state.technique.previousCategory})`
          : '';
        parts.push(`badaniem poprzednim NDTK z dnia ${prevDate}${prevCatTxt}`);
      } else if (state.technique.previousCategory) {
        parts.push(`badaniem poprzednim (Lung-RADS ${state.technique.previousCategory})`);
      }
      if (baseDate && baseDate !== prevDate) {
        parts.push(`badaniem wyjściowym z dnia ${baseDate}`);
      }
      let compLine =
        parts.length > 0
          ? `PORÓWNANIE: Porównano z ${parts.join(' oraz ')}.`
          : 'PORÓWNANIE: Porównano z badaniem poprzednim NDTK.';
      if (state.technique.reconstructionNote.trim()) {
        compLine += ` Uwaga: ${state.technique.reconstructionNote.trim().replace(/\.$/, '')}.`;
      }
      lines.push(compLine);
    }
  }

  // === TECHNIKA ===
  const techParts: string[] = ['NDTK bez kontrastu.'];

  if (state.technique.quality === 'minor_artifacts') {
    const det = state.technique.qualityDetail.trim()
      ? ` (${state.technique.qualityDetail.trim()})`
      : '';
    techParts.push(`Jakość techniczna: drobne artefakty${det}, bez istotnego wpływu na wartość diagnostyczną.`);
  } else if (state.technique.quality === 'nondiagnostic') {
    const det = state.technique.qualityDetail.trim()
      ? ` (${state.technique.qualityDetail.trim()})`
      : '';
    techParts.push(`Jakość techniczna: badanie niediagnostyczne${det}.`);
  }

  if (state.technique.customNote.trim()) {
    const note = state.technique.customNote.trim().replace(/\.$/, '');
    techParts.push(`${note.charAt(0).toUpperCase()}${note.slice(1)}.`);
  }

  lines.push(`TECHNIKA: ${techParts.join(' ')}`);
  lines.push('');

  // === OPIS ===
  lines.push('OPIS:');

  // 1. Guzki płuc (or Guzki płuc - porównanie)
  lines.push(isFollowup ? '1. Guzki płuc - porównanie' : '1. Guzki płuc');

  const existingOrBaselineNodules = state.nodules.filter(
    (n) => !n.resolvedInflammatory && n.dynamics !== 'resolved' && (!isFollowup || n.dynamics !== 'new')
  );
  const newNodules = isFollowup
    ? state.nodules.filter((n) => !n.resolvedInflammatory && n.dynamics !== 'resolved' && n.dynamics === 'new')
    : [];
  const resolvedNodules = state.nodules.filter(
    (n) => n.resolvedInflammatory || n.dynamics === 'resolved'
  );

  if (state.nodules.length === 0) {
    lines.push(
      isFollowup
        ? 'Bez podejrzanych guzków w miąższu płuc. Nowe guzki: brak.'
        : 'Bez guzków płuc wymagających obserwacji lub dalszej diagnostyki.'
    );
  } else {
    if (existingOrBaselineNodules.length > 0) {
      existingOrBaselineNodules.forEach((nodule) => {
        const idx = state.nodules.findIndex((x) => x.id === nodule.id);
        const cat = evaluation.entityAssessments[nodule.id]?.category || '2';
        lines.push(...describeNoduleLine(nodule, idx, isFollowup, cat));
      });
    } else if (isFollowup && newNodules.length === 0 && resolvedNodules.length > 0) {
      lines.push('Bez przetrwałych lub nowych guzków w miąższu płuc.');
    }

    if (isFollowup) {
      if (newNodules.length > 0) {
        lines.push('Nowe guzki:');
        newNodules.forEach((nodule) => {
          const idx = state.nodules.findIndex((x) => x.id === nodule.id);
          const cat = evaluation.entityAssessments[nodule.id]?.category || '2';
          lines.push(...describeNoduleLine(nodule, idx, true, cat));
        });
      } else if (existingOrBaselineNodules.length > 0) {
        lines.push('Nowe guzki: brak.');
      }
    }
  }

  if (isFollowup && (resolvedNodules.length > 0 || state.resolvedSummary.trim())) {
    const resolvedParts: string[] = [];
    resolvedNodules.forEach((n) => {
      const idx = state.nodules.findIndex((x) => x.id === n.id);
      const loc = expandLocationCode(n.locationCode);
      resolvedParts.push(`guzek ${toRoman(idx + 1)} (${loc}) — ustąpił całkowicie (charakter zapalny)`);
    });
    if (state.resolvedSummary.trim()) {
      resolvedParts.push(state.resolvedSummary.trim().replace(/\.$/, ''));
    }
    lines.push(`Zmiany, które ustąpiły: ${resolvedParts.join('; ')}.`);
  }

  if (isFollowup && state.includeNoduleTrendTable) {
    const trendTable = buildNoduleDynamicsTableText(state, evaluation);
    if (trendTable) {
      lines.push(trendTable);
    }
  }

  // 2. Inne zmiany w płucach
  lines.push('');
  lines.push('2. Inne zmiany w płucach');
  const section2Sublines: string[] = [];

  // 2a. Zmiany w drogach oddechowych
  if (state.airways.length > 0) {
    section2Sublines.push('Zmiany w drogach oddechowych:');
    state.airways.forEach((airway, idx) => {
      const cat = evaluation.entityAssessments[airway.id]?.category || '4A';
      section2Sublines.push(describeAirwayNodule(airway, idx, cat));
    });
  }

  // 2b. Torbiele
  if (state.cysts.length > 0 || state.thinWalledCysts) {
    const cystLines: string[] = [];
    state.cysts.forEach((cyst, idx) => {
      const cat = evaluation.entityAssessments[cyst.id]?.category || '4A';
      cystLines.push(describeAtypicalCyst(cyst, idx, cat));
    });
    if (state.thinWalledCysts) {
      cystLines.push(
        '- Torbiele cienkościenne (ściana <2 mm), jednokomorowe — bez kategorii Lung-RADS.'
      );
    }
    section2Sublines.push('Torbiele:');
    section2Sublines.push(...cystLines);
  }

  // 2c. Zmiany o charakterze zapalnym
  if (state.inflammatory.length > 0) {
    section2Sublines.push('Zmiany o charakterze zapalnym:');
    state.inflammatory.forEach((inf, idx) => {
      const cat = evaluation.entityAssessments[inf.id]?.category || '0';
      section2Sublines.push(describeInflammatory(inf, idx, cat));
    });
  }

  // 2d. Inne istotne klinicznie zmiany w płucach (emphysema, pleural effusion, lungs+airways catalog & woven notes)
  const lungClauses: string[] = [];
  if (state.emphysema !== 'none') {
    const det = state.emphysemaDetail.trim() ? ` (${state.emphysemaDetail.trim()})` : '';
    const emphTextMap: Record<Exclude<ReportState['emphysema'], 'none'>, string> = {
      trace: `śladowa rozedma płuc wg skali Fleischnera${det}`,
      mild: `łagodna rozedma płuc wg skali Fleischnera${det}`,
      moderate: `umiarkowana rozedma płuc wg skali Fleischnera${det}`,
      confluent: `zlewająca się rozedma płuc wg skali Fleischnera${det}`,
      advanced: `zaawansowana destrukcyjna rozedma płuc wg skali Fleischnera${det}`,
      moderate_severe: `umiarkowana / ciężka rozedma płuc${det}`,
    };
    lungClauses.push(emphTextMap[state.emphysema]);
  }
  catalogBySection('lungs').forEach((item) => lungClauses.push(item.reportText));
  const wovenLungs = weaveNoteIntoClauses('lungs', lungClauses, state.sectionNotes.lungs);

  const airwayPleuraClauses: string[] = [];
  if (state.pleuralEffusion !== 'none') {
    const amt =
      state.pleuralEffusion === 'trace_small'
        ? 'śladowa / niewielka ilość płynu w jamie opłucnej'
        : 'umiarkowana / duża ilość płynu w jamie opłucnej';
    const sideStr =
      state.pleuralEffusionSide === 'obustronnie'
        ? 'obustronnie'
        : state.pleuralEffusionSide === 'prawa'
        ? 'po stronie prawej'
        : 'po stronie lewej';
    const thickStr = state.pleuralEffusionThicknessMm.trim()
      ? `, warstwa gr. ${state.pleuralEffusionThicknessMm.trim().replace('.', ',')} mm`
      : '';
    airwayPleuraClauses.push(`${amt} ${sideStr}${thickStr}`);
  }
  catalogBySection('airways_pleura').forEach((item) => airwayPleuraClauses.push(item.reportText));
  const wovenAirways = weaveNoteIntoClauses(
    'airways_pleura',
    airwayPleuraClauses,
    state.sectionNotes.airways_pleura
  );

  const combinedOtherLung = [...wovenLungs.clauses, ...wovenAirways.clauses];
  if (combinedOtherLung.length > 0) {
    section2Sublines.push(`Inne zmiany w płucach i opłucnej: ${formatClauseList(combinedOtherLung)}`);
  }

  if (section2Sublines.length === 0) {
    lines.push(
      'Miąższ płucny bez zagęszczeń zapalnych, zmian śródmiąższowych i rozedmy. Drzewo oskrzelowe drożne, bez zmian wewnątrzoskrzelowych. Jamy opłucnowe wolne od płynu.'
    );
  } else {
    lines.push(...section2Sublines);
    if (state.airways.length === 0) {
      lines.push('Drzewo oskrzelowe drożne, bez zmian wewnątrzoskrzelowych.');
    }
    if (state.pleuralEffusion === 'none' && !wovenAirways.clauses.some((c) => /opłucn|odma/i.test(c))) {
      lines.push('Jamy opłucnowe wolne od płynu.');
    }
  }

  // 3. Śródpiersie, w tym węzły chłonne
  lines.push('');
  lines.push('3. Śródpiersie, w tym węzły chłonne');
  const medClauses: string[] = [];
  if (state.lymphNodes === 'normal') {
    medClauses.push('węzły chłonne wnęk płucnych i śródpiersia niepowiększone');
  } else if (state.lymphNodes === 'small_calcified') {
    medClauses.push('drobne, niepowiększone, uwapnione węzły chłonne śródpiersia/wnęk o charakterze pozapalnym');
  } else if (state.lymphNodes === 'enlarged_isolated' || state.lymphNodes === 'enlarged_with_nodule') {
    const st = state.lymphNodeStation.trim() ? ` w stacji ${state.lymphNodeStation.trim()}` : '';
    const ax = state.lymphNodeShortAxisMm.trim()
      ? `, oś krótka ${state.lymphNodeShortAxisMm.trim().replace('.', ',')} mm`
      : ' (oś krótka ≥15 mm)';
    medClauses.push(`powiększone węzły chłonne śródpiersia${st}${ax}`);
  }

  if (state.mediastinalMass) {
    const det = state.mediastinalMassDetail.trim() ? ` — ${state.mediastinalMassDetail.trim()}` : '';
    medClauses.push(`zmiana ogniskowa / guz śródpiersia${det}`);
  }

  if (state.thyroid === 'under_15') {
    const det = state.thyroidDetail.trim() ? ` (${state.thyroidDetail.trim()})` : '';
    medClauses.push(`drobna zmiana ogniskowa w tarczycy <15 mm${det}`);
  } else if (state.thyroid === 'over_15') {
    const det = state.thyroidDetail.trim() ? ` (${state.thyroidDetail.trim()})` : '';
    medClauses.push(`zmiana ogniskowa w tarczycy ≥15 mm${det}`);
  }

  catalogBySection('mediastinum').forEach((item) => medClauses.push(item.reportText));
  const wovenMed = weaveNoteIntoClauses('mediastinum', medClauses, state.sectionNotes.mediastinum);

  const isMedDefault =
    state.lymphNodes === 'normal' &&
    !state.mediastinalMass &&
    state.thyroid === 'normal' &&
    catalogBySection('mediastinum').length === 0 &&
    !state.sectionNotes.mediastinum.trim();

  if (isMedDefault) {
    lines.push(
      'Śródpiersie - bez podejrzanych zmian ogniskowych; węzły chłonne wnęk płucnych i śródpiersia niepowiększone.'
    );
  } else {
    lines.push(formatClauseList(wovenMed.clauses));
  }

  // 4. Serce i naczynia wieńcowe
  lines.push('');
  lines.push('4. Serce i naczynia wieńcowe');
  const cacDetailsParts: string[] = [];
  const cacVisualMap: Record<ReportState['cacGrade'], string> = {
    none: 'CAC 0',
    mild: 'CAC 1',
    moderate: 'CAC 2',
    severe: 'CAC 3',
  };
  if (state.cacGrade !== 'none') {
    cacDetailsParts.push(`skala wizualna ${cacVisualMap[state.cacGrade]}`);
    if (state.cacAgatstonScore.trim()) {
      cacDetailsParts.push(`Agatston ${state.cacAgatstonScore.trim()} pkt`);
    }
    if (state.cacDetail.trim()) {
      cacDetailsParts.push(state.cacDetail.trim().replace(/\.$/, ''));
    }
  }
  const cacDet = cacDetailsParts.length > 0 ? ` (${cacDetailsParts.join('; ')})` : '';
  const cacTextMap = {
    none: 'Zwapnienia w tętnicach wieńcowych: brak (CAC 0).',
    mild: `Zwapnienia w tętnicach wieńcowych: łagodne${cacDet}.`,
    moderate: `Zwapnienia w tętnicach wieńcowych: umiarkowane${cacDet}.`,
    severe: `Zwapnienia w tętnicach wieńcowych: ciężkie${cacDet}.`,
  };

  const heartClauses: string[] = [];
  if (state.pericardialEffusion === 'small') {
    const thick = state.pericardialThicknessMm.trim()
      ? `, warstwa gr. ${state.pericardialThicknessMm.trim().replace('.', ',')} mm`
      : '';
    heartClauses.push(`niewielka ilość płynu w worku osierdziowym${thick}`);
  } else if (state.pericardialEffusion === 'moderate_large') {
    const thick = state.pericardialThicknessMm.trim()
      ? `, warstwa gr. ${state.pericardialThicknessMm.trim().replace('.', ',')} mm`
      : '';
    heartClauses.push(`umiarkowana / duża ilość płynu w worku osierdziowym${thick}`);
  }

  if (state.cardiomegaly) {
    heartClauses.push('powiększenie sylwetki serca (kardiomegalia)');
  }
  if (state.aortaDilation) {
    const d = state.aortaDiameterMm.trim()
      ? ` do ${state.aortaDiameterMm.trim().replace('.', ',')} mm`
      : ' (≥42 mm)';
    heartClauses.push(`poszerzenie aorty piersiowej${d}`);
  }
  if (state.pulmonaryTrunkDilation) {
    const d = state.pulmonaryTrunkMm.trim()
      ? ` do ${state.pulmonaryTrunkMm.trim().replace('.', ',')} mm`
      : ' (≥31 mm)';
    heartClauses.push(`poszerzenie pnia płucnego${d}`);
  }

  catalogBySection('heart_vessels').forEach((item) => heartClauses.push(item.reportText));

  // If user added a CAC-specific note while no other heart clauses exist, weave into CAC line; otherwise weave into heartClauses
  let cacLine = cacTextMap[state.cacGrade];
  let heartNoteToWeave = state.sectionNotes.heart_vessels;
  if (
    heartNoteToWeave.trim() &&
    /(lad|gpz|cx|rca|ptw|pień|lca|wieńcow)/i.test(heartNoteToWeave)
  ) {
    const wCac = weaveNoteIntoClauses('heart_vessels', [cacLine], heartNoteToWeave);
    if (wCac.wasWoven) {
      cacLine = formatClauseList(wCac.clauses);
      heartNoteToWeave = '';
    }
  }

  const wovenHeart = weaveNoteIntoClauses('heart_vessels', heartClauses, heartNoteToWeave);
  lines.push(cacLine);
  if (wovenHeart.clauses.length === 0) {
    lines.push(
      'Inne istotne zmiany serca i dużych naczyń: sylwetka serca niepowiększona, worek osierdziowy wolny od płynu, aorta piersiowa i pień płucny nieposzerzone.'
    );
  } else {
    lines.push(`Inne zmiany serca i dużych naczyń: ${formatClauseList(wovenHeart.clauses)}`);
  }

  // 5. Układ kostny i ściana klatki piersiowej (ALWAYS BEFORE subdiaphragmatic!)
  const boneCatalog = catalogBySection('bones').map((i) => i.reportText);
  const wovenBones = weaveNoteIntoClauses('bones', boneCatalog, state.sectionNotes.bones);
  const hasBonesDeviation = wovenBones.clauses.length > 0;

  // 6. Zmiany poniżej przepony (ALWAYS LAST section before WNIOSKI!)
  const abdClauses: string[] = [];
  if (state.liverLesion) {
    const det = state.liverLesionDetail.trim() ? ` (${state.liverLesionDetail.trim()})` : '';
    abdClauses.push(`zmiana ogniskowa w wątrobie >10 mm${det}`);
  }
  if (state.adrenals === 'adenoma') {
    const det = state.adrenalDetail.trim() ? ` (${state.adrenalDetail.trim()})` : '';
    abdClauses.push(`zmiana ogniskowa nadnercza o cechach łagodnego gruczolaka (≤10 HU)${det}`);
  } else if (state.adrenals === 'suspicious') {
    const det = state.adrenalDetail.trim() ? ` (${state.adrenalDetail.trim()})` : '';
    abdClauses.push(`zmiana ogniskowa nadnercza ≥10 mm lub >10 HU wymagająca dalszej diagnostyki${det}`);
  }
  if (state.renalLesion) {
    const det = state.renalLesionDetail.trim() ? ` (${state.renalLesionDetail.trim()})` : '';
    abdClauses.push(`podejrzana zmiana ogniskowa nerki${det}`);
  }
  if (state.aaa) {
    const d = state.aaaDiameterMm.trim()
      ? ` o średnicy ${state.aaaDiameterMm.trim().replace('.', ',')} mm`
      : ' (≥30 mm)';
    abdClauses.push(`tętniak aorty brzusznej${d}`);
  }
  catalogBySection('abdomen').forEach((item) => abdClauses.push(item.reportText));
  const wovenAbd = weaveNoteIntoClauses('abdomen', abdClauses, state.sectionNotes.abdomen);
  const hasAbdDeviation = wovenAbd.clauses.length > 0;

  let nextSectionNum = 5;
  if (hasBonesDeviation || state.alwaysIncludeBonesAndAbdomen) {
    lines.push('');
    lines.push(`${nextSectionNum}. Układ kostny i ściana klatki piersiowej`);
    nextSectionNum += 1;
    if (hasBonesDeviation) {
      lines.push(formatClauseList(wovenBones.clauses));
    } else {
      lines.push('Bez podejrzanych zmian ogniskowych w układzie kostnym i ścianie klatki piersiowej.');
    }
  }

  if (hasAbdDeviation || state.alwaysIncludeBonesAndAbdomen) {
    lines.push('');
    lines.push(`${nextSectionNum}. Zmiany poniżej przepony`);
    if (hasAbdDeviation) {
      lines.push(formatClauseList(wovenAbd.clauses));
    } else {
      lines.push('Objęte zakresem badania narządy górnego piętra jamy brzusznej bez istotnych odchyleń.');
    }
  }

  // === WNIOSKI ===
  lines.push('');
  lines.push('WNIOSKI:');

  const keyCodesSuffix =
    evaluation.keyFindingCodes.length > 0 ? ` - ${evaluation.keyFindingCodes.join(', ')}` : '';
  let prevCatSuffix = '';
  if (isFollowup && state.technique.previousCategory) {
    const pDate = formatPolishDate(state.technique.previousExamDate);
    prevCatSuffix = pDate
      ? ` (poprzednio ${state.technique.previousCategory} w badaniu z dnia ${pDate})`
      : ` (poprzednio ${state.technique.previousCategory})`;
  }

  lines.push(
    `1. Lung-RADS v2022: kategoria ${evaluation.categoryDisplay}${keyCodesSuffix}.${prevCatSuffix}`
  );
  const finalRecommendation = state.customRecommendation.trim()
    ? state.customRecommendation.trim().replace(/\.?$/, '.')
    : evaluation.recommendation;
  lines.push(`2. Zalecenie: ${finalRecommendation}`);

  if (evaluation.activeSFindings.length === 0) {
    lines.push('3. Znaleziska dodatkowe (S): brak.');
  } else {
    const sList = evaluation.activeSFindings
      .map((item) => `${item.label} — ${item.recommendation}`)
      .join('; ');
    lines.push(`3. Znaleziska dodatkowe (S): ${sList}.`);
  }

  if (state.customConclusionNote.trim()) {
    const note = state.customConclusionNote.trim().replace(/\.?$/, '.');
    lines.push(`4. Uwagi: ${note}`);
  }

  return lines.join('\n');
}
