export type MainTab = 'creator' | 'calculator' | 'infographic';

export type TemplateMode = 'baseline' | 'followup';

export type LungRadsCategory = '0' | '1' | '2' | '3' | '4A' | '4B' | '4X';

export type FollowupType =
  | 'annual'
  | 'control_1_3m'
  | 'control_3m'
  | 'control_6m';

export type TechnicalQuality = 'good' | 'minor_artifacts' | 'nondiagnostic';

export interface TechniqueState {
  templateMode: TemplateMode;
  examDateIso: string; // Current exam date YYYY-MM-DD (used for SIMP calendar follow-up calculation)
  // Template 1
  baselinePriorDate: string;
  // Template 2
  followupType: FollowupType;
  annualRoundNumber: string;
  followupAfterCategory: '0' | '3' | '4A' | '';
  previousExamDate: string;
  baselineExamDate: string;
  previousCategory: LungRadsCategory | '';
  reconstructionNote: string;
  // Technical & Dose params (optional — omitted when empty)
  sliceThicknessMm: string;
  reconstructionMm: string;
  ctdiVolMgy: string;
  dlpMgyCm: string;
  ssdeMgy: string;
  // Quality & Priors
  quality: TechnicalQuality;
  qualityDetail: string;
  missingPriorExams: boolean;
  customNote: string;
}

export type NoduleType =
  | 'solid'
  | 'juxtapleural'
  | 'part_solid'
  | 'ggn'
  | 'benign';

export type NoduleDynamics =
  | 'baseline'
  | 'new'
  | 'stable'
  | 'growing'
  | 'slow_growth'
  | 'shrinking'
  | 'resolved';

export type SolidCompDynamics =
  | 'unchanged'
  | 'new'
  | 'growing';

export type NoduleShape = 'okragly' | 'owalny' | 'nieregularny';
export type JuxtapleuralShape = 'owalny' | 'soczewkowaty' | 'trojkatny';
export type JuxtapleuralPosition =
  | 'przy_szczelinie'
  | 'oplucna_zebrowa'
  | 'oplucna_srodpiersiowa'
  | 'oplucna_przeponowa';
export type NoduleMargins = 'gladkie' | 'platowate' | 'spikularne';
export type SolidCalcification = 'brak' | 'niecharakterystyczne';
export type BenignFeature =
  | 'zwapnienie_calkowite'
  | 'zwapnienie_centralne'
  | 'zwapnienie_warstwowe'
  | 'zwapnienie_popcorn'
  | 'tluszcz';

export interface LungNodule {
  id: string;
  type: NoduleType;
  locationCode: string; // e.g., PS6 or free text
  seriesImage: string; // e.g., 3/142
  longAxisMm: string;
  shortAxisMm: string;
  volumeMm3: string; // Mandatory for all G[n]
  // Solid / common
  shape: NoduleShape;
  margins: NoduleMargins;
  calcification: SolidCalcification;
  dynamics: NoduleDynamics;
  // Part-solid specific
  solidLongAxisMm: string;
  solidShortAxisMm: string;
  solidVolumeMm3: string; // Mandatory for part-solid
  solidCompDynamics: SolidCompDynamics;
  solidCompPrevMm: string;
  // GGN specific
  ggnDoublingInYear: boolean;
  // Juxtapleural specific
  juxtaPosition: JuxtapleuralPosition;
  juxtaFissureDetail: string;
  juxtaShape: JuxtapleuralShape;
  // Benign specific
  benignFeature: BenignFeature;
  benignFatHu: string;
  benignDiagnosis: 'ziarniniak' | 'hamartoma';
  // Template 2 Follow-up comparison fields
  prevMeanMm: string;
  baselineMeanMm: string;
  intervalMonths: string;
  volumeChangePct: string;
  vdtDays: string;
  prevCategory: LungRadsCategory | '';
  resolvedInflammatory: boolean;
  customNote: string;
  // Prior-report import reference snapshot & multi-exam history
  importedFromPrior?: boolean;
  prevLongAxisMm?: string;
  prevShortAxisMm?: string;
  prevVolumeMm3?: string;
  prevSolidLongAxisMm?: string;
  prevSolidShortAxisMm?: string;
  prevSolidVolumeMm3?: string;
  baselineVolumeMm3?: string;
  baselineExamDateIso?: string;
  longitudinalVdtDays?: string;
  longitudinalAlert?: string;
  history?: NoduleHistoryPoint[];
}

