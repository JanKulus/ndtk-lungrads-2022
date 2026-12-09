import { toRoman } from '../data/defaultCatalog';
import {
  AirwayNodule,
  AtypicalCyst,
  CatalogItem,
  EntityAssessment,
  InflammatoryFinding,
  LungNodule,
  LungRadsCategory,
  LungRadsEvaluation,
  ModifierSFinding,
  ReportState,
} from '../types/ndtk';

export const VOLUMETRIC_EQUIVALENTS_V2022 = [
  { diameterMm: 4, volumeMm3: 34, clinicalThreshold: 'Nowy guzek lity (<4 Kat. 2 / ≥4 Kat. 3) · Nowa/rosnąca komp. lita (<4 Kat. 4A / ≥4 Kat. 4B)' },
  { diameterMm: 6, volumeMm3: 113, clinicalThreshold: 'Wyjściowy lity / part-solid (<6 Kat. 2 / ≥6 Kat. 3) · Nowy lity (6–<8 Kat. 4A)' },
  { diameterMm: 8, volumeMm3: 268, clinicalThreshold: 'Wyjściowy lity / komp. lita part-solid (8–<15 Kat. 4A; ≥8 part-solid / nowy / rosnący Kat. 4B)' },
  { diameterMm: 10, volumeMm3: 524, clinicalThreshold: 'Guzek przyopłucnowy (<10 mm gładki, owalny/soczewkowaty/trójkątny -> Kat. 2)' },
  { diameterMm: 15, volumeMm3: 1767, clinicalThreshold: 'Wyjściowy guzek lity ≥15 mm -> Kat. 4B · Węzły chłonne ≥15 mm oś krótka' },
  { diameterMm: 30, volumeMm3: 14137, clinicalThreshold: 'GGN wyjściowy/nowy ≥30 mm -> Kat. 3 (<30 mm lub stabilny ≥30 mm -> Kat. 2)' },
] as const;

export function parseDecimal(raw: string): number | null {
  if (!raw || !raw.trim()) return null;
  const cleaned = raw.trim().replace(',', '.').replace(/[^0-9.-]/g, '');
  if (!cleaned) return null;
  const val = Number(cleaned);
  return Number.isFinite(val) ? val : null;
}

export function formatMm(val: number): string {
  const rounded = Math.round(val * 10) / 10;
  return rounded.toFixed(1).replace('.', ',');
}

export function computeMeanDiameter(longRaw: string, shortRaw: string): number | null {
  const l = parseDecimal(longRaw);
  const s = parseDecimal(shortRaw);
  if (l !== null && s !== null && l > 0 && s > 0) {
    return Math.round(((l + s) / 2) * 10) / 10;
  }
  if (l !== null && l > 0) {
    return Math.round(l * 10) / 10;
  }
  if (s !== null && s > 0) {
    return Math.round(s * 10) / 10;
  }
  return null;
}

export function sphereVolumeFromDiameter(diameterMm: number): number {
  return Math.round((Math.PI / 6) * Math.pow(diameterMm, 3));
}

export function calculateVdtDays(v1: number, v2: number, intervalDays: number): number | null {
  if (v1 <= 0 || v2 <= 0 || intervalDays <= 0 || v2 <= v1) return null;
  const vdt = (intervalDays * Math.LN2) / Math.log(v2 / v1);
  return Math.round(vdt);
}

const SEVERITY_RANK: Record<LungRadsCategory, number> = {
  '1': 1,
  '2': 2,
  '3': 3,
  '4A': 4,
  '4B': 5,
  '4X': 6,
  '0': 0,
};

export function compareCategories(a: LungRadsCategory, b: LungRadsCategory): number {
  return SEVERITY_RANK[a] - SEVERITY_RANK[b];
}

export function maxCategory(a: LungRadsCategory, b: LungRadsCategory): LungRadsCategory {
  return SEVERITY_RANK[a] >= SEVERITY_RANK[b] ? a : b;
}

