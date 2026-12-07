import { CatalogItem, CatalogSectionKey } from '../types/ndtk';

export const CATALOG_STORAGE_KEY = 'ndtk_lungrads2022_catalog_v1';

export const DEFAULT_CATALOG: CatalogItem[] = [
  // SECTION 2: Płuca — miąższ i zmiany dodatkowe (14 items)
  {
    id: 'lung_fibrous_bands',
    section: 'lungs',
    label: 'Pasma włókniste / pozapalne',
    reportText: 'nieliczne pasma włókniste o charakterze zmian pozapalnych',
    triggersS: false,
  },
  {
    id: 'lung_plate_atelectasis',
    section: 'lungs',
    label: 'Niedodma płytkowa',
    reportText: 'drobne pasma niedodmy płytkowej u podstawy płuc',
    triggersS: false,
  },
  {
    id: 'lung_ild_fibrosis',
    section: 'lungs',
    label: 'Zmiany śródmiąższowe / włóknienie (ILD)',
    reportText: 'zmiany śródmiąższowe o charakterze włóknienia płuc (ILD)',
    triggersS: true,
    sSummary: 'zmiany śródmiąższowe / włóknienie płuc (ILD)',
    sRecommendation: 'wskazana konsultacja pulmonologiczna i ocena HRCT',
  },
  {
    id: 'lung_apical_caps',
    section: 'lungs',
    label: 'Zgrubienia szczytowe opłucnej',
    reportText: 'niewielkie zgrubienia szczytowe opłucnej obustronnie',
    triggersS: false,
  },
  {
    id: 'lung_post_tb',
    section: 'lungs',
    label: 'Zmiany włóknisto-zwapnieniowe (po przebytej gruźlicy)',
    reportText: 'zmiany włóknisto-zwapnieniowe w szczytach płuc jak po przebytym procesie swoistym',
    triggersS: false,
  },
  {
    id: 'lung_subpleural_bullae',
    section: 'lungs',
    label: 'Pęcherze rozedmowe podopłucnowe',
    reportText: 'podopłucnowe pęcherze rozedmowe w płatach górnych',
    triggersS: false,
  },
  {
    id: 'lung_calcified_granulomas',
    section: 'lungs',
    label: 'Drobne uwapnione ziarniniaki',
    reportText: 'drobne, całkowicie uwapnione ziarniniaki pozapalne',
    triggersS: false,
  },
  {
    id: 'lung_mosaic_attenuation',
    section: 'lungs',
    label: 'Mozaikowatość miąższu / pułapkowanie powietrza',
    reportText: 'niejednorodne upowietrznienie miąższu o typie mozaikowatości',
    triggersS: false,
  },
  {
    id: 'lung_traction_bronchiectasis',
    section: 'lungs',
    label: 'Rozstrzenie z pociągania (włóknienie)',
    reportText: 'rozstrzenie oskrzeli z pociągania na podłożu zmian włóknistych',
    triggersS: true,
    sSummary: 'rozstrzenie z pociągania na podłożu włóknienia',
    sRecommendation: 'wskazana diagnostyka pulmonologiczna w kierunku ILD',
  },
  {
    id: 'lung_cavity',
    section: 'lungs',
    label: 'Jama w miąższu płuca',
    reportText: 'zmiana jamista w miąższu płuca',
    triggersS: true,
    sSummary: 'zmiana jamista w miąższu płuca',
    sRecommendation: 'wskazana pilna diagnostyka pulmonologiczna i mikrobiologiczna',
  },
  {
    id: 'lung_interlobular_septal',
    section: 'lungs',
    label: 'Pogrubienie przegród międzyzrazikowych (zastój)',
    reportText: 'pogrubienie przegród międzyzrazikowych mogące odpowiadać cechom zastoju w krążeniu płucnym',
    triggersS: true,
    sSummary: 'cechy zastoju w krążeniu płucnym',
    sRecommendation: 'wskazana ocena kardiologiczna / internistyczna',
  },
  {
    id: 'lung_dependent_changes',
    section: 'lungs',
    label: 'Zagęszczenia grawitacyjne (hipostatyczne)',
    reportText: 'dyskrętne zagęszczenia grawitacyjne w grzbietowych partiach płatów dolnych',
    triggersS: false,
  },
  {
    id: 'lung_scar_linear',
    section: 'lungs',
    label: 'Blizna linijna miąższu',
    reportText: 'linijna blizna pozapalna w miąższu płuca',
    triggersS: false,
  },
  {
    id: 'lung_active_ggo_edema',
    section: 'lungs',
    label: 'Rozlane zagęszczenia GGO (podejrzenie infekcji/obrzęku)',
    reportText: 'rozlane obszary typu mlecznej szyby mogące odpowiadać zmianom zapalnym lub obrzękowym',
    triggersS: false,
    triggersCat0: true,
  },

  // SECTION 3: Drzewo oskrzelowe i opłucna (10 items)
  {
    id: 'air_bronchiectasis',
    section: 'airways_pleura',
    label: 'Rozstrzenie oskrzeli cylindryczne',
    reportText: 'niewielkie cylindryczne rozstrzenie oskrzeli',
    triggersS: false,
  },
  {
    id: 'air_wall_thickening',
    section: 'airways_pleura',
    label: 'Pogrubienie ścian oskrzeli (POChP / przewlekłe zapalenie)',
    reportText: 'pogrubienie ścian oskrzeli jak w przewlekłym zapaleniu oskrzeli',
    triggersS: false,
  },
  {
    id: 'air_pleural_adhesions',
    section: 'airways_pleura',
    label: 'Zrosty opłucnowe',
    reportText: 'drobne zrosty opłucnowe',
    triggersS: false,
  },
  {
    id: 'air_pleural_plaques',
    section: 'airways_pleura',
    label: 'Blaszki opłucnowe uwapnione',
    reportText: 'uwapnione blaszki opłucnowe',
    triggersS: false,
  },
  {
    id: 'air_pleural_thickening',
    section: 'airways_pleura',
    label: 'Odcinkowe zgrubienie opłucnej',
    reportText: 'odcinkowe zgrubienie opłucnej',
    triggersS: false,
  },
  {
    id: 'air_pneumothorax',
    section: 'airways_pleura',
    label: 'Odma opłucnowa',
    reportText: 'odma opłucnowa',
    triggersS: true,
    sSummary: 'odma opłucnowa',
    sRecommendation: 'wskazana pilna ocena kliniczna / torakochirurgiczna',
  },
  {
    id: 'air_fissure_fluid',
    section: 'airways_pleura',
    label: 'Płyn w szczelinie międzypłatowej',
    reportText: 'niewielka ilość płynu w szczelinie międzypłatowej',
    triggersS: false,
  },
  {
    id: 'air_tracheal_diverticulum',
    section: 'airways_pleura',
    label: 'Uchyłek tchawicy (przytchawiczy)',
    reportText: 'drobny uchyłek przytchawiczy po stronie prawej',
    triggersS: false,
  },
  {
    id: 'air_bronchial_calc',
    section: 'airways_pleura',
    label: 'Zwapnienia chrząstek oskrzelowych',
    reportText: 'zwapnienia w ścianach tchawicy i oskrzeli głównych',
    triggersS: false,
  },
  {
    id: 'air_tracheomalacia',
    section: 'airways_pleura',
    label: 'Wiotkość tchawicy (tracheomalacja)',
    reportText: 'cechy spłaszczenia / wiotkości tchawicy',
    triggersS: false,
  },

  // SECTION 4: Śródpiersie, węzły chłonne, przełyk i tarczyca (9 items)
  {
    id: 'med_hiatal_hernia',
    section: 'mediastinum',
    label: 'Przepuklina rozworu przełykowego',
    reportText: 'przepuklina rozworu przełykowego przepony',
    triggersS: false,
  },
  {
    id: 'med_esophageal_thickening',
    section: 'mediastinum',
    label: 'Pogrubienie ściany przełyku',
    reportText: 'odcinkowe pogrubienie ściany przełyku',
    triggersS: true,
    sSummary: 'odcinkowe pogrubienie ściany przełyku',
    sRecommendation: 'wskazana diagnostyka endoskopowa (gastroskopia)',
  },
  {
    id: 'med_esophageal_dilation',
    section: 'mediastinum',
    label: 'Poszerzenie przełyku z zaleganiem treści',
    reportText: 'poszerzenie światła przełyku z poziomem płynu / zaleganiem treści',
    triggersS: true,
    sSummary: 'poszerzenie przełyku z zaleganiem treści',
    sRecommendation: 'wskazana diagnostyka gastroenterologiczna / endoskopia',
  },
  {
    id: 'med_esophageal_diverticulum',
    section: 'mediastinum',
    label: 'Uchyłek przełyku',
    reportText: 'uchyłek przełyku',
    triggersS: false,
  },
  {
    id: 'med_thymus_remnant',
    section: 'mediastinum',
    label: 'Resztkowa tkanka grasicy',
    reportText: 'resztkowa tkanka grasicy w śródpiersiu przednim',
    triggersS: false,
  },
  {
    id: 'med_mediastinal_cyst',
    section: 'mediastinum',
    label: 'Torbiel śródpiersia (oskrzelopochodna / osierdziowa)',
    reportText: 'dobrze odgraniczona zmiana płynowa śródpiersia o charakterze torbieli',
    triggersS: false,
  },
  {
    id: 'med_retrosternal_goiter',
    section: 'mediastinum',
    label: 'Wole zamostkowe tarczycy',
    reportText: 'powiększona tarczyca schodząca zamostkowo',
    triggersS: true,
    sSummary: 'wole zamostkowe tarczycy',
    sRecommendation: 'wskazana USG tarczycy i ocena endokrynologiczna',
  },
  {
    id: 'med_hilar_calc_nodes',
    section: 'mediastinum',
    label: 'Zwapniałe węzły wnękowe (pozapalne)',
    reportText: 'drobne uwapnione węzły chłonne wnęk płuc o charakterze pozapalnym',
    triggersS: false,
  },
  {
    id: 'med_post_sternotomy',
    section: 'mediastinum',
    label: 'Stan po sternotomii (szwy metalowe)',
    reportText: 'stan po sternotomii pośrodkowej z obecnością szwów metalowych',
    triggersS: false,
  },

  // SECTION 5: Serce, osierdzie, naczynia wieńcowe i duże naczynia (8 items)
  {
    id: 'hrt_aorta_athero',
    section: 'heart_vessels',
    label: 'Blaszki miażdżycowe w aorcie piersiowej',
    reportText: 'zwapniałe blaszki miażdżycowe w łuku aorty i aorcie piersiowej zstępującej',
    triggersS: false,
  },
  {
    id: 'hrt_aortic_valve_calc',
    section: 'heart_vessels',
    label: 'Zwapnienia zastawki aortalnej',
    reportText: 'zwapnienia płatków zastawki aortalnej',
    triggersS: true,
    sSummary: 'zwapnienia zastawki aortalnej',
    sRecommendation: 'do rozważenia badanie echokardiograficzne (ECHO serca)',
  },
  {
    id: 'hrt_mitral_annulus_calc',
    section: 'heart_vessels',
    label: 'Zwapnienia pierścienia zastawki mitralnej',
    reportText: 'zwapnienia pierścienia zastawki mitralnej',
    triggersS: false,
  },
  {
    id: 'hrt_cabg',
    section: 'heart_vessels',
    label: 'Stan po CABG (pomosty wieńcowe)',
    reportText: 'stan po pomostowaniu aortalno-wieńcowym (klipsy naczyniowe w śródpiersiu)',
    triggersS: false,
  },
  {
    id: 'hrt_coronary_stents',
    section: 'heart_vessels',
    label: 'Stenty w tętnicach wieńcowych',
    reportText: 'obecność stentów w tętnicach wieńcowych',
    triggersS: false,
  },
  {
    id: 'hrt_pacemaker',
    section: 'heart_vessels',
    label: 'Stymulator serca / ICD z elektrodami',
    reportText: 'układ stymulujący serca z końcówkami elektrod w jamach prawych',
    triggersS: false,
  },
  {
    id: 'hrt_prosthetic_valve',
    section: 'heart_vessels',
    label: 'Sztuczna zastawka serca',
    reportText: 'obecność protezy zastawkowej serca',
    triggersS: false,
  },
  {
    id: 'hrt_pericardial_calc',
    section: 'heart_vessels',
    label: 'Zwapnienia w osierdziu',
    reportText: 'odcinkowe zwapnienia blaszek osierdzia',
    triggersS: false,
  },

  // SECTION 6: Układ kostny i ściana klatki piersiowej (9 items)
  {
    id: 'bon_degenerative_spine',
    section: 'bones',
    label: 'Zmiany zwyrodnieniowe kręgosłupa piersiowego',
    reportText: 'zmiany zwyrodnieniowo-wytwórcze kręgosłupa piersiowego',
    triggersS: false,
  },
  {
    id: 'bon_osteophytes',
    section: 'bones',
    label: 'Osteofity brzeżne trzonów kręgowych',
    reportText: 'brzeżne osteofity trzonów kręgów piersiowych',
    triggersS: false,
  },
  {
    id: 'bon_scoliosis',
    section: 'bones',
    label: 'Skolioza / pogłębiona kifoza piersiowa',
    reportText: 'boczne skrzywienie (skolioza) kręgosłupa piersiowego',
    triggersS: false,
  },
  {
    id: 'bon_hemangioma',
    section: 'bones',
    label: 'Naczyniak trzonu kręgowego',
    reportText: 'ognisko o obrazie typowego naczyniaka w trzonie kręgu piersiowego',
    triggersS: false,
  },
  {
    id: 'bon_bone_island',
    section: 'bones',
    label: 'Wyspa kostna (enostoza)',
    reportText: 'drobne ognisko osteosklerotyczne o charakterze wyspy kostnej (enostozy)',
    triggersS: false,
  },
  {
    id: 'bon_compression_fx',
    section: 'bones',
    label: 'Złamanie kompresyjne trzonu kręgowego',
    reportText: 'obniżenie wysokości trzonu kręgowego o charakterze złamania kompresyjnego',
    triggersS: true,
    sSummary: 'złamanie kompresyjne trzonu kręgowego',
    sRecommendation: 'wskazana ocena kliniczna oraz diagnostyka w kierunku osteoporozy',
  },
  {
    id: 'bon_healed_ribs',
    section: 'bones',
    label: 'Wygojone złamania żeber',
    reportText: 'cechy przebytych, wygojonych złamań żeber',
    triggersS: false,
  },
  {
    id: 'bon_osteolytic',
    section: 'bones',
    label: 'Podejrzana zmiana osteolityczna / kostna',
    reportText: 'ognisko osteolityczne o niejednoznacznym charakterze w układzie kostnym',
    triggersS: true,
    sSummary: 'podejrzana zmiana osteolityczna w kośćcu',
    sRecommendation: 'wskazana poszerzona diagnostyka obrazowa (MR/TK/scyntygrafia)',
  },
  {
    id: 'bon_breast_lesion',
    section: 'bones',
    label: 'Zmiana ogniskowa w piersi / ścianie klatki',
    reportText: 'zmiana ogniskowa w rzucie gruczołu piersiowego',
    triggersS: true,
    sSummary: 'zmiana ogniskowa w gruczole piersiowym',
    sRecommendation: 'wskazana pilna mammografia / USG piersi',
  },

  // SECTION 7: Zmiany poniżej przepony — górne piętro jamy brzusznej (10 items)
  {
    id: 'abd_liver_steatosis',
    section: 'abdomen',
    label: 'Stłuszczenie wątroby',
    reportText: 'obniżenie gęstości miąższu wątroby odpowiadające cechom stłuszczenia',
    triggersS: false,
  },
  {
    id: 'abd_liver_cysts',
    section: 'abdomen',
    label: 'Proste torbiele wątroby',
    reportText: 'drobne hipodensyjne ogniska w wątrobie o charakterze prostych torbieli',
    triggersS: false,
  },
  {
    id: 'abd_cholelithiasis',
    section: 'abdomen',
    label: 'Kamica pęcherzyka żółciowego',
    reportText: 'uwapnione złogi w świetle pęcherzyka żółciowego (kamica żółciowa)',
    triggersS: false,
  },
  {
    id: 'abd_post_cholecystectomy',
    section: 'abdomen',
    label: 'Stan po cholecystektomii',
    reportText: 'stan po cholecystektomii',
    triggersS: false,
  },
  {
    id: 'abd_renal_cysts',
    section: 'abdomen',
    label: 'Proste torbiele nerek',
    reportText: 'proste torbiele korowe nerek w objętym zakresie badania',
    triggersS: false,
  },
  {
    id: 'abd_nephrolithiasis',
    section: 'abdomen',
    label: 'Kamica nerkowa',
    reportText: 'drobny złóg uwapniony w układzie kielichowo-miedniczkowym nerki',
    triggersS: false,
  },
  {
    id: 'abd_accessory_spleen',
    section: 'abdomen',
    label: 'Śledziona dodatkowa',
    reportText: 'drobna śledziona dodatkowa w okolicy wnęki śledziony',
    triggersS: false,
  },
  {
    id: 'abd_splenomegaly',
    section: 'abdomen',
    label: 'Powiększenie śledziony (splenomegalia)',
    reportText: 'powiększenie śledziony',
    triggersS: true,
    sSummary: 'powiększenie śledziony',
    sRecommendation: 'wskazana ocena kliniczna i USG jamy brzusznej',
  },
  {
    id: 'abd_aorta_athero',
    section: 'abdomen',
    label: 'Miażdżyca aorty brzusznej (bez poszerzenia)',
    reportText: 'zmiany miażdżycowe w aorcie brzusznej bez cech jej poszerzenia',
    triggersS: false,
  },
  {
    id: 'abd_pancreas_calc',
    section: 'abdomen',
    label: 'Zwapnienia w trzustce (przewlekłe zapalenie)',
    reportText: 'zwapnienia w miąższu trzustki jak w przewlekłym zapaleniu',
    triggersS: true,
    sSummary: 'zwapnienia w miąższu trzustki',
    sRecommendation: 'wskazana korelacja kliniczna / ocena gastroenterologiczna',
  },
];

