import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CalculatorTab } from './components/CalculatorTab';
import { InfographicTab } from './components/InfographicTab';
import { PhraseConfigModal } from './components/PhraseConfigModal';
import { ReportPreviewPane } from './components/ReportPreviewPane';
import { Step1Technique } from './components/steps/Step1Technique';
import { Step2Lungs } from './components/steps/Step2Lungs';
import { Step3AirwaysPleura } from './components/steps/Step3AirwaysPleura';
import { Step4Mediastinum } from './components/steps/Step4Mediastinum';
import { Step5HeartVessels } from './components/steps/Step5HeartVessels';
import { Step6Bones } from './components/steps/Step6Bones';
import { Step7Abdomen } from './components/steps/Step7Abdomen';
import { Step8Conclusions } from './components/steps/Step8Conclusions';
import { TopBar } from './components/TopBar';
import { loadCatalogFromStorage, saveCatalogToStorage } from './data/defaultCatalog';
import { createInitialReportState, evaluateReport } from './engine/lungRads2022';
import { generatePlainTextReport } from './engine/reportGenerator';
import { validateReportPreRis } from './engine/validator';
import { CatalogItem, MainTab, ReportState } from './types/ndtk';

const STEPS = [
  { num: 1, short: 'Technika', title: '1. Technika i porównanie' },
  { num: 2, short: 'Płuca (I, II / T / Z)', title: '2. Płuca — guzki (I, II…), torbiele (T), zmiany zapalne (Z) i miąższ' },
  { num: 3, short: 'Oskrzela i opłucna', title: '3. Drzewo oskrzelowe (Moduł D) i opłucna' },
  { num: 4, short: 'Śródpiersie', title: '4. Śródpiersie, węzły chłonne, przełyk i tarczyca' },
  { num: 5, short: 'Serce i naczynia', title: '5. Serce, osierdzie, naczynia wieńcowe i duże naczynia' },
  { num: 6, short: 'Kościec', title: '6. Układ kostny i ściana klatki piersiowej' },
  { num: 7, short: 'Poniżej przepony', title: '7. Zmiany poniżej przepony — górne piętro jamy brzusznej' },
  { num: 8, short: 'Wnioski SIMP', title: '8. Wnioski SIMP / Modyfikator S' },
] as const;

export default function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('creator');
  const [activeStep, setActiveStep] = useState<number>(1);
  const [state, setState] = useState<ReportState>(() => createInitialReportState());
  const [catalog, setCatalog] = useState<CatalogItem[]>(() => loadCatalogFromStorage());
  const [manualText, setManualText] = useState<string | null>(null);
  const [phraseModalOpen, setPhraseModalOpen] = useState(false);

  // Persist catalog changes to localStorage
  useEffect(() => {
    saveCatalogToStorage(catalog);
  }, [catalog]);

  // Radiologist keyboard ergonomics: Alt + ArrowLeft / ArrowRight switches steps
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeTab !== 'creator' || phraseModalOpen) return;
      if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveStep((prev) => Math.min(8, prev + 1));
      } else if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveStep((prev) => Math.max(1, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, phraseModalOpen]);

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

  const currentStepMeta = STEPS[activeStep - 1];

  return (
    <div className="h-screen flex flex-col bg-[#0B0F17] text-[#E2E8F0] overflow-hidden">
      {/* Top 3-zone navigation bar */}
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenPhraseConfig={() => setPhraseModalOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'creator' && (
          <div className="h-full grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            {/* Left 7/12: Step Navigator + Active Step Content */}
            <section className="lg:col-span-7 h-full flex flex-col min-h-0 overflow-hidden">
              {/* 8-Step Horizontal Step Bar */}
              <div className="shrink-0 bg-[#0D131F] border-b border-[#202B3F] px-4 py-2.5 overflow-x-auto">
                <div className="flex items-center gap-1.5 min-w-max">
                  {STEPS.map((step) => {
                    const isActive = activeStep === step.num;
                    const count = stepDeviationCounts[step.num] || 0;
                    return (
                      <button
                        key={step.num}
                        type="button"
                        onClick={() => setActiveStep(step.num)}
                        className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                          isActive
                            ? 'bg-[#1A2942] text-sky-200 border border-sky-500/70'
                            : 'bg-[#111724] hover:bg-[#172033] text-slate-400 hover:text-slate-200 border border-[#202C42]'
                        }`}
                      >
                        <span className="font-mono text-[11px] opacity-75">{step.num}.</span>
                        <span>{step.short}</span>
                        {count > 0 && (
                          <span className="font-mono text-[10px] text-amber-300 tabular-nums">
                            ({count})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Step Scrollable Workspace */}
              <div className="flex-1 overflow-y-auto p-5">
                <div className="max-w-4xl mx-auto space-y-5 pb-6">
                  <div className="flex items-baseline justify-between gap-4 border-b border-[#1E293D] pb-3">
                    <h1 className="text-[16px] font-semibold text-slate-100">
                      {currentStepMeta.title}
                    </h1>
                    <span className="text-xs font-mono text-slate-500 whitespace-nowrap shrink-0">
                      Dział {activeStep} / 8 · Alt+←/→
                    </span>
                  </div>

                  {activeStep === 1 && (
                    <Step1Technique
                      technique={state.technique}
                      onChange={(patch) =>
                        setState((prev) => ({
                          ...prev,
                          technique: { ...prev.technique, ...patch },
                        }))
                      }
                    />
                  )}

                  {activeStep === 2 && (
                    <Step2Lungs
                      state={state}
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
              <div className="shrink-0 bg-[#0D131F] border-t border-[#202B3F] px-5 py-2.5 flex items-center justify-between gap-4">
                <button
                  type="button"
                  disabled={activeStep === 1}
                  onClick={() => setActiveStep((s) => Math.max(1, s - 1))}
                  className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-[#141D2E] hover:bg-[#1B273D] disabled:opacity-35 disabled:pointer-events-none border border-[#263550] text-slate-200 flex items-center gap-1.5 transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Poprzedni (Alt+←)</span>
                </button>

                <div className="text-xs text-slate-400 hidden sm:block">
                  {state.technique.templateMode === 'followup'
                    ? 'Tryb: Badanie kontrolne (Szablon 2)'
                    : 'Tryb: Badanie wyjściowe (Szablon 1)'}
                </div>

                <button
                  type="button"
                  disabled={activeStep === 8}
                  onClick={() => setActiveStep((s) => Math.min(8, s + 1))}
                  className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-[#182944] hover:bg-[#203658] disabled:opacity-35 disabled:pointer-events-none border border-sky-500/60 text-sky-200 flex items-center gap-1.5 transition-colors"
                >
                  <span>Następny (Alt+→)</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>

            {/* Right 5/12: Live Preview & Pre-RIS QA Validator */}
            <div className="lg:col-span-5 h-full min-h-0 overflow-hidden">
              <ReportPreviewPane
                evaluation={evaluation}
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
      <footer className="shrink-0 bg-[#090D15] border-t border-[#1C2538] px-5 py-1.5 text-center text-[11px] text-slate-500">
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