function evaluateSolidThreshold(
  mean: number,
  dynamics: LungNodule['dynamics'],
  prevCategory: LungRadsCategory | '',
  intervalMonths: number | null
): { category: LungRadsCategory; reason: string } {
  if (dynamics === 'resolved') {
    return { category: '1', reason: 'Guzek ustąpił (charakter zapalny).' };
  }
  if (dynamics === 'slow_growth') {
    return { category: '4B', reason: 'Powolny wzrost guzka litego w kolejnych badaniach (Kat. 4B).' };
  }
  if (dynamics === 'growing') {
    if (mean < 8.0) {
      return { category: '4A', reason: `Rosnący guzek lity (>1,5 mm w ≤12 mies.), śr. ${formatMm(mean)} mm (<8 mm -> Kat. 4A).` };
    }
    return { category: '4B', reason: `Rosnący guzek lity (>1,5 mm w ≤12 mies.), śr. ${formatMm(mean)} mm (≥8 mm -> Kat. 4B).` };
  }
  if (dynamics === 'new') {
    if (mean < 4.0) return { category: '2', reason: `Nowy guzek lity <4 mm (${formatMm(mean)} mm -> Kat. 2).` };
    if (mean < 6.0) return { category: '3', reason: `Nowy guzek lity 4–<6 mm (${formatMm(mean)} mm -> Kat. 3).` };
    if (mean < 8.0) return { category: '4A', reason: `Nowy guzek lity 6–<8 mm (${formatMm(mean)} mm -> Kat. 4A).` };
    return { category: '4B', reason: `Nowy guzek lity ≥8 mm (${formatMm(mean)} mm -> Kat. 4B).` };
  }
  if (dynamics === 'stable') {
    // Stepped management ACR Lung-RADS v2022
    if (prevCategory === '3' && (intervalMonths === null || intervalMonths >= 6)) {
      return { category: '2', reason: 'Stepped management: Kat. 3 stabilna ≥6 mies. -> obniżenie do Kat. 2.' };
    }
    if (prevCategory === '4A' && (intervalMonths === null || intervalMonths >= 3)) {
      return { category: '3', reason: 'Stepped management: Kat. 4A stabilna ≥3 mies. -> obniżenie do Kat. 3.' };
    }
    if (prevCategory === '2') {
      return { category: '2', reason: 'Guzek lity stabilny (poprzednio Kat. 2 -> Kat. 2).' };
    }
    // If previous category was 3 but interval < 6 months
    if (prevCategory === '3' && intervalMonths !== null && intervalMonths < 6) {
      return { category: '3', reason: `Guzek lity stabilny, jednak odstęp <6 mies. (${intervalMonths} mies.) -> utrzymano Kat. 3.` };
    }
    // If previous category was 4A but interval < 3 months
    if (prevCategory === '4A' && intervalMonths !== null && intervalMonths < 3) {
      return { category: '4A', reason: `Guzek lity stabilny, jednak odstęp <3 mies. (${intervalMonths} mies.) -> utrzymano Kat. 4A.` };
    }
    if (prevCategory === '4B' || prevCategory === '4X') {
      return { category: prevCategory, reason: `Guzek lity stabilny przy poprzedniej Kat. ${prevCategory} — wymaga weryfikacji klinicznej.` };
    }
  }
  // Baseline or shrinking or stable without previous category
  if (mean < 6.0) return { category: '2', reason: `Guzek lity wyjściowy/stabilny <6 mm (${formatMm(mean)} mm -> Kat. 2).` };
  if (mean < 8.0) return { category: '3', reason: `Guzek lity 6–<8 mm (${formatMm(mean)} mm -> Kat. 3).` };
  if (mean < 15.0) return { category: '4A', reason: `Guzek lity 8–<15 mm (${formatMm(mean)} mm -> Kat. 4A).` };
  return { category: '4B', reason: `Guzek lity ≥15 mm (${formatMm(mean)} mm -> Kat. 4B).` };
}

