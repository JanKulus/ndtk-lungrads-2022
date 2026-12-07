/**
 * Deterministic Polish contextual note weaving engine.
 * Inserts short radiologist notes (e.g. "warstwa gr. 30 mm", "w segm. VI 18 mm", "Th7-Th9")
 * directly into the matching active clinical phrase inside a section instead of appending them
 * awkwardly at the very end of the report.
 */

export interface WeaveRule {
  /** Regex matching the target phrase inside the section's generated clauses */
  anchorPattern: RegExp;
  /** Regex matching the user's note to determine if it belongs to this anchor */
  notePattern: RegExp;
  /** How to join the anchor and the note (default: ", ") */
  separator?: string;
}

const WEAVE_RULES_BY_SECTION: Record<string, WeaveRule[]> = {
  lungs: [
    {
      anchorPattern: /(rozedm[aęy]\s+płuc[^.;]*)/i,
      notePattern: /(środkowozrazik|okołoprzegrod|pęcherz|płat|szczyt|nasil|górn)/i,
    },
    {
      anchorPattern: /(zmiany\s+śródmiąższowe[^.;]*|włóknieni[ae][^.;]*)/i,
      notePattern: /(uip|nsip|plaster|siateczk|podopłucn|bazaln|podstaw)/i,
    },
    {
      anchorPattern: /(pasma\s+włókniste[^.;]*|niedodm[ay]\s+płytkow[^.;]*)/i,
      notePattern: /(płat|segm|praw|lew|podstaw|obustr)/i,
    },
  ],
  airways_pleura: [
    {
      anchorPattern: /(płynu\s+w\s+jamie\s+opłucnej[^.;]*|płyn\s+w\s+jamach\s+opłucnej[^.;]*)/i,
      notePattern: /(warstw|gr\.|grub|mm|cm|ml|otorebk|praw|lew|obustr)/i,
    },
    {
      anchorPattern: /(rozstrzeni[ae]\s+oskrzeli[^.;]*)/i,
      notePattern: /(workowat|cylindr|żylak|płat|doln|środk|praw|lew)/i,
    },
    {
      anchorPattern: /(odma\s+opłucnowa[^.;]*)/i,
      notePattern: /(szczyt|szerok|mm|cm|praw|lew|płaszcz)/i,
    },
    {
      anchorPattern: /(zgrubieni[ae]\s+opłucnej[^.;]*|blaszki\s+opłucnowe[^.;]*)/i,
      notePattern: /(mm|gr\.|praw|lew|przepon|żebrow|obustr)/i,
    },
  ],
  mediastinum: [
    {
      anchorPattern: /(węzł[yów]\s+chłonn[^.;]*)/i,
      notePattern: /(stacj|gr\.|mm|oś|pakiet|wnęk|podostrog|przytchaw)/i,
    },
    {
      anchorPattern: /(tarczyc[ay][^.;]*)/i,
      notePattern: /(płat|praw|lew|cieśń|mm|cm|zwapn|zamostk)/i,
    },
    {
      anchorPattern: /(guz\s+śródpiersia[^.;]*|zmiana\s+ogniskowa\s+śródpiersia[^.;]*)/i,
      notePattern: /(przedni|środk|tyln|mm|cm|hu|torbiel)/i,
    },
    {
      anchorPattern: /(przepuklina\s+rozworu\s+przełykowego[^.;]*)/i,
      notePattern: /(mał|średn|duż|wślizg|okołoprzełyk|mm|cm)/i,
    },
  ],
  heart_vessels: [
    {
      anchorPattern: /(płynu\s+w\s+worku\s+osierdziowym[^.;]*)/i,
      notePattern: /(warstw|gr\.|grub|mm|cm|okolic|za\s+ścian|przed\s+praw)/i,
    },
    {
      anchorPattern: /(poszerzenie\s+aorty\s+piersiowej[^.;]*)/i,
      notePattern: /(wstęp|łuk|zstęp|mm|cm|do\s+\d)/i,
    },
    {
      anchorPattern: /(poszerzenie\s+pnia\s+płucnego[^.;]*)/i,
      notePattern: /(mm|cm|do\s+\d|tętnic)/i,
    },
    {
      anchorPattern: /(zwapnienia\s+w\s+tętnicach\s+wieńcowych[^.;]*)/i,
      notePattern: /(lad|gpz|cx|rca|ptw|pień|lca|głównie)/i,
    },
  ],
  bones: [
    {
      anchorPattern: /(złamani[ae]\s+kompresyjn[^.;]*|obniżenie\s+wysokości\s+trzonu[^.;]*)/i,
      notePattern: /(th\d|l\d|kręg|trzon|%|stopni)/i,
    },
    {
      anchorPattern: /(zmiany\s+zwyrodnieniow[^.;]*|osteofity[^.;]*)/i,
      notePattern: /(th\d|l\d|odcin|nasil|wielopoziom)/i,
    },
    {
      anchorPattern: /(naczyniak[^.;]*|wyspa\s+kostna[^.;]*|ognisko\s+osteolityczn[^.;]*)/i,
      notePattern: /(th\d|l\d|żebr|mostk|łopat|mm|cm)/i,
    },
  ],
  abdomen: [
    {
      anchorPattern: /(zmiana\s+ogniskowa\s+w\s+wątrobie[^.;]*|torbiele\s+wątroby[^.;]*)/i,
      notePattern: /(segm|płat|praw|lew|mm|cm|hu)/i,
    },
    {
      anchorPattern: /(nadnercz[aeu][^.;]*|gruczolak[^.;]*)/i,
      notePattern: /(praw|lew|obustr|mm|cm|hu)/i,
    },
    {
      anchorPattern: /(nerk[ai][^.;]*)/i,
      notePattern: /(praw|lew|biegun|korow|mm|cm|bosniak)/i,
    },
    {
      anchorPattern: /(tętniak\s+aorty\s+brzusznej[^.;]*)/i,
      notePattern: /(mm|cm|podnerk|skrzeplin|światł)/i,
    },
  ],
};

