import { LungRadsEvaluation, QaWarning, ReportState } from '../types/ndtk';
import { parseDecimal } from './lungRads2022';

export function validateReportPreRis(
  state: ReportState,
  evaluation: LungRadsEvaluation,
  currentReportText: string
): QaWarning[] {
  const warnings: QaWarning[] = [];

  // 1. Missing mandatory volumetric volume (mm³) on active nodules G[n]
  const missingVolCodes: string[] = [];
  const missingSolidVolCodes: string[] = [];

  state.nodules.forEach((nodule, idx) => {
    const assessment = evaluation.entityAssessments[nodule.id];
    if (assessment?.missingVolume) {
      missingVolCodes.push(`G${idx + 1}`);
    }
    if (assessment?.missingSolidVolume) {
      missingSolidVolCodes.push(`G${idx + 1}`);
    }
  });

  if (missingVolCodes.length > 0) {
    warnings.push({
      id: 'missing_volume',
      severity: 'error',
      title: `Brak obowiązkowej objętości wolumetrycznej (mm³): ${missingVolCodes.join(', ')}`,
      detail:
        'Wymóg zakładowy: uzupełnij objętość w pełnych mm³ ze stacji roboczej CAD/PACS (nigdy nie estymuj ze wzoru).',
    });
  }

  if (missingSolidVolCodes.length > 0) {
    warnings.push({
      id: 'missing_solid_volume',
      severity: 'error',
      title: `Brak objętości komponenty litej (mm³): ${missingSolidVolCodes.join(', ')}`,
      detail: 'Dla guzka częściowo litego wymagane jest osobne podanie objętości komponenty litej.',
    });
  }

  // 2. CTDIvol > 3.0 mGy warning
  const ctdi = parseDecimal(state.technique.ctdiVolMgy);
  if (ctdi !== null && ctdi > 3.0) {
    warnings.push({
      id: 'ctdi_high',
      severity: 'warning',
      title: `Przekroczony próg dawki niskodawkowej: CTDIvol = ${ctdi.toFixed(2).replace('.', ',')} mGy (> 3,0 mGy)`,
      detail:
        'Standard NDTK dla pacjenta o standardowej masie ciała zakłada CTDIvol ≤ 3,0 mGy. Zweryfikuj protokół lub masę ciała pacjenta.',
    });
  }

  // 3. Remaining [uzupełnić] or [lokalizacja...] placeholders in editable text
  const placeholderMatches = currentReportText.match(/\[[^\]]*uzupełnić[^\]]*\]/gi);
  if (placeholderMatches && placeholderMatches.length > 0) {
    warnings.push({
      id: 'placeholders_left',
      severity: 'error',
      title: `Pozostawione znaczniki do uzupełnienia (${placeholderMatches.length})`,
      detail: `W treści opisu pozostały znaczniki: ${Array.from(new Set(placeholderMatches)).join(', ')}.`,
    });
  }

  // 4. Accidental IV contrast mentions in TECHNIKA or OPIS (excluding "bez kontrastu" and WNIOSKI recommendation)
  const beforeWnioski = currentReportText.split(/\nWNIOSKI:/i)[0] || currentReportText;
  const sanitizedWithoutNoContrast = beforeWnioski.replace(/bez\s+kontrastu/gi, '');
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

  // 5. Template 2 missing previous exam date
  if (
    state.technique.templateMode === 'followup' &&
    !state.technique.missingPriorExams &&
    !state.technique.previousExamDate.trim()
  ) {
    warnings.push({
      id: 'missing_prev_date',
      severity: 'warning',
      title: 'Brak daty poprzedniego badania NDTK w Szablonie 2',
      detail: 'Uzupełnij datę poprzedniego badania w kroku „1. Technika i porównanie”.',
    });
  }

  return warnings;
}