export function evaluateSingleNodule(nodule: LungNodule, index: number): EntityAssessment {
  const code = toRoman(index + 1);
  if (nodule.resolvedInflammatory || nodule.dynamics === 'resolved') {
    return {
      code,
      entityId: nodule.id,
      category: '1',
      reason: 'Zmiana ustąpiła w badaniu kontrolnym (charakter zapalny).',
      missingVolume: false,
      missingSolidVolume: false,
    };
  }

  const mean = computeMeanDiameter(nodule.longAxisMm, nodule.shortAxisMm);
  const solidMean = computeMeanDiameter(nodule.solidLongAxisMm, nodule.solidShortAxisMm);
  const intervalMonths = parseDecimal(nodule.intervalMonths);
  const missingVolume = !nodule.volumeMm3.trim();
  const missingSolidVolume = nodule.type === 'part_solid' && !nodule.solidVolumeMm3.trim();

  // If imported from a prior report and new measurements have not been entered yet,
  // hold the previous category provisionally instead of falsely dropping to Kat. 2 (0 mm).
  if (nodule.importedFromPrior && mean === null && nodule.prevCategory) {
    return {
      code,
      entityId: nodule.id,
      category: nodule.prevCategory,
      reason: `Wczytano z poprzedniego badania (poprzednio śr. ${nodule.prevMeanMm || '?'} mm, Kat. ${nodule.prevCategory}) — wpisz nowe wymiary lub kliknij „Stabilny”.`,
      missingVolume,
      missingSolidVolume,
    };
  }

  // Check if auto-growing from prevMeanMm in follow-up (> 1.5 mm within <= 12m, rounded to 0.1 mm to avoid IEEE-754 drift)
  let effectiveDynamics = nodule.dynamics;
  const prevMean = parseDecimal(nodule.prevMeanMm);
  const roundedDelta =
    mean !== null && prevMean !== null ? Math.round((mean - prevMean) * 10) / 10 : null;
  if (
    effectiveDynamics !== 'growing' &&
    effectiveDynamics !== 'slow_growth' &&
    effectiveDynamics !== 'new' &&
    roundedDelta !== null &&
    roundedDelta > 1.5 &&
    (intervalMonths === null || intervalMonths <= 12)
  ) {
    effectiveDynamics = 'growing';
  }

  // 1. Benign nodule
  if (nodule.type === 'benign') {
    return {
      code,
      entityId: nodule.id,
      category: '1',
      reason: 'Guzek z cechami łagodnymi (zwapnienia łagodne / tłuszcz) -> Kat. 1.',
      missingVolume,
      missingSolidVolume: false,
    };
  }

  // 2. Juxtapleural nodule
  if (nodule.type === 'juxtapleural') {
    const d = mean ?? 0;
    const isTypicalShape =
      nodule.juxtaShape === 'owalny' ||
      nodule.juxtaShape === 'soczewkowaty' ||
      nodule.juxtaShape === 'trojkatny';
    const isSmooth = nodule.margins === 'gladkie';

    if (d < 10.0 && isTypicalShape && isSmooth && effectiveDynamics !== 'growing' && effectiveDynamics !== 'slow_growth') {
      return {
        code,
        entityId: nodule.id,
        category: '2',
        reason: `Guzek przyopłucnowy (${nodule.juxtaShape}, gładki) <10 mm (${formatMm(d)} mm) — typowy wewnątrzpłucny węzeł chłonny -> Kat. 2.`,
        missingVolume,
      };
    }
    // Otherwise falls back to solid nodule thresholds
    const fallback = evaluateSolidThreshold(d, effectiveDynamics, nodule.prevCategory, intervalMonths);
    let cat = fallback.category;
    let reason = `Guzek przyopłucnowy niespełniający kryteriów Kat. 2 (≥10 mm lub wzrost/nietypowy kształt) — ocena wg progów dla guzka litego: ${fallback.reason}`;
    let escalatedTo4X = false;
    if (nodule.margins === 'spikularne' && SEVERITY_RANK[cat] >= SEVERITY_RANK['3']) {
      cat = '4X';
      escalatedTo4X = true;
      reason += ' Brzegi spikularne -> eskalacja do Kat. 4X.';
    }
    return { code, entityId: nodule.id, category: cat, reason, escalatedTo4X, missingVolume };
  }

  // 3. GGN (Non-solid)
  if (nodule.type === 'ggn') {
    const d = mean ?? 0;
    if (nodule.ggnDoublingInYear) {
      return {
        code,
        entityId: nodule.id,
        category: '4X',
        reason: 'GGN z podwojeniem wymiaru w ciągu roku -> eskalacja do Kat. 4X.',
        escalatedTo4X: true,
        missingVolume,
      };
    }
    if (d < 30.0) {
      return {
        code,
        entityId: nodule.id,
        category: '2',
        reason: `GGN <30 mm (${formatMm(d)} mm, także przy powolnym wzroście bez komponenty litej) -> Kat. 2.`,
        missingVolume,
      };
    }
    // d >= 30 mm
    if (effectiveDynamics === 'stable' || effectiveDynamics === 'slow_growth' || effectiveDynamics === 'shrinking') {
      return {
        code,
        entityId: nodule.id,
        category: '2',
        reason: `GGN ≥30 mm (${formatMm(d)} mm) stabilny lub o powolnym wzroście bez komponenty litej -> Kat. 2.`,
        missingVolume,
      };
    }
    return {
      code,
      entityId: nodule.id,
      category: '3',
      reason: `GGN wyjściowy lub nowy ≥30 mm (${formatMm(d)} mm) -> Kat. 3.`,
      missingVolume,
    };
  }

  // 4. Part-solid
  if (nodule.type === 'part_solid') {
    const total = mean ?? 0;
    const solid = solidMean ?? 0;
    let cat: LungRadsCategory = '2';
    let reason = '';

    if (nodule.solidCompDynamics === 'new' || nodule.solidCompDynamics === 'growing') {
      if (solid < 4.0) {
        cat = '4A';
        reason = `Guzek częściowo lity z nową/rosnącą komponentą litą <4 mm (${formatMm(solid)} mm) -> Kat. 4A.`;
      } else {
        cat = '4B';
        reason = `Guzek częściowo lity z nową/rosnącą komponentą litą ≥4 mm (${formatMm(solid)} mm) -> Kat. 4B.`;
      }
    } else if (effectiveDynamics === 'slow_growth') {
      cat = '4B';
      reason = 'Powolny wzrost guzka częściowo litego w kolejnych badaniach (Kat. 4B).';
    } else if (effectiveDynamics === 'new') {
      if (total < 6.0 && solid < 4.0) {
        cat = '3';
        reason = `Nowy guzek częściowo lity o wymiarze całkowitym <6 mm (${formatMm(total)} mm) -> Kat. 3.`;
      } else if (solid >= 4.0) {
        cat = '4B';
        reason = `Nowy guzek częściowo lity z komponentą litą ≥4 mm (${formatMm(solid)} mm) -> Kat. 4B.`;
      } else {
        cat = '4A';
        reason = `Nowy guzek częściowo lity z nową komponentą litą <4 mm (${formatMm(solid)} mm) -> Kat. 4A.`;
      }
    } else if (effectiveDynamics === 'stable') {
      if (nodule.prevCategory === '3' && (intervalMonths === null || intervalMonths >= 6)) {
        cat = '2';
        reason = 'Stepped management: guzek częściowo lity Kat. 3 stabilny ≥6 mies. -> Kat. 2.';
      } else if (nodule.prevCategory === '3' && intervalMonths !== null && intervalMonths < 6) {
        cat = '3';
        reason = `Guzek częściowo lity stabilny, jednak odstęp <6 mies. (${intervalMonths} mies.) -> utrzymano Kat. 3.`;
      } else if (nodule.prevCategory === '4A' && (intervalMonths === null || intervalMonths >= 3)) {
        cat = '3';
        reason = 'Stepped management: guzek częściowo lity Kat. 4A stabilny ≥3 mies. -> Kat. 3.';
      } else if (nodule.prevCategory === '4A' && intervalMonths !== null && intervalMonths < 3) {
        cat = '4A';
        reason = `Guzek częściowo lity stabilny, jednak odstęp <3 mies. (${intervalMonths} mies.) -> utrzymano Kat. 4A.`;
      } else if (nodule.prevCategory === '2') {
        cat = '2';
        reason = 'Guzek częściowo lity stabilny (poprzednio Kat. 2 -> Kat. 2).';
      } else if (nodule.prevCategory === '4B' || nodule.prevCategory === '4X') {
        cat = nodule.prevCategory;
        reason = `Guzek częściowo lity stabilny przy poprzedniej Kat. ${nodule.prevCategory} — wymaga weryfikacji klinicznej.`;
      } else {
        // Fallback by size when no previous category is specified
        if (total < 6.0) {
          cat = '2';
          reason = `Guzek częściowo lity o wymiarze całkowitym <6 mm (${formatMm(total)} mm) -> Kat. 2.`;
        } else if (solid < 6.0) {
          cat = '3';
          reason = `Guzek częściowo lity ≥6 mm z komponentą litą <6 mm (${formatMm(solid)} mm) -> Kat. 3.`;
        } else if (solid < 8.0) {
          cat = '4A';
          reason = `Guzek częściowo lity z komponentą litą 6–<8 mm (${formatMm(solid)} mm) -> Kat. 4A.`;
        } else {
          cat = '4B';
          reason = `Guzek częściowo lity z komponentą litą ≥8 mm (${formatMm(solid)} mm) -> Kat. 4B.`;
        }
      }
    } else {
      // Baseline, shrinking, or growing total diameter without solid component growth
      const prefix =
        effectiveDynamics === 'growing'
          ? 'Guzek częściowo lity (wzrost wymiaru całkowitego, komponenta lita bez zmian)'
          : effectiveDynamics === 'shrinking'
          ? 'Guzek częściowo lity (zmniejszenie wymiaru)'
          : 'Wyjściowy guzek częściowo lity';
      if (total < 6.0) {
        cat = '2';
        reason = `${prefix}, całość <6 mm (${formatMm(total)} mm) -> Kat. 2.`;
      } else if (solid < 6.0) {
        cat = '3';
        reason = `${prefix}, całość ≥6 mm z komponentą litą <6 mm (${formatMm(solid)} mm) -> Kat. 3.`;
      } else if (solid < 8.0) {
        cat = '4A';
        reason = `${prefix} z komponentą litą 6–<8 mm (${formatMm(solid)} mm) -> Kat. 4A.`;
      } else {
        cat = '4B';
        reason = `${prefix} z komponentą litą ≥8 mm (${formatMm(solid)} mm) -> Kat. 4B.`;
      }
    }

    let escalatedTo4X = false;
    if (nodule.margins === 'spikularne') {
      if (SEVERITY_RANK[cat] >= SEVERITY_RANK['3']) {
        cat = '4X';
        escalatedTo4X = true;
        reason += ' Brzegi spikularne przy Kat. ≥3 -> eskalacja do Kat. 4X.';
      } else {
        reason += ' Uwaga: brzegi spikularne (wg ACR v2022 Kat. 4X dotyczy zmian ≥Kat. 3 — rozważ ocenę indywidualną).';
      }
    }

    return {
      code,
      entityId: nodule.id,
      category: cat,
      reason,
      escalatedTo4X,
      missingVolume,
      missingSolidVolume,
    };
  }

  // 5. Solid nodule
  const d = mean ?? 0;
  const solidRes = evaluateSolidThreshold(d, effectiveDynamics, nodule.prevCategory, intervalMonths);
  let cat = solidRes.category;
  let reason = solidRes.reason;
  let escalatedTo4X = false;

  if (nodule.margins === 'spikularne') {
    if (SEVERITY_RANK[cat] >= SEVERITY_RANK['3']) {
      cat = '4X';
      escalatedTo4X = true;
      reason += ' Brzegi spikularne przy Kat. ≥3 -> eskalacja do Kat. 4X.';
    } else {
      reason += ' Uwaga: brzegi spikularne (wg ACR v2022 Kat. 4X dotyczy zmian ≥Kat. 3 — rozważ ocenę indywidualną).';
    }
  }

  return {
    code,
    entityId: nodule.id,
    category: cat,
    reason,
    escalatedTo4X,
    missingVolume,
    missingSolidVolume: false,
  };
}