export const SECTION_LABELS: Record<CatalogSectionKey, string> = {
  lungs: 'Miąższ płucny i zmiany dodatkowe',
  airways_pleura: 'Drogi oddechowe i opłucna',
  mediastinum: 'Śródpiersie, przełyk i tarczyca',
  heart_vessels: 'Serce, osierdzie i duże naczynia',
  bones: 'Układ kostny i ściana klatki piersiowej',
  abdomen: 'Górne piętro jamy brzusznej',
};

export function loadCatalogFromStorage(): CatalogItem[] {
  try {
    const raw = localStorage.getItem(CATALOG_STORAGE_KEY);
    if (!raw) return DEFAULT_CATALOG;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as CatalogItem[];
    }
    return DEFAULT_CATALOG;
  } catch {
    return DEFAULT_CATALOG;
  }
}

export function saveCatalogToStorage(items: CatalogItem[]): void {
  try {
    localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota errors in private mode
  }
}

export const LOBE_SEGMENT_PRESETS: Array<{ code: string; label: string }> = [
  { code: 'PS1', label: 'Płat górny prawy (S1)' },
  { code: 'PS2', label: 'Płat górny prawy (S2)' },
  { code: 'PS3', label: 'Płat górny prawy (S3)' },
  { code: 'PS4', label: 'Płat środkowy (S4)' },
  { code: 'PS5', label: 'Płat środkowy (S5)' },
  { code: 'PS6', label: 'Płat dolny prawy (S6)' },
  { code: 'PS7', label: 'Płat dolny prawy (S7)' },
  { code: 'PS8', label: 'Płat dolny prawy (S8)' },
  { code: 'PS9', label: 'Płat dolny prawy (S9)' },
  { code: 'PS10', label: 'Płat dolny prawy (S10)' },
  { code: 'LS1+2', label: 'Płat górny lewy (S1+2)' },
  { code: 'LS3', label: 'Płat górny lewy (S3)' },
  { code: 'LS4', label: 'Płat górny lewy — języczek (S4)' },
  { code: 'LS5', label: 'Płat górny lewy — języczek (S5)' },
  { code: 'LS6', label: 'Płat dolny lewy (S6)' },
  { code: 'LS8', label: 'Płat dolny lewy (S8)' },
  { code: 'LS9', label: 'Płat dolny lewy (S9)' },
  { code: 'LS10', label: 'Płat dolny lewy (S10)' },
];

