import { LungNodule, NoduleDynamics, NoduleMargins, NoduleShape, NoduleType } from '../types/ndtk';

export interface ParsedVoiceNodule {
  recognizedAsNodule: boolean;
  nodule: LungNodule;
  summary: string;
}

function normalizePolishDecimal(raw: string): string {
  return raw.replace('.', ',').trim();
}

function extractSpokenSegmentCode(text: string): string {
  // 1. Direct canonical codes: PS6, LS1+2, LS10, PS10
  const direct = text.match(/\b(PS10|PS[1-9]|LS1\+2|LS10|LS[3-9])\b/i);
  if (direct) return direct[1].toUpperCase();

  // 2. Spoken forms: "prawy segment 6", "segment 6 prawy", "S6 prawy", "lewy segment 1+2"
  const spoken1 = text.match(
    /\b(praw[eyao]\w*|lew[eyao]\w*)\s+(?:segment(?:u|cie)?|s)\s*(1\s*\+\s*2|10|[1-9])\b/i
  );
  if (spoken1) {
    const side = /^praw/i.test(spoken1[1]) ? 'PS' : 'LS';
    const num = spoken1[2].replace(/\s+/g, '');
    if (side === 'LS' && (num === '1' || num === '2' || num === '1+2')) return 'LS1+2';
    return `${side}${num}`;
  }

  const spoken2 = text.match(
    /\b(?:segment(?:u|cie)?|s)\s*(1\s*\+\s*2|10|[1-9])\s+(praw[eyao]\w*|lew[eyao]\w*)\b/i
  );
  if (spoken2) {
    const side = /^praw/i.test(spoken2[2]) ? 'PS' : 'LS';
    const num = spoken2[1].replace(/\s+/g, '');
    if (side === 'LS' && (num === '1' || num === '2' || num === '1+2')) return 'LS1+2';
    return `${side}${num}`;
  }

  return '';
}

/**
 * 100% local, deterministic (zero-AI) parser for Polish radiologist shorthand / voice commands.
 * Example: "lity PS6 7,4 na 6,2 objętość 145 seria 3 obraz 142 spikularne"
 */