export function evaluateAtypicalCyst(cyst: AtypicalCyst, index: number): EntityAssessment {
  const code = `T${index + 1}`;
  const muralMm = parseDecimal(cyst.muralNoduleMm) ?? 0;
  const intervalMonths = parseDecimal(cyst.intervalMonths);

  if (cyst.dynamics === 'resolved') {
    return {
      code,
      entityId: cyst.id,
      category: '1',
      reason: 'Torbiel atypowa ustąpiła w badaniu kontrolnym.',
    };
  }

  if (
    cyst.dynamics === 'growth' ||
    cyst.dynamics === 'wall_thickening' ||
    cyst.dynamics === 'more_septa' ||
    cyst.dynamics === 'new_opacity'
  ) {
    return {
      code,
      entityId: cyst.id,
      category: '4B',
      reason: 'Torbiel atypowa z progresją (wzrost / pogrubienie ściany / przybytek przegród / nowe zagęszczenie) -> Kat. 4B.',
    };
  }

  // High-risk mural nodule >= 8 mm or prior 4B/4X must NOT auto-step-down
  if ((cyst.muralNodule === 'lity' || cyst.muralNodule === 'part_solid') && muralMm >= 8.0) {
    return {
      code,
      entityId: cyst.id,
      category: '4B',
      reason: `Torbiel atypowa z przyściennym guzkiem litym/part-solid ≥8 mm (${formatMm(muralMm)} mm) -> Kat. 4B.`,
    };
  }

  if (
    (cyst.dynamics === 'stable' || cyst.dynamics === 'stable_3m') &&
    (cyst.prevCategory === '4B' || cyst.prevCategory === '4X')
  ) {
    return {
      code,
      entityId: cyst.id,
      category: cyst.prevCategory,
      reason: `Torbiel atypowa stabilna przy poprzedniej Kat. ${cyst.prevCategory} — wymaga weryfikacji klinicznej.`,
    };
  }

  if (cyst.dynamics === 'stable' && cyst.prevCategory === '2') {
    return {
      code,
      entityId: cyst.id,
      category: '2',
      reason: 'Stepped management: torbiel atypowa stabilna (poprzednio Kat. 2 -> utrzymano Kat. 2).',
    };
  }

  if (cyst.dynamics === 'stable' && cyst.prevCategory === '3') {
    if (intervalMonths === null || intervalMonths >= 6) {
      return {
        code,
        entityId: cyst.id,
        category: '2',
        reason: 'Stepped management: torbiel atypowa Kat. 3 stabilna po ≥6 mies. -> spadek do Kat. 2.',
      };
    }
    return {
      code,
      entityId: cyst.id,
      category: '3',
      reason: `Torbiel atypowa stabilna, jednak odstęp <6 mies. (${intervalMonths} mies.) -> utrzymano Kat. 3.`,
    };
  }

  if (
    cyst.dynamics === 'stable_3m' ||
    (cyst.dynamics === 'stable' && cyst.prevCategory === '4A')
  ) {
    if (intervalMonths === null || intervalMonths >= 3) {
      return {
        code,
        entityId: cyst.id,
        category: '3',
        reason: 'Stepped management: torbiel atypowa Kat. 4A stabilna po ≥3 mies. -> spadek do Kat. 3.',
      };
    }
    return {
      code,
      entityId: cyst.id,
      category: '4A',
      reason: `Torbiel atypowa stabilna, jednak odstęp <3 mies. (${intervalMonths} mies.) -> utrzymano Kat. 4A.`,
    };
  }

  // Baseline or new atypical cyst (thick-walled >=2mm or multilocular)
  return {
    code,
    entityId: cyst.id,
    category: '4A',
    reason:
      cyst.morphology === 'wielokomorowa'
        ? 'Torbiel atypowa wielokomorowa -> Kat. 4A.'
        : `Torbiel atypowa grubościenna (≥2 mm, pogrubienie ${cyst.wallType}) -> Kat. 4A.`,
  };
}

