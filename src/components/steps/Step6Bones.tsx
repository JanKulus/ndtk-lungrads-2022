import { CatalogItem, ReportState } from '../../types/ndtk';
import { CatalogPicker } from '../CatalogPicker';

interface Step6BonesProps {
  state: ReportState;
  catalog: CatalogItem[];
  onChangeState: (updater: (prev: ReportState) => ReportState) => void;
  onToggleCatalogItem: (id: string) => void;
  onUpdateCatalog: (updater: (prev: CatalogItem[]) => CatalogItem[]) => void;
}

export function Step6Bones({
  state,
  catalog,
  onChangeState,
  onToggleCatalogItem,
  onUpdateCatalog,
}: Step6BonesProps) {
  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl glass-card text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        Punkt <strong className="text-slate-900 dark:text-slate-100">5. Układ kostny i ściana klatki piersiowej</strong> jest domyślnie zawsze
        obecny w opisie (nawet przy braku odchyleń) i pojawia się{' '}
        <strong className="text-slate-900 dark:text-slate-100">zawsze przed punktem 6. Zmiany poniżej przepony</strong>. W razie potrzeby możesz to
        zmienić w kroku 8.
      </div>

      <CatalogPicker
        section="bones"
        title="Układ kostny i ściana klatki piersiowej — katalog zmian"
        catalog={catalog}
        selectedIds={state.selectedCatalogIds}
        onToggleItem={onToggleCatalogItem}
        onUpdateCatalog={onUpdateCatalog}
        noteValue={state.sectionNotes.bones}
        onNoteChange={(val) =>
          onChangeState((prev) => ({
            ...prev,
            sectionNotes: { ...prev.sectionNotes, bones: val },
          }))
        }
        notePlaceholder="np. na poziomie Th8 (wplecie się w złamanie kompresyjne lub naczyniaka)"
      />
    </div>
  );
}
