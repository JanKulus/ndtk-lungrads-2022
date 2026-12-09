import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Mic, Minimize2 } from 'lucide-react';
import { CalculatorTab } from './components/CalculatorTab';
import { InfographicTab } from './components/InfographicTab';
import { PhraseConfigModal } from './components/PhraseConfigModal';
import { ReportPreviewPane } from './components/ReportPreviewPane';
import { QuickCasePresetId, Step1Technique } from './components/steps/Step1Technique';
import { Step2Lungs } from './components/steps/Step2Lungs';
import { Step3AirwaysPleura } from './components/steps/Step3AirwaysPleura';
import { Step4Mediastinum } from './components/steps/Step4Mediastinum';
import { Step5HeartVessels } from './components/steps/Step5HeartVessels';
import { Step6Bones } from './components/steps/Step6Bones';
import { Step7Abdomen } from './components/steps/Step7Abdomen';
import { Step8Conclusions } from './components/steps/Step8Conclusions';
import { ThemeMode, TopBar } from './components/TopBar';
import { VoiceDictationBar } from './components/VoiceDictationBar';
import { loadCatalogFromStorage, saveCatalogToStorage } from './data/defaultCatalog';
import { createInitialReportState, evaluateReport } from './engine/lungRads2022';
import {
  computeIntervalFromDate,
  parseMultiplePriorReports,
  recalculateNoduleMetrics,
} from './engine/priorReportParser';
import { generatePlainTextReport } from './engine/reportGenerator';
import { validateReportPreRis } from './engine/validator';
import {
  CatalogItem,
  LungNodule,
  MainTab,
  NoduleType,
  PriorExamInput,
  ReportState,
  SectionNotes,
  TechniqueState,
} from './types/ndtk';

const THEME_STORAGE_KEY = 'ndtk_theme_v1';