export function evaluateAirwayNodule(airway: AirwayNodule, index: number): EntityAssessment {
  const code = `D${index + 1}`;
  if (airway.dynamics === 'resolved') {
    return {
      code,
      entityId: airway.id,
      category: '1',
      reason: 'Zmiana w drogach oddechowych ustąpiła w kontroli.',
    };
  }
  if (airway.level === 'podsegmentowe') {
    return {
      code,
      entityId: airway.id,
      category: '2',
      reason: 'Zmiana w oskrzelu podsegmentowym -> Kat. 2.',
    };
  }
  if (airway.containsAirSecretion) {
    return {
      code,
      entityId: airway.id,
      category: '2',
      reason: 'Zmiana wewnątrzoskrzelowa z zawartością powietrza — obraz wydzieliny -> obniżenie do Kat. 2.',
    };
  }
  if (airway.dynamics === 'persistent_3m') {
    return {
      code,
      entityId: airway.id,
      category: '4B',
      reason: 'Przetrwała zmiana wewnątrzoskrzelowa w kontroli po 3 mies. (wyjątek od stepped management) -> eskalacja do Kat. 4B.',
    };
  }
  return {
    code,
    entityId: airway.id,
    category: '4A',
    reason: 'Zmiana w drogach oddechowych (poziom segmentowy lub wyższy) bez zawartości powietrza -> Kat. 4A.',
  };
}

export function evaluateInflammatory(item: InflammatoryFinding, index: number): EntityAssessment {
  const code = `Z${index + 1}`;
  if (item.type === 'tree_in_bud_kat2') {
    return {
      code,
      entityId: item.id,
      category: '2',
      reason: 'Zmiany typu „drzewo w pąkach” bez cech nowotworu -> Kat. 2.',
    };
  }
  return {
    code,
    entityId: item.id,
    category: '0',
    reason: 'Zmiany o charakterze zapalnym/infekcyjnym wymagające kontroli za 1–3 mies. -> Kat. 0.',
  };
}

