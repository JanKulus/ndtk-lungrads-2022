import { toRoman } from '../data/defaultCatalog';
import { LungRadsEvaluation, QaWarning, ReportState } from '../types/ndtk';
import { computeMeanDiameter } from './lungRads2022';

export function validateReportPreRis(
  state: ReportState,
  evaluation: LungRadsEvaluation,
  currentReportText: string
): QaWarning[] {
  const warnings: QaWarning[] = [];

  // 1. Missing mandatory volumetric measurements (mm³) on active nodules
  const missingVolCodes: string[] = [];
  const missingSolidVolCodes: string[] = [];
  const solidExceedsTotalCodes: string[] = [];

  state.nodules.forEach((nodule, idx) => {
    const isResolved = nodule.resolvedInflammatory || nodule.dynamics === 'resolved';
    if (isResolved) return;
    const code = toRoman(idx + 1);
    if (!nodule.volumeMm3.trim()) {
      missingVolCodes.push(code);
    }
    if (nodule.type === 'part_solid') {
      if (!nodule.solidVolumeMm3.trim()) {
        missingSolidVolCodes.push(code);
      }
      const totalMean = computeMeanDiameter(nodule.longAxisMm, nodule.shortAxisMm);
      const solidMean = computeMeanDiameter(nodule.solidLongAxisMm, nodule.solidShortAxisMm);
      if (totalMean !== null && solidMean !== null && solidMean > totalMean + 0.05) {
        solidExceedsTotalCodes.push(code);
      }
    }
  });

  if (solidExceedsTotalCodes.length > 0) {
    warnings.push({
      id: 'part_solid_exceeds_total',
      severity: 'error',
      title: `Komponenta lita większa niż wymiar całkowity (${solidExceedsTotalCodes.join(', ')})`,
      detail:
        'W guzku częściowo litym średnica komponenty litej nie może przekraczać wymiaru całkowitego — sprawdź wpisane wymiary w Kroku 2.',
    });
  }

  if (missingVolCodes.length > 0 || missingSolidVolCodes.length > 0) {
    const parts: string[] = [];
    if (missingVolCodes.length > 0) {
      parts.push(`objętość guzka: ${missingVolCodes.join(', ')}`);
    }
    if (missingSolidVolCodes.length > 0) {
      parts.push(`objętość komp. litej: ${missingSolidVolCodes.join(', ')}`);
    }
    warnings.push({
      id: 'missing_volumetry',
      severity: 'warning',
      title: 'Brak obowiązkowej wolumetrii (mm³) — w opisie pozostało [uzupełnić]',
      detail: `Uzupełnij w Kroku 2: ${parts.join('; ')}.`,
    });
  }

  // 2. Remaining non-volume placeholders (e.g. [lokalizacja do uzupełnienia], [wymiar do uzupełnienia])
  const textWithoutVolPlaceholders = currentReportText.replace(
    /objętość(?:\s+komponenty\s+litej)?\s+\[uzupełnić\]\s+mm³/gi,
    ''
  );
  const placeholderMatches = textWithoutVolPlaceholders.match(/\[[^\]]*uzupełnić[^\]]*\]/gi);
  if (placeholderMatches && placeholderMatches.length > 0) {
    warnings.push({
      id: 'placeholders_left',
      severity: 'warning',
      title: `Pozostawione znaczniki do uzupełnienia (${placeholderMatches.length})`,
      detail: `W treści opisu pozostały znaczniki: ${Array.from(new Set(placeholderMatches)).join(', ')}.`,
    });
  }

  // 3. Accidental IV contrast mentions in TECHNIKA or OPIS (excluding negation phrases & WNIOSKI recommendations)
  const beforeWnioski = currentReportText.split(/\nWNIOSKI:/i)[0] || currentReportText;
  const sanitizedWithoutNoContrast = beforeWnioski.replace(
    /(?:bez\s+(?:podania\s+)?(?:dożylnego\s+)?(?:środka\s+)?kontrast(?:u|owego)|brak\s+(?:podania\s+)?(?:środka\s+)?kontrast(?:u|owego))/gi,
    ''
  );
  const contrastPattern =
    /(po\s+podaniu\s+(?:środka\s+)?(?:kontrast|cieniuj)|z\s+kontrastem|wzmocnieni[ae]\s+kontrastow|faza\s+(?:tętnicz|żyln|miąższow)|środek\s+(?:kontrastow|cieniując)|kontrast(?:u|em|ow)?)/i;
  if (contrastPattern.test(sanitizedWithoutNoContrast)) {
    warnings.push({
      id: 'contrast_mention',
      severity: 'error',
      title: 'Wykryto wzmiankę o kontraście w opisie badania NDTK!',
      detail:
        'Badanie NDTK w programie przesiewowym jest wykonywane zawsze BEZ środka kontrastowego. Usuń błędną frazę z sekcji TECHNIKA/OPIS.',
    });
  }

  // 4. Lymph node escalation mismatch: "enlarged_with_nodule" chosen without any finding >= Kat. 3
  if (state.lymphNodes === 'enlarged_with_nodule' && !evaluation.escalatedByLymphNodes) {
    warnings.push({
      id: 'lymph_nodes_no_nodule_cat3',
      severity: 'warning',
      title: 'Powiększone węzły „przy guzku ≥Kat. 3” bez aktywnej zmiany ≥Kat. 3',
      detail:
        'Brak guzka ≥Kat. 3, więc węzły nie wywołały ani Kat. 4X, ani Modyfikatora S. W Kroku 4 przełącz na „Powiększone ≥15 mm izolowane -> Mod. S”.',
    });
  }

  // 5. Template 2 missing previous exam date or inverted date order
  if (state.technique.templateMode === 'followup' && !state.technique.missingPriorExams) {
    const prevDate = state.technique.previousExamDate.trim();
    const baseDate = state.technique.baselineExamDate.trim();
    const todayIso = new Date().toISOString().slice(0, 10);

    if (!prevDate) {
      warnings.push({
        id: 'missing_prev_date',
        severity: 'warning',
        title: 'Brak daty poprzedniego badania NDTK w Szablonie 2',
        detail: 'Uzupełnij datę poprzedniego badania w kroku „1. Technika i porównanie”.',
      });
    } else if (prevDate > todayIso) {
      warnings.push({
        id: 'future_prev_date',
        severity: 'error',
        title: 'Data poprzedniego badania jest z przyszłości',
        detail: 'Sprawdź wpisaną datę poprzedniego NDTK w Kroku 1.',
      });
    }

    if (prevDate && baseDate && baseDate > prevDate) {
      warnings.push({
        id: 'inverted_exam_dates',
        severity: 'error',
        title: 'Data badania wyjściowego jest późniejsza niż poprzedniego!',
        detail: 'Popraw kolejność dat w Kroku 1 (wyjściowe musi być wcześniejsze niż poprzednie).',
      });
    }
  }

  return warnings;
}
