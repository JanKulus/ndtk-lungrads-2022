import { LungRadsEvaluation, QaWarning, ReportState } from '../types/ndtk';
import { parseDecimal } from './lungRads2022';

export function validateReportPreRis(
  state: ReportState,
  _evaluation: LungRadsEvaluation,
  currentReportText: string
): QaWarning[] {
  const warnings: QaWarning[] = [];

  // 1. CTDIvol > 3.0 mGy warning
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