export function getSimpRecommendation(
  category: LungRadsCategory,
  state: ReportState,
  hasInflammatoryKat0: boolean
): string {
  if (category === '0') {
    if (state.technique.quality === 'nondiagnostic') {
      return 'powtórzenie badania NDTK z powodu niediagnostycznej jakości technicznej (termin liczony od daty niniejszego badania).';
    }
    if (state.technique.missingPriorExams) {
      return 'uzupełnienie wcześniejszych badań TK do porównania i ponowna ocena (w przypadku braku możliwości porównania — kontrolne NDTK za 1-3 mies.).';
    }
    if (hasInflammatoryKat0) {
      return 'kontrolne NDTK za 1-3 mies. po wyleczeniu zmian zapalnych (termin liczony od daty niniejszego badania).';
    }
    return 'kontrolne NDTK za 1-3 mies. (termin liczony od daty niniejszego badania).';
  }
  if (category === '1' || category === '2') {
    return 'NDTK za 12 mies. (termin liczony od daty niniejszego badania).';
  }
  if (category === '3') {
    return 'kontrolne NDTK za 6 mies. (termin liczony od daty niniejszego badania).';
  }
  if (category === '4A') {
    return 'kontrolne NDTK za 3 mies. (termin liczony od daty niniejszego badania).';
  }
  // 4B or 4X
  return 'dalsza diagnostyka (TK klatki piersiowej z kontrastem, PET-TK i/lub diagnostyka inwazyjna / konsultacja pulmonologiczna lub torakochirurgiczna).';
}