export interface NoduleHistoryPoint {
  examDateIso: string;
  label: string;
  meanMm: string;
  longAxisMm: string;
  shortAxisMm: string;
  volumeMm3: string;
  solidMeanMm?: string;
  category: LungRadsCategory | '';
  resolved?: boolean;
}

export type CystWallType = 'jednolite' | 'asymetryczne' | 'guzkowe';
export type CystMorphology = 'gruboscienna' | 'wielokomorowa';
export type CystMuralNodule = 'brak' | 'lity' | 'part_solid' | 'ggn';
export type CystDynamics =
  | 'baseline'
  | 'new'
  | 'stable'
  | 'stable_3m'
  | 'growth'
  | 'wall_thickening'
  | 'more_septa'
  | 'new_opacity'
  | 'resolved';

export interface AtypicalCyst {
  id: string;
  locationCode: string;
  seriesImage: string;
  diameterMm: string;
  morphology: CystMorphology;
  wallThicknessMm: string;
  wallType: CystWallType;
  muralNodule: CystMuralNodule;
  muralNoduleMm: string;
  dynamics: CystDynamics;
  prevCategory: LungRadsCategory | '';
  intervalMonths: string;
  customNote: string;
  importedFromPrior?: boolean;
  prevDiameterMm?: string;
  prevWallThicknessMm?: string;
  longitudinalAlert?: string;
  history?: CystHistoryPoint[];
}

export interface CystHistoryPoint {
  examDateIso: string;
  label: string;
  diameterMm: string;
  wallThicknessMm: string;
  category: LungRadsCategory | '';
  resolved?: boolean;
}

export type EmphysemaGrade =
  | 'none'
  | 'trace'
  | 'mild'
  | 'moderate'
  | 'confluent'
  | 'advanced'
  | 'moderate_severe';

export type InflammationType =
  | 'consolidation'
  | 'multiple_new_nodules'
  | 'new_large_short_interval'
  | 'tree_in_bud_kat0'
  | 'tree_in_bud_kat2';

export interface InflammatoryFinding {
  id: string;
  type: InflammationType;
  locationCode: string;
  description: string;
}

export type AirwayLevel =
  | 'tchawica'
  | 'oskrzele_glowne_prawe'
  | 'oskrzele_glowne_lewe'
  | 'platowe'
  | 'segmentowe'
  | 'podsegmentowe';

export type AirwayDynamics = 'baseline' | 'new' | 'persistent_3m' | 'resolved';

export interface AirwayNodule {
  id: string;
  level: AirwayLevel;
  locationDetail: string;
  seriesImage: string;
  sizeMm: string;
  containsAirSecretion: boolean;
  dynamics: AirwayDynamics;
  customNote: string;
  importedFromPrior?: boolean;
  prevSizeMm?: string;
  longitudinalAlert?: string;
  history?: AirwayHistoryPoint[];
}

export interface AirwayHistoryPoint {
  examDateIso: string;
  label: string;
  sizeMm: string;
  containsAirSecretion: boolean;
  resolved?: boolean;
}

export type PleuralEffusionGrade = 'none' | 'trace_small' | 'moderate_large';
export type SideOption = 'prawa' | 'lewa' | 'obustronnie';

export type LymphNodeState =
  | 'normal'
  | 'small_calcified'
  | 'enlarged_isolated'
  | 'enlarged_with_nodule';

export type ThyroidState = 'normal' | 'under_15' | 'over_15';

export type CacGrade = 'none' | 'mild' | 'moderate' | 'severe';
export type PericardialEffusionGrade = 'none' | 'small' | 'moderate_large';
export type AdrenalState = 'normal' | 'adenoma' | 'suspicious';

export type CatalogSectionKey =
  | 'lungs'
  | 'airways_pleura'
  | 'mediastinum'
  | 'heart_vessels'
  | 'bones'
  | 'abdomen';

export interface CatalogItem {
  id: string;
  section: CatalogSectionKey;
  label: string;
  reportText: string;
  triggersS: boolean;
  triggersCat0?: boolean;
  sSummary?: string;
  sRecommendation?: string;
}