function cleanNoteFragment(note: string): string {
  return note.trim().replace(/^[.,;:\s]+/, '').replace(/[.\s]+$/, '');
}

function capitalizeSentence(text: string): string {
  const t = text.trim();
  if (!t) return '';
  const first = t.charAt(0).toUpperCase() + t.slice(1);
  return /[.!?]$/.test(first) ? first : `${first}.`;
}

/**
 * Weaves a radiologist's free-text note into a list of generated section clauses.
 * Returns the updated list of clauses (either woven into an existing clause or added cleanly).
 */
export function weaveNoteIntoClauses(
  sectionKey: string,
  clauses: string[],
  rawNote: string
): { clauses: string[]; wasWoven: boolean } {
  const cleaned = cleanNoteFragment(rawNote);
  if (!cleaned) {
    return { clauses, wasWoven: false };
  }

  const rules = WEAVE_RULES_BY_SECTION[sectionKey] || [];
  const updated = [...clauses];

  for (const rule of rules) {
    if (!rule.notePattern.test(cleaned)) continue;
    const matchIndex = updated.findIndex((c) => rule.anchorPattern.test(c));
    if (matchIndex !== -1) {
      const target = updated[matchIndex].replace(/\.$/, '');
      // Avoid duplicating if the exact phrase is already there
      if (!target.toLowerCase().includes(cleaned.toLowerCase())) {
        const sep = rule.separator ?? ', ';
        updated[matchIndex] = `${target}${sep}${cleaned}`;
      }
      return { clauses: updated, wasWoven: true };
    }
  }

  // Fallback: if there is exactly 1 non-normal clause and the note starts with a lowercase
  // measurement/location modifier (e.g. "warstwa gr. 15 mm", "po stronie prawej", "śr. 12 mm"),
  // weave it directly into that single clause.
  if (
    updated.length === 1 &&
    /^(warstw|gr\.|śr\.|wymiar|po\s+stronie|w\s+segm|w\s+płacie|w\s+odcinku|na\s+poziomie|do\s+\d)/i.test(
      cleaned
    )
  ) {
    const target = updated[0].replace(/\.$/, '');
    updated[0] = `${target}, ${cleaned}`;
    return { clauses: updated, wasWoven: true };
  }

  // Otherwise append cleanly as an integrated sentence within the same section
  updated.push(capitalizeSentence(cleaned));
  return { clauses: updated, wasWoven: false };
}