const STEPS = [
  { num: 1, short: 'Technika', title: '1. Technika i porównanie' },
  { num: 2, short: 'Płuca', title: '2. Płuca — guzki (I, II…), torbiele (T), zmiany zapalne (Z) i miąższ' },
  { num: 3, short: 'Oskrzela', title: '3. Drzewo oskrzelowe (Moduł D) i opłucna' },
  { num: 4, short: 'Śródpiersie', title: '4. Śródpiersie, węzły chłonne, przełyk i tarczyca' },
  { num: 5, short: 'Serce', title: '5. Serce, osierdzie, naczynia wieńcowe i duże naczynia' },
  { num: 6, short: 'Kościec', title: '6. Układ kostny i ściana klatki piersiowej' },
  { num: 7, short: 'Brzuch', title: '7. Zmiany poniżej przepony — górne piętro jamy brzusznej' },
  { num: 8, short: 'Wnioski', title: '8. Wnioski SIMP / Modyfikator S' },
] as const;

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'dark';
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [activeTab, setActiveTab] = useState<MainTab>('creator');
  const [activeStep, setActiveStep] = useState<number>(1);
  const [state, setState] = useState<ReportState>(() => createInitialReportState());
  const [catalog, setCatalog] = useState<CatalogItem[]>(() => loadCatalogFromStorage());
  const [manualText, setManualText] = useState<string | null>(null);
  const [phraseModalOpen, setPhraseModalOpen] = useState(false);
  const [isLeftFullscreen, setIsLeftFullscreen] = useState(false);
  const [dictationOpen, setDictationOpen] = useState(false);
  const [shortcutFeedback, setShortcutFeedback] = useState('');

  const showShortcutFeedback = useCallback((msg: string) => {
    setShortcutFeedback(msg);
    setTimeout(() => setShortcutFeedback(''), 2200);
  }, []);

  const evaluation = useMemo(() => evaluateReport(state, catalog), [state, catalog]);

  const generatedReport = useMemo(
    () => generatePlainTextReport(state, evaluation, catalog),
    [state, evaluation, catalog]
  );

  const displayedReport = manualText !== null ? manualText : generatedReport;

  const qaWarnings = useMemo(
    () => validateReportPreRis(state, evaluation, displayedReport),
    [state, evaluation, displayedReport]
  );

  const addQuickNoduleByType = useCallback((type: NoduleType) => {
    setState((prev) => {
      const isFollowup = prev.technique.templateMode === 'followup';
      const nextNodule: LungNodule = {
        id: `nod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type,
        locationCode: '',
        seriesImage: '',
        longAxisMm: '',
        shortAxisMm: '',
        volumeMm3: '',
        shape: 'okragly',
        margins: 'gladkie',
        calcification: 'brak',
        dynamics: isFollowup ? 'stable' : 'baseline',
        solidLongAxisMm: '',
        solidShortAxisMm: '',
        solidVolumeMm3: '',
        solidCompDynamics: 'unchanged',
        solidCompPrevMm: '',
        ggnDoublingInYear: false,
        juxtaPosition: 'przy_szczelinie',
        juxtaFissureDetail: '',
        juxtaShape: 'soczewkowaty',
        benignFeature: 'zwapnienie_calkowite',
        benignFatHu: '',
        benignDiagnosis: 'ziarniniak',
        prevMeanMm: '',
        baselineMeanMm: '',
        intervalMonths: '',
        volumeChangePct: '',
        vdtDays: '',
        prevCategory: '',
        resolvedInflammatory: false,
        customNote: '',
      };
      return { ...prev, nodules: [...prev.nodules, nextNodule] };
    });
    setActiveStep(2);
    const labelMap: Record<NoduleType, string> = {
      solid: 'guzek lity',
      ggn: 'guzek GGN',
      part_solid: 'guzek częściowo lity',
      juxtapleural: 'guzek przyopłucnowy',
      benign: 'guzek łagodny',
    };
    showShortcutFeedback(`Dodano ${labelMap[type]} (Krok 2)`);
  }, [showShortcutFeedback]);

  // Sync Tailwind dark class & persist theme preference
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Persist catalog changes to localStorage
  useEffect(() => {
    saveCatalogToStorage(catalog);
  }, [catalog]);

  // Radiologist keyboard ergonomics: Alt+1..8, Alt+Arrows, Alt+N/G/P/J nodules, Alt+C copy, Alt+D dictation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeTab !== 'creator' || phraseModalOpen) return;
      if (e.key === 'Escape' && isLeftFullscreen) {
        e.preventDefault();
        setIsLeftFullscreen(false);
        return;
      }
      if (!e.altKey) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveStep((prev) => Math.min(8, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveStep((prev) => Math.max(1, prev - 1));
      } else if (/^[1-8]$/.test(e.key)) {
        e.preventDefault();
        setActiveStep(Number(e.key));
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        addQuickNoduleByType('solid');
      } else if (e.key.toLowerCase() === 'g') {
        e.preventDefault();
        addQuickNoduleByType('ggn');
      } else if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        addQuickNoduleByType('part_solid');
      } else if (e.key.toLowerCase() === 'j') {
        e.preventDefault();
        addQuickNoduleByType('juxtapleural');
      } else if (e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setDictationOpen((prev) => !prev);
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard
            .writeText(displayedReport)
            .then(() => showShortcutFeedback('Skopiowano opis do schowka (Alt+C)'))
            .catch(() => {});
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeTab,
    phraseModalOpen,
    isLeftFullscreen,
    addQuickNoduleByType,
    displayedReport,
    showShortcutFeedback,
  ]);

  // Count deviations per step for quiet inline step counters
  const stepDeviationCounts = useMemo(() => {
    const selectedBySec = (sec: CatalogItem['section']) =>
      catalog.filter((c) => c.section === sec && state.selectedCatalogIds.includes(c.id)).length;

    const s1 =
      (state.technique.templateMode === 'followup' ? 1 : 0) +
      (state.technique.quality !== 'good' ? 1 : 0) +
      (state.technique.missingPriorExams ? 1 : 0) +
      (state.technique.customNote.trim() ? 1 : 0);

    const s2 =
      state.nodules.length +
      state.cysts.length +
      state.inflammatory.length +
      (state.thinWalledCysts ? 1 : 0) +
      (state.emphysema !== 'none' ? 1 : 0) +
      selectedBySec('lungs') +
      (state.sectionNotes.lungs.trim() ? 1 : 0);

    const s3 =
      state.airways.length +
      (state.pleuralEffusion !== 'none' ? 1 : 0) +
      selectedBySec('airways_pleura') +
      (state.sectionNotes.airways_pleura.trim() ? 1 : 0);

    const s4 =
      (state.lymphNodes !== 'normal' ? 1 : 0) +
      (state.mediastinalMass ? 1 : 0) +
      (state.thyroid !== 'normal' ? 1 : 0) +
      selectedBySec('mediastinum') +
      (state.sectionNotes.mediastinum.trim() ? 1 : 0);

    const s5 =
      (state.cacGrade !== 'none' ? 1 : 0) +
      (state.pericardialEffusion !== 'none' ? 1 : 0) +
      (state.cardiomegaly ? 1 : 0) +
      (state.aortaDilation ? 1 : 0) +
      (state.pulmonaryTrunkDilation ? 1 : 0) +
      selectedBySec('heart_vessels') +
      (state.sectionNotes.heart_vessels.trim() ? 1 : 0);

    const s6 = selectedBySec('bones') + (state.sectionNotes.bones.trim() ? 1 : 0);

    const s7 =
      (state.liverLesion ? 1 : 0) +
      (state.adrenals !== 'normal' ? 1 : 0) +
      (state.renalLesion ? 1 : 0) +
      (state.aaa ? 1 : 0) +
      selectedBySec('abdomen') +
      (state.sectionNotes.abdomen.trim() ? 1 : 0);

    const s8 =
      evaluation.activeSFindings.length +
      (state.manualCategoryOverride ? 1 : 0) +
      (state.customRecommendation.trim() ? 1 : 0) +
      (state.customConclusionNote.trim() ? 1 : 0);

    return { 1: s1, 2: s2, 3: s3, 4: s4, 5: s5, 6: s6, 7: s7, 8: s8 } as Record<number, number>;
  }, [state, catalog, evaluation.activeSFindings.length]);

  const handleToggleCatalogItem = (id: string) => {
    setState((prev) => {
      const exists = prev.selectedCatalogIds.includes(id);
      return {
        ...prev,
        selectedCatalogIds: exists
          ? prev.selectedCatalogIds.filter((x) => x !== id)
          : [...prev.selectedCatalogIds, id],
      };
    });
  };

  const handleResetAllNormal = () => {
    setState(createInitialReportState());
    setManualText(null);
    setActiveStep(1);
  };

  const handleTechniqueChange = (patch: Partial<TechniqueState>) => {
    setState((prev) => {
      const nextTech = { ...prev.technique, ...patch };
      const prevDateChanged =
        patch.previousExamDate !== undefined &&
        patch.previousExamDate !== prev.technique.previousExamDate;
      const baseDateChanged =
        patch.baselineExamDate !== undefined &&
        patch.baselineExamDate !== prev.technique.baselineExamDate;

      if (!prevDateChanged && !baseDateChanged) {
        return { ...prev, technique: nextTech };
      }

      const intervalCalc = computeIntervalFromDate(nextTech.previousExamDate);
      const nextNodules = prev.nodules.map((n) =>
        recalculateNoduleMetrics(n, nextTech.previousExamDate, {
          syncInterval: prevDateChanged,
          autoDynamics: true,
          baselineExamDateIso: nextTech.baselineExamDate,
        })
      );
      const nextCysts = prevDateChanged
        ? prev.cysts.map((c) =>
            intervalCalc ? { ...c, intervalMonths: intervalCalc.monthsFormatted } : c
          )
        : prev.cysts;

      return {
        ...prev,
        technique: nextTech,
        nodules: nextNodules,
        cysts: nextCysts,
      };
    });
  };

  const handleImportPriorReports = (
    exams: PriorExamInput[]
  ): { ok: boolean; message?: string } => {
    const parsed = parseMultiplePriorReports(exams, catalog);
    if (!parsed.recognizedAnything) {
      return {
        ok: false,
        message:
          'Nie znaleziono we wklejonych opisach kategorii Lung-RADS ani guzków. Wklej pełną treść opisów wygenerowanych w tej aplikacji.',
      };
    }
    setState(parsed.nextState);
    setManualText(null);
    return { ok: true };
  };

  const handleApplyPreset = (preset: QuickCasePresetId) => {
    const fresh = createInitialReportState();
    if (preset === 'smoker_mild') {
      fresh.emphysema = 'mild';
      fresh.emphysemaDetail = 'środkowozrazikowa, głównie w płatach górnych';
      fresh.cacGrade = 'mild';
      showShortcutFeedback('Zastosowano preset: czyste płuca + rozedma łagodna + CAC 1');
    } else if (preset === 'smoker_mod_s') {
      fresh.emphysema = 'moderate';
      fresh.emphysemaDetail = 'środkowozrazikowa i okołoprzegrodowa';
      fresh.cacGrade = 'moderate';
      showShortcutFeedback('Zastosowano preset: rozedma umiarkowana + CAC 2 (Mod. S)');
    } else if (preset === 'followup_stable_12m') {
      fresh.technique.templateMode = 'followup';
      fresh.technique.followupType = 'annual';
      fresh.technique.annualRoundNumber = '2';
      fresh.technique.previousCategory = '1';
      showShortcutFeedback('Zastosowano preset: kontrola roczna stabilna (12 mies.)');
    }
    setState(fresh);
    setManualText(null);
  };

  const handleAppendDictatedNote = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setState((prev) => {
      if (activeStep === 1) {
        const cur = prev.technique.customNote.trim();
        return {
          ...prev,
          technique: { ...prev.technique, customNote: cur ? `${cur}; ${clean}` : clean },
        };
      }
      if (activeStep === 8) {
        const cur = prev.customConclusionNote.trim();
        return {
          ...prev,
          customConclusionNote: cur ? `${cur}; ${clean}` : clean,
        };
      }
      const stepToSection: Record<number, keyof SectionNotes> = {
        2: 'lungs',
        3: 'airways_pleura',
        4: 'mediastinum',
        5: 'heart_vessels',
        6: 'bones',
        7: 'abdomen',
      };
      const secKey = stepToSection[activeStep] || 'lungs';
      const cur = prev.sectionNotes[secKey].trim();
      return {
        ...prev,
        sectionNotes: {
          ...prev.sectionNotes,
          [secKey]: cur ? `${cur}; ${clean}` : clean,
        },
      };
    });
  };

  const currentStepMeta = STEPS[activeStep - 1];

  return (
    <div className="h-screen flex flex-col app-glass-canvas text-slate-900 dark:text-slate-100 overflow-hidden">
      {/* Top 3-zone Liquid Glass navigation bar */}
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenPhraseConfig={() => setPhraseModalOpen(true)}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      />

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'creator' && (
          <div className="h-full grid grid-cols-1 lg:grid-cols-2 overflow-hidden">
            {/* Left Half (50%) or Fullscreen: Step Navigator + Active Step Content */}
            <section
              className={
                isLeftFullscreen
                  ? 'fixed inset-0 z-40 app-glass-canvas flex flex-col min-h-0 overflow-hidden'
                  : 'h-full flex flex-col min-h-0 overflow-hidden'
              }
            >
              {/* 8-Step Horizontal Glass Step Bar + Compact Fullscreen Toggle */}
              <div className="shrink-0 glass-bar border-b px-3.5 py-2 flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1 flex-1 min-w-0">
                  {STEPS.map((step) => {
                    const isActive = activeStep === step.num;
                    const count = stepDeviationCounts[step.num] || 0;
                    return (
                      <button
                        key={step.num}
                        type="button"
                        onClick={() => setActiveStep(step.num)}
                        className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium transition-all flex items-center gap-1 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                          isActive
                            ? 'glass-btn-active font-semibold'
                            : 'glass-btn text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <span className="font-mono text-[10.5px] opacity-75">{step.num}.</span>
                        <span>{step.short}</span>
                        {count > 0 && (
                          <span className="font-mono text-[10px] font-semibold text-amber-600 dark:text-amber-300 tabular-nums">
                            ({count})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                  {isLeftFullscreen && (
                    <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold tabular-nums glass-subcard text-sky-700 dark:text-sky-300 whitespace-nowrap">
                      LR {evaluation.categoryDisplay}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsLeftFullscreen((prev) => !prev)}
                    title={
                      isLeftFullscreen
                        ? 'Zmniejsz panel klikalny (Esc)'
                        : 'Powiększ panel klikalny na cały ekran'
                    }
                    aria-label={
                      isLeftFullscreen
                        ? 'Zmniejsz panel klikalny (Esc)'
                        : 'Powiększ panel klikalny na cały ekran'
                    }
                    className={`glass-btn rounded-full text-sky-700 dark:text-sky-300 flex items-center justify-center gap-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      isLeftFullscreen ? 'px-2 py-1 text-[11px] font-medium' : 'p-1.5'
                    }`}
                  >
                    {isLeftFullscreen ? (
                      <>
                        <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Esc</span>
                      </>
                    ) : (
                      <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                    )}
                  </button>
                </div>
              </div>

              {/* Active Step Scrollable Workspace */}
              <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
                <div className="w-full space-y-5 pb-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-900/10 dark:border-sky-200/12 pb-3">
                    <h1 className="text-[16px] font-semibold text-slate-900 dark:text-slate-50">
                      {currentStepMeta.title}
                    </h1>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setDictationOpen((prev) => !prev)}
                        title="Otwórz pasek szybkiego dyktowania PL i komend guzkowych (Alt+D)"
                        className={`px-2.5 py-1 rounded-lg text-[11.5px] font-medium flex items-center gap-1.5 transition-all whitespace-nowrap ${
                          dictationOpen ? 'glass-btn-active' : 'glass-btn text-sky-700 dark:text-sky-300'
                        }`}
                      >
                        <Mic className="w-3 h-3 shrink-0" />
                        <span>Dyktowanie PL</span>
                      </button>
                      <span className="text-xs font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        Dział {activeStep} / 8
                      </span>
                    </div>
                  </div>

                  {shortcutFeedback && (
                    <div className="px-3 py-1.5 rounded-xl bg-emerald-500/12 border border-emerald-500/40 text-xs font-medium text-emerald-800 dark:text-emerald-200">
                      {shortcutFeedback}
                    </div>
                  )}

                  {dictationOpen && (
                    <VoiceDictationBar
                      isFollowup={state.technique.templateMode === 'followup'}
                      activeStep={activeStep}
                      onAddParsedNodule={(nodule) => {
                        setState((prev) => ({
                          ...prev,
                          nodules: [...prev.nodules, nodule],
                        }));
                        setActiveStep(2);
                      }}
                      onAppendNoteToCurrentStep={handleAppendDictatedNote}
                    />
                  )}

                  {activeStep === 1 && (
                    <Step1Technique
                      technique={state.technique}
                      priorImportSummary={state.priorImportSummary}
                      onChange={handleTechniqueChange}
                      onImportPriorReports={handleImportPriorReports}
                      onClearPriorImport={handleResetAllNormal}
                      onGoToLungsStep={() => setActiveStep(2)}
                      onApplyPreset={handleApplyPreset}
                    />
                  )}

                  {activeStep === 2 && (
                    <Step2Lungs
                      state={state}
                      evaluation={evaluation}
                      assessments={evaluation.entityAssessments}
                      catalog={catalog}
                      onChangeState={setState}
                      onToggleCatalogItem={handleToggleCatalogItem}
                      onUpdateCatalog={setCatalog}
                    />
                  )}

                  {activeStep === 3 && (
                    <Step3AirwaysPleura
                      state={state}
                      assessments={evaluation.entityAssessments}
                      catalog={catalog}
                      onChangeState={setState}
                      onToggleCatalogItem={handleToggleCatalogItem}
                      onUpdateCatalog={setCatalog}
                    />
                  )}

                  {activeStep === 4 && (
                    <Step4Mediastinum
                      state={state}
                      catalog={catalog}
                      onChangeState={setState}
                      onToggleCatalogItem={handleToggleCatalogItem}
                      onUpdateCatalog={setCatalog}
                    />
                  )}

                  {activeStep === 5 && (
                    <Step5HeartVessels
                      state={state}
                      catalog={catalog}
                      onChangeState={setState}
                      onToggleCatalogItem={handleToggleCatalogItem}
                      onUpdateCatalog={setCatalog}
                    />
                  )}

                  {activeStep === 6 && (
                    <Step6Bones
                      state={state}
                      catalog={catalog}
                      onChangeState={setState}
                      onToggleCatalogItem={handleToggleCatalogItem}
                      onUpdateCatalog={setCatalog}
                    />
                  )}

                  {activeStep === 7 && (
                    <Step7Abdomen
                      state={state}
                      catalog={catalog}
                      onChangeState={setState}
                      onToggleCatalogItem={handleToggleCatalogItem}
                      onUpdateCatalog={setCatalog}
                    />
                  )}

                  {activeStep === 8 && (
                    <Step8Conclusions
                      state={state}
                      evaluation={evaluation}
                      onChangeState={setState}
                    />
                  )}
                </div>
              </div>

              {/* Left Pane Step Navigation Footer */}
              <div className="shrink-0 glass-bar border-t px-5 py-2.5 flex items-center justify-between gap-4">
                <button
                  type="button"
                  disabled={activeStep === 1}
                  onClick={() => setActiveStep((s) => Math.max(1, s - 1))}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-medium glass-btn disabled:opacity-35 disabled:pointer-events-none flex items-center gap-1.5"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Poprzedni (Alt+←)</span>
                </button>

                <div className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                  {state.technique.templateMode === 'followup'
                    ? 'Tryb: Badanie kontrolne (Szablon 2)'
                    : 'Tryb: Badanie wyjściowe (Szablon 1)'}
                </div>

                <button
                  type="button"
                  disabled={activeStep === 8}
                  onClick={() => setActiveStep((s) => Math.min(8, s + 1))}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold glass-btn-active disabled:opacity-35 disabled:pointer-events-none flex items-center gap-1.5 transition-all"
                >
                  <span>Następny (Alt+→)</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>

            {/* Right Half (50%): Live Preview & Pre-RIS QA Validator */}
            <div className="h-full min-h-0 overflow-hidden">
              <ReportPreviewPane
                evaluation={evaluation}
                customRecommendation={state.customRecommendation}
                warnings={qaWarnings}
                reportText={displayedReport}
                isManuallyEdited={manualText !== null}
                onManualEdit={setManualText}
                onRestoreFromClicks={() => setManualText(null)}
                onResetAllNormal={handleResetAllNormal}
              />
            </div>
          </div>
        )}

        {activeTab === 'calculator' && <CalculatorTab />}
        {activeTab === 'infographic' && <InfographicTab />}
      </main>

      {/* Subtle Neutral Medical Footer */}
      <footer className="shrink-0 glass-bar border-t px-5 py-1.5 text-center text-[11px] text-slate-500 dark:text-slate-400">
        Narzędzie wspomagające raportowanie NDTK (ACR Lung-RADS v2022) · działanie 100% lokalne w
        przeglądarce · odpowiedzialność kliniczną ponosi lekarz opisujący.
      </footer>

      {/* JSON Phrase Config Modal */}
      <PhraseConfigModal
        isOpen={phraseModalOpen}
        onClose={() => setPhraseModalOpen(false)}
        catalog={catalog}
        onReplaceCatalog={(items) => {
          setCatalog(items);
          setState((prev) => ({
            ...prev,
            selectedCatalogIds: prev.selectedCatalogIds.filter((id) =>
              items.some((it) => it.id === id)
            ),
          }));
        }}
      />
    </div>
  );
}