export interface SectionNotes {
  lungs: string;
  airways_pleura: string;
  mediastinum: string;
  heart_vessels: string;
  bones: string;
  abdomen: string;
}

export interface ReportState {
  technique: TechniqueState;
  // Section 2: Lungs
  nodules: LungNodule[];
  cysts: AtypicalCyst[];
  resolvedSummary: string;
  thinWalledCysts: boolean;
  emphysema: EmphysemaGrade;
  emphysemaDetail: string;
  inflammatory: InflammatoryFinding[];
  // Section 3: Airways & Pleura
  airways: AirwayNodule[];
  pleuralEffusion: PleuralEffusionGrade;
  pleuralEffusionSide: SideOption;
  pleuralEffusionThicknessMm: string;
  // Section 4: Mediastinum
  lymphNodes: LymphNodeState;
  lymphNodeStation: string;
  lymphNodeShortAxisMm: string;
  mediastinalMass: boolean;
  mediastinalMassDetail: string;
  thyroid: ThyroidState;
  thyroidDetail: string;
  // Section 5: Heart & Vessels
  cacGrade: CacGrade;
  cacAgatstonScore: string;
  cacDetail: string;
  pericardialEffusion: PericardialEffusionGrade;
  pericardialThicknessMm: string;
  cardiomegaly: boolean;
  aortaDilation: boolean;
  aortaDiameterMm: string;
  pulmonaryTrunkDilation: boolean;
  pulmonaryTrunkMm: string;
  // Section 7: Subdiaphragmatic
  liverLesion: boolean;
  liverLesionDetail: string;
  adrenals: AdrenalState;
  adrenalDetail: string;
  renalLesion: boolean;
  renalLesionDetail: string;
  aaa: boolean;
  aaaDiameterMm: string;
  // Section 8: Conclusions & S overrides
  manualCategoryOverride: LungRadsCategory | '';
  excludedSIds: string[]; // "Znane/stabilne — bez S"
  alwaysIncludeBonesAndAbdomen: boolean;
  includeNoduleTrendTable: boolean;
  customRecommendation: string;
  customConclusionNote: string;
  // Catalog selections & contextual notes across sections 2-7
  selectedCatalogIds: string[];
  sectionNotes: SectionNotes;
  // Prior-report import metadata
  priorKnownSIds: string[];
  priorImportSummary: PriorImportSummary | null;
}

export interface PriorExamInput {
  id: string;
  examDateIso: string;
  rawText: string;
}

export interface PriorSMeasurementHistory {
  sId: string;
  label: string;
  entries: Array<{ dateLabel: string; detail: string }>;
}

export interface PriorImportSummary {
  examCount: number;
  examTimeline: Array<{
    dateLabel: string;
    examDateIso: string;
    category: LungRadsCategory | '';
    noduleCount: number;
  }>;
  previousCategory: LungRadsCategory | '';
  noduleCount: number;
  cystCount: number;
  airwayCount: number;
  knownSCount: number;
  knownSLabels: string[];
  priorSHistories: PriorSMeasurementHistory[];
  detectedDateIso: string;
  baselineDateIso: string;
  notes: string[];
}

export interface ModifierSFinding {
  id: string;
  sourceSection: string;
  label: string;
  recommendation: string;
  excludedAsKnownStable: boolean;
}

export interface EntityAssessment {
  code: string; // e.g. G1, T1, D1, Z1
  entityId: string;
  category: LungRadsCategory;
  reason: string;
  escalatedTo4X?: boolean;
  missingVolume?: boolean;
  missingSolidVolume?: boolean;
}

export interface LungRadsEvaluation {
  autoCategory: LungRadsCategory;
  finalCategory: LungRadsCategory;
  isManualOverride: boolean;
  hasModifierS: boolean;
  categoryDisplay: string; // e.g. "4AS", "2", "1"
  keyFindingCodes: string[]; // e.g. ["G1", "T1"]
  recommendation: string;
  entityAssessments: Record<string, EntityAssessment>;
  sFindings: ModifierSFinding[];
  activeSFindings: ModifierSFinding[];
  escalatedByLymphNodes: boolean;
}

export interface QaWarning {
  id: string;
  severity: 'error' | 'warning';
  title: string;
  detail: string;
}