export function evaluateReport(state: ReportState, catalog: CatalogItem[]): LungRadsEvaluation {
  const entityAssessments: Record<string, EntityAssessment> = {};
  let highestNonZero: LungRadsCategory = '1';
  let hasInflammatoryKat0 = false;
  let hasCatalogKat0 = false;

  // 1. Evaluate Nodules (G)
  state.nodules.forEach((nodule, idx) => {
    const assessment = evaluateSingleNodule(nodule, idx);
    entityAssessments[nodule.id] = assessment;
    if (assessment.category !== '0') {
      highestNonZero = maxCategory(highestNonZero, assessment.category);
    }
  });

  // 2. Evaluate Atypical Cysts (T)
  state.cysts.forEach((cyst, idx) => {
    const assessment = evaluateAtypicalCyst(cyst, idx);
    entityAssessments[cyst.id] = assessment;
    if (assessment.category !== '0') {
      highestNonZero = maxCategory(highestNonZero, assessment.category);
    }
  });

  // 3. Evaluate Airway Nodules (D)
  state.airways.forEach((airway, idx) => {
    const assessment = evaluateAirwayNodule(airway, idx);
    entityAssessments[airway.id] = assessment;
    if (assessment.category !== '0') {
      highestNonZero = maxCategory(highestNonZero, assessment.category);
    }
  });

  // 4. Evaluate Inflammatory (Z)
  state.inflammatory.forEach((inf, idx) => {
    const assessment = evaluateInflammatory(inf, idx);
    entityAssessments[inf.id] = assessment;
    if (assessment.category === '0') {
      hasInflammatoryKat0 = true;
    } else {
      highestNonZero = maxCategory(highestNonZero, assessment.category);
    }
  });

  // 5. Check lymph node escalation (>= 15 mm with nodule >= Kat. 3 -> 4X, NOT S)
  let escalatedByLymphNodes = false;
  if (
    state.lymphNodes === 'enlarged_with_nodule' &&
    SEVERITY_RANK[highestNonZero] >= SEVERITY_RANK['3']
  ) {
    highestNonZero = '4X';
    escalatedByLymphNodes = true;
  }

  // 6. Check selected catalog items for Kat. 0 and Modifier S
  const selectedSet = new Set(state.selectedCatalogIds);
  const selectedCatalogItems = catalog.filter((c) => selectedSet.has(c.id));
  if (selectedCatalogItems.some((c) => c.triggersCat0)) {
    hasCatalogKat0 = true;
  }

  // 7. Determine overall autoCategory
  let autoCategory: LungRadsCategory = highestNonZero;
  const isIncompleteTech =
    state.technique.quality === 'nondiagnostic' || state.technique.missingPriorExams;

  if (isIncompleteTech) {
    autoCategory = '0';
  } else if (hasInflammatoryKat0 || hasCatalogKat0) {
    // Active inflammatory process triggers Kat. 0 unless there is already a definitive 4B/4X malignancy
    if (SEVERITY_RANK[highestNonZero] < SEVERITY_RANK['4B']) {
      autoCategory = '0';
    }
  }

  const isManualOverride = state.manualCategoryOverride !== '';
  const finalCategory: LungRadsCategory = isManualOverride
    ? (state.manualCategoryOverride as LungRadsCategory)
    : autoCategory;

  // 8. Collect all Modifier S findings
  const sFindings: ModifierSFinding[] = [];
  const excludedSet = new Set(state.excludedSIds);
  const pushS = (id: string, sourceSection: string, label: string, recommendation: string) => {
    sFindings.push({
      id,
      sourceSection,
      label,
      recommendation,
      excludedAsKnownStable: excludedSet.has(id),
    });
  };

  if (
    state.emphysema === 'moderate' ||
    state.emphysema === 'confluent' ||
    state.emphysema === 'advanced' ||
    state.emphysema === 'moderate_severe'
  ) {
    const emphLabelMap: Record<string, string> = {
      moderate: 'umiarkowana rozedma płuc (Fleischner)',
      confluent: 'zlewająca się rozedma płuc (Fleischner)',
      advanced: 'zaawansowana destrukcyjna rozedma płuc (Fleischner)',
      moderate_severe: 'umiarkowana / ciężka rozedma płuc',
    };
    pushS(
      's_emphysema',
      'Płuca',
      emphLabelMap[state.emphysema] || 'umiarkowana / ciężka rozedma płuc',
      'wskazana ocena pulmonologiczna i spirometria'
    );
  }

  if (state.pleuralEffusion === 'moderate_large') {
    const sideTxt =
      state.pleuralEffusionSide === 'obustronnie'
        ? 'obustronny'
        : state.pleuralEffusionSide === 'prawa'
        ? 'prawostronny'
        : 'lewostronny';
    const thickTxt = state.pleuralEffusionThicknessMm.trim()
      ? ` (warstwa gr. ${state.pleuralEffusionThicknessMm.trim()} mm)`
      : '';
    pushS(
      's_pleural_effusion',
      'Opłucna',
      `umiarkowany / duży płyn w jamie opłucnej (${sideTxt})${thickTxt}`,
      'wskazana diagnostyka internistyczna / pulmonologiczna'
    );
  }

  if (state.lymphNodes === 'enlarged_isolated') {
    const st = state.lymphNodeStation.trim() ? ` stacja ${state.lymphNodeStation.trim()}` : '';
    const ax = state.lymphNodeShortAxisMm.trim()
      ? ` (oś krótka ${state.lymphNodeShortAxisMm.trim()} mm)`
      : ' (≥15 mm)';
    pushS(
      's_lymph_nodes_isolated',
      'Śródpiersie',
      `izolowane powiększenie węzłów chłonnych śródpiersia${st}${ax}`,
      'wskazana dalsza diagnostyka (TK z kontrastem / ocena hematologiczna lub pulmonologiczna)'
    );
  }

  if (state.mediastinalMass) {
    const det = state.mediastinalMassDetail.trim() ? ` (${state.mediastinalMassDetail.trim()})` : '';
    pushS(
      's_mediastinal_mass',
      'Śródpiersie',
      `zmiana ogniskowa / guz śródpiersia${det}`,
      'wskazana TK klatki piersiowej z kontrastem i/lub MR śródpiersia'
    );
  }

  if (state.thyroid === 'over_15') {
    const det = state.thyroidDetail.trim() ? ` (${state.thyroidDetail.trim()})` : '';
    pushS(
      's_thyroid_over15',
      'Tarczyca',
      `zmiana ogniskowa tarczycy ≥15 mm${det}`,
      'wskazana USG tarczycy i ocena endokrynologiczna'
    );
  }

  if (state.cacGrade === 'moderate' || state.cacGrade === 'severe') {
    const agSuffix = state.cacAgatstonScore.trim()
      ? `, Agatston ${state.cacAgatstonScore.trim()} pkt`
      : '';
    const gradeLabel =
      state.cacGrade === 'severe'
        ? `ciężkie zwapnienia w tętnicach wieńcowych (CAC 3${agSuffix})`
        : `umiarkowane zwapnienia w tętnicach wieńcowych (CAC 2${agSuffix})`;
    pushS(
      's_cac',
      'Serce i naczynia',
      gradeLabel,
      'wskazana ocena ryzyka sercowo-naczyniowego / konsultacja kardiologiczna lub POZ'
    );
  }

  if (state.pericardialEffusion === 'moderate_large') {
    const thickTxt = state.pericardialThicknessMm.trim()
      ? ` (warstwa gr. ${state.pericardialThicknessMm.trim()} mm)`
      : '';
    pushS(
      's_pericardial_effusion',
      'Serce i osierdzie',
      `umiarkowana / duża ilość płynu w worku osierdziowym${thickTxt}`,
      'wskazane badanie echokardiograficzne (ECHO serca) i konsultacja kardiologiczna'
    );
  }

  if (state.aortaDilation) {
    const d = state.aortaDiameterMm.trim() ? ` (${state.aortaDiameterMm.trim()} mm)` : ' (≥42 mm)';
    pushS(
      's_aorta_dilation',
      'Duże naczynia',
      `poszerzenie aorty piersiowej${d}`,
      'wskazana angio-TK aorty / kontrola kardiologiczna'
    );
  }

  if (state.pulmonaryTrunkDilation) {
    const d = state.pulmonaryTrunkMm.trim() ? ` (${state.pulmonaryTrunkMm.trim()} mm)` : ' (≥31 mm)';
    pushS(
      's_pulmonary_trunk',
      'Duże naczynia',
      `poszerzenie pnia płucnego${d}`,
      'do rozważenia ECHO serca w kierunku nadciśnienia płucnego'
    );
  }

  if (state.liverLesion) {
    const det = state.liverLesionDetail.trim() ? ` (${state.liverLesionDetail.trim()})` : '';
    pushS(
      's_liver_lesion',
      'Jama brzuszna',
      `zmiana ogniskowa wątroby >10 mm${det}`,
      'wskazana USG / wielofazowa TK lub MR jamy brzusznej'
    );
  }

  if (state.adrenals === 'suspicious') {
    const det = state.adrenalDetail.trim() ? ` (${state.adrenalDetail.trim()})` : '';
    pushS(
      's_adrenal_suspicious',
      'Jama brzuszna',
      `zmiana ogniskowa nadnercza ≥10 mm lub >10 HU${det}`,
      'wskazana TK nadnerczy z oceną wypłukiwania kontrastu / konsultacja endokrynologiczna'
    );
  }

  if (state.renalLesion) {
    const det = state.renalLesionDetail.trim() ? ` (${state.renalLesionDetail.trim()})` : '';
    pushS(
      's_renal_lesion',
      'Jama brzuszna',
      `podejrzana zmiana ogniskowa nerki${det}`,
      'wskazana wielofazowa TK lub MR nerek i konsultacja urologiczna'
    );
  }

  if (state.aaa) {
    const d = state.aaaDiameterMm.trim() ? ` (${state.aaaDiameterMm.trim()} mm)` : ' (≥30 mm)';
    pushS(
      's_aaa',
      'Jama brzuszna',
      `tętniak aorty brzusznej${d}`,
      'wskazana angio-TK aorty brzusznej i konsultacja chirurgii naczyniowej'
    );
  }

  // Catalog items with triggersS
  selectedCatalogItems.forEach((item) => {
    if (item.triggersS) {
      pushS(
        `s_cat_${item.id}`,
        'Zmiana dodatkowa',
        item.sSummary || item.label.toLowerCase(),
        item.sRecommendation || 'wskazana korelacja kliniczna i poszerzenie diagnostyki'
      );
    }
  });

  const activeSFindings = sFindings.filter((f) => !f.excludedAsKnownStable);
  const hasModifierS = activeSFindings.length > 0;
  const categoryDisplay = `${finalCategory}${hasModifierS ? 'S' : ''}`;

  // 9. Determine key finding codes matching the final category (or all active findings if > 1)
  const keyFindingCodes: string[] = [];
  const allAssessments = Object.values(entityAssessments);
  if (finalCategory === '0') {
    allAssessments
      .filter((a) => a.category === '0')
      .forEach((a) => keyFindingCodes.push(a.code));
  } else if (finalCategory !== '1') {
    // Include codes driving the category (equal to finalCategory, or if 4X from lymph nodes include >=3)
    const exactMatches = allAssessments.filter((a) => a.category === finalCategory);
    if (exactMatches.length > 0) {
      exactMatches.forEach((a) => keyFindingCodes.push(a.code));
    } else if (escalatedByLymphNodes) {
      allAssessments
        .filter((a) => SEVERITY_RANK[a.category] >= SEVERITY_RANK['3'])
        .forEach((a) => keyFindingCodes.push(a.code));
    } else {
      // Manual override — list active non-Kat-1 findings
      allAssessments
        .filter((a) => a.category !== '1')
        .forEach((a) => keyFindingCodes.push(a.code));
    }
  }

  const recommendation = getSimpRecommendation(finalCategory, state, hasInflammatoryKat0 || hasCatalogKat0);

  return {
    autoCategory,
    finalCategory,
    isManualOverride,
    hasModifierS,
    categoryDisplay,
    keyFindingCodes,
    recommendation,
    entityAssessments,
    sFindings,
    activeSFindings,
    escalatedByLymphNodes,
  };
}