export function parsePolishVoiceNoduleCommand(
  rawInput: string,
  isFollowup: boolean
): ParsedVoiceNodule {
  const text = rawInput.trim();
  const lower = text.toLowerCase();

  // Detect nodule type
  let type: NoduleType = 'solid';
  let typeExplicit = false;
  if (/częściowo\s+lit|part[\s-]*solid|półlit/i.test(lower)) {
    type = 'part_solid';
    typeExplicit = true;
  } else if (/\bggn\b|mleczn\w*\s+szyb|matow\w*\s+szkł|nielit/i.test(lower)) {
    type = 'ggn';
    typeExplicit = true;
  } else if (/przyopłucnow|przyszczelinow|juxtapleural|wewnątrzpłucn\w*\s+węz/i.test(lower)) {
    type = 'juxtapleural';
    typeExplicit = true;
  } else if (/łagodn|ziarniniak|hamartoma|całkowicie\s+uwapnion/i.test(lower)) {
    type = 'benign';
    typeExplicit = true;
  } else if (/\blity\b|guzek\s+lity/i.test(lower)) {
    type = 'solid';
    typeExplicit = true;
  }

  const locationCode = extractSpokenSegmentCode(text);

  // Extract series/image first so its numbers don't collide with dimensions
  let seriesImage = '';
  let textNoSeries = text;
  const serImgLong = text.match(/ser(?:ia|\.?)\s*(\d+)\s*(?:\/|\s*obraz\s*|\s*ob\.?\s*|\s*img\.?\s*)(\d+)/i);
  if (serImgLong) {
    seriesImage = `${serImgLong[1]}/${serImgLong[2]}`;
    textNoSeries = text.replace(serImgLong[0], ' ');
  } else {
    const serSlash = text.match(/\b(\d{1,3}\/\d{1,4})\b/);
    if (serSlash) {
      seriesImage = serSlash[1];
      textNoSeries = text.replace(serSlash[0], ' ');
    }
  }

  // Extract volume (mm³) and strip it so it doesn't collide with diameters
  let volumeMm3 = '';
  let textNoVol = textNoSeries;
  const volMatch =
    textNoSeries.match(/(?:objętość|obj\.?|wolumetria|vol\.?)\s*(\d+(?:[.,]\d+)?)/i) ||
    textNoSeries.match(/(\d+(?:[.,]\d+)?)\s*mm[³3]/i);
  if (volMatch) {
    volumeMm3 = normalizePolishDecimal(volMatch[1]);
    textNoVol = textNoSeries.replace(volMatch[0], ' ');
  }

  // Extract solid component dimensions if part-solid
  let solidLongAxisMm = '';
  let solidShortAxisMm = '';
  let textForMainDims = textNoVol;
  const solidCompMatch = textNoVol.match(
    /(?:komponenta\s+lita|część\s+lita|lita)\s*(\d+(?:[.,]\d+)?)(?:\s*(?:x|×|na)\s*(\d+(?:[.,]\d+)?))?/i
  );
  if (solidCompMatch) {
    solidLongAxisMm = normalizePolishDecimal(solidCompMatch[1]);
    solidShortAxisMm = normalizePolishDecimal(solidCompMatch[2] || solidCompMatch[1]);
    textForMainDims = textNoVol.replace(solidCompMatch[0], ' ');
    if (!typeExplicit) {
      type = 'part_solid';
      typeExplicit = true;
    }
  }

  // Extract main 2-axis or 1-axis diameter
  let longAxisMm = '';
  let shortAxisMm = '';
  const pairMatch = textForMainDims.match(
    /(\d+(?:[.,]\d+)?)\s*(?:mm\s*)?(?:x|×|\bna\b)\s*(\d+(?:[.,]\d+)?)\s*(?:mm)?/i
  );
  if (pairMatch) {
    const a = Number(pairMatch[1].replace(',', '.'));
    const b = Number(pairMatch[2].replace(',', '.'));
    if (Number.isFinite(a) && Number.isFinite(b) && a < b) {
      longAxisMm = normalizePolishDecimal(pairMatch[2]);
      shortAxisMm = normalizePolishDecimal(pairMatch[1]);
    } else {
      longAxisMm = normalizePolishDecimal(pairMatch[1]);
      shortAxisMm = normalizePolishDecimal(pairMatch[2]);
    }
  } else {
    const singleMatch = textForMainDims.match(/(?:wymiar|średnica|śr\.?)\s*(\d+(?:[.,]\d+)?)\s*(?:mm)?/i) ||
      textForMainDims.match(/(\d+(?:[.,]\d+)?)\s*mm\b/i);
    if (singleMatch) {
      longAxisMm = normalizePolishDecimal(singleMatch[1]);
      shortAxisMm = normalizePolishDecimal(singleMatch[1]);
    }
  }

  // Extract margins & shape
  let margins: NoduleMargins = 'gladkie';
  if (/spikular|gwiaździst|igiełkowat/i.test(lower)) margins = 'spikularne';
  else if (/płatowat|policykliczn/i.test(lower)) margins = 'platowate';

  let shape: NoduleShape = 'okragly';
  if (/nieregularn/i.test(lower)) shape = 'nieregularny';
  else if (/owaln/i.test(lower)) shape = 'owalny';

  // Extract dynamics
  let dynamics: NoduleDynamics = isFollowup ? 'stable' : 'baseline';
  if (/powoln\w*\s+wzrost/i.test(lower)) dynamics = 'slow_growth';
  else if (/rosnąc|progresj|powiększ/i.test(lower)) dynamics = 'growing';
  else if (/nowy|nowa\s+zmiana/i.test(lower)) dynamics = 'new';
  else if (/zmniejsz|regresj/i.test(lower)) dynamics = 'shrinking';
  else if (/ustąpił|brak\s+guzka/i.test(lower)) dynamics = 'resolved';
  else if (/stabiln|bez\s+zmian/i.test(lower)) dynamics = 'stable';

  const recognizedAsNodule = Boolean(
    typeExplicit || (locationCode && (longAxisMm || volumeMm3)) || pairMatch
  );

  const nodule: LungNodule = {
    id: `nod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type,
    locationCode,
    seriesImage,
    longAxisMm,
    shortAxisMm,
    volumeMm3,
    shape,
    margins,
    calcification: 'brak',
    dynamics,
    solidLongAxisMm,
    solidShortAxisMm,
    solidVolumeMm3: '',
    solidCompDynamics: 'unchanged',
    solidCompPrevMm: '',
    ggnDoublingInYear: false,
    juxtaPosition: /szczelin/i.test(lower) ? 'przy_szczelinie' : 'oplucna_zebrowa',
    juxtaFissureDetail: '',
    juxtaShape: /trójkątn/i.test(lower)
      ? 'trojkatny'
      : /owaln/i.test(lower)
      ? 'owalny'
      : 'soczewkowaty',
    benignFeature: /tłuszcz|hamartoma/i.test(lower) ? 'tluszcz' : 'zwapnienie_calkowite',
    benignFatHu: '',
    benignDiagnosis: /hamartoma/i.test(lower) ? 'hamartoma' : 'ziarniniak',
    prevMeanMm: '',
    baselineMeanMm: '',
    intervalMonths: '',
    volumeChangePct: '',
    vdtDays: '',
    prevCategory: '',
    resolvedInflammatory: dynamics === 'resolved',
    customNote: '',
  };

  const typeNameMap: Record<NoduleType, string> = {
    solid: 'Lity',
    part_solid: 'Częściowo lity',
    ggn: 'GGN',
    juxtapleural: 'Przyopłucnowy',
    benign: 'Łagodny',
  };

  const summaryParts = [
    typeNameMap[type],
    locationCode || 'brak segm.',
    longAxisMm ? `${longAxisMm}×${shortAxisMm || longAxisMm} mm` : 'brak wym.',
    volumeMm3 ? `${volumeMm3} mm³` : '',
    seriesImage ? `ser. ${seriesImage}` : '',
    margins === 'spikularne' ? 'spikularne' : margins === 'platowate' ? 'płatowate' : '',
  ].filter(Boolean);

  return {
    recognizedAsNodule,
    nodule,
    summary: summaryParts.join(' · '),
  };
}