/**
 * Translates shorthand radiology segment codes such as "PS1", "PS5", "PS10", "LS1+2", "LS8"
 * into full Polish anatomical descriptions, e.g. "w płacie dolnym prawym (S6)".
 */
export function expandLocationCode(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '[lokalizacja do uzupełnienia]';

  const normalized = trimmed.toUpperCase().replace(/\s+/g, '');

  // Standard PS / LS segment codes: PS1-PS10, LS1-LS10, LS1+2, LS7+8
  // Right: S1-S3 upper, S4-S5 middle, S6-S10 lower
  // Left: S1-S5 upper (S4-S5 lingula), S6-S10 lower
  const psMatch = normalized.match(/^([PL])S(\d+(?:\+\d+)?)$/);
  if (psMatch) {
    const side = psMatch[1]; // P or L
    const segStr = psMatch[2];
    const firstSeg = parseInt(segStr.split('+')[0], 10);

    if (side === 'P') {
      if (firstSeg >= 1 && firstSeg <= 3) {
        return `w płacie górnym prawym (S${segStr})`;
      }
      if (firstSeg === 4 || firstSeg === 5) {
        return `w płacie środkowym (S${segStr})`;
      }
      if (firstSeg >= 6 && firstSeg <= 10) {
        return `w płacie dolnym prawym (S${segStr})`;
      }
    } else if (side === 'L') {
      if (firstSeg >= 1 && firstSeg <= 5) {
        return `w płacie górnym lewym (S${segStr})`;
      }
      if (firstSeg >= 6 && firstSeg <= 10) {
        return `w płacie dolnym lewym (S${segStr})`;
      }
    }
  }

  // Already free text
  if (/^w\s+/i.test(trimmed) || /^na\s+/i.test(trimmed) || /^przy\s+/i.test(trimmed)) {
    return trimmed;
  }
  return `w ${trimmed}`;
}

export function formatSeriesImage(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const slashMatch = trimmed.match(/^(\d+)\s*[/\\:-]\s*(\d+)$/);
  if (slashMatch) {
    return `seria ${slashMatch[1]} / obraz ${slashMatch[2]}`;
  }
  if (/seria|obraz|im|se/i.test(trimmed)) {
    return trimmed;
  }
  return `seria/obraz ${trimmed}`;
}