export function createInitialReportState(): ReportState {
  const todayIso = new Date().toISOString().slice(0, 10);
  return {
    technique: {
      templateMode: 'baseline',
      examDateIso: todayIso,
      baselinePriorDate: '',
      followupType: 'annual',
      annualRoundNumber: '2',
      followupAfterCategory: '',
      previousExamDate: '',
      baselineExamDate: '',
      previousCategory: '',
      reconstructionNote: '',
      sliceThicknessMm: '',
      reconstructionMm: '',
      ctdiVolMgy: '',
      dlpMgyCm: '',
      ssdeMgy: '',
      quality: 'good',
      qualityDetail: '',
      missingPriorExams: false,
      customNote: '',
    },
    nodules: [],
    cysts: [],
    resolvedSummary: '',
    thinWalledCysts: false,
    emphysema: 'none',
    emphysemaDetail: '',
    inflammatory: [],
    airways: [],
    pleuralEffusion: 'none',
    pleuralEffusionSide: 'prawa',
    pleuralEffusionThicknessMm: '',
    lymphNodes: 'normal',
    lymphNodeStation: '',
    lymphNodeShortAxisMm: '',
    mediastinalMass: false,
    mediastinalMassDetail: '',
    thyroid: 'normal',
    thyroidDetail: '',
    cacGrade: 'none',
    cacAgatstonScore: '',
    cacDetail: '',
    pericardialEffusion: 'none',
    pericardialThicknessMm: '',
    cardiomegaly: false,
    aortaDilation: false,
    aortaDiameterMm: '',
    pulmonaryTrunkDilation: false,
    pulmonaryTrunkMm: '',
    liverLesion: false,
    liverLesionDetail: '',
    adrenals: 'normal',
    adrenalDetail: '',
    renalLesion: false,
    renalLesionDetail: '',
    aaa: false,
    aaaDiameterMm: '',
    manualCategoryOverride: '',
    excludedSIds: [],
    alwaysIncludeBonesAndAbdomen: true,
    includeNoduleTrendTable: false,
    customRecommendation: '',
    customConclusionNote: '',
    selectedCatalogIds: [],
    sectionNotes: {
      lungs: '',
      airways_pleura: '',
      mediastinum: '',
      heart_vessels: '',
      bones: '',
      abdomen: '',
    },
    priorKnownSIds: [],
    priorImportSummary: null,
  };
}
