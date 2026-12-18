/** Austauschfassung eines Arbeitsstands als Markdown (M15, Ticket 67; D15, D26, D29). */
export const workContextExchange = {
  tab: 'Markdown',
  heading: 'Austauschfassung',
  target: 'Arbeitskopie',
  noTarget: 'Keine Arbeitskopie zugeordnet',
  /** Pflichthinweis vor dem Export (D29). */
  readable: 'Dateien im Repository können auch andere Personen und Prozesse lesen.',
  sections: 'Abschnitte',
  derivations: 'Ableitungen',
  withheld: (privateCount: number, notExported: number) =>
    `Ausgeschlossen · ${privateCount} privat · ${notExported} ohne Exportfreigabe`,
  refused: (count: number) => (count === 1 ? '1 Ableitung gesperrt' : `${count} Ableitungen gesperrt`),
  check: 'Export prüfen',
  write: 'Datei schreiben',
  cancel: 'Abbrechen',
  differences: (count: number) => (count === 1 ? '1 Unterschied' : `${count} Unterschiede`),
  states: { new: 'Neue Datei', update: 'Änderungen', same: 'Unverändert', protected: 'Geschützt' },
  causes: {
    foreign: 'Fremde Datei · erst abgleichen',
    changed: 'Außerhalb geändert · erst abgleichen',
    uncertain: 'Ausgang ungewiss · erst abgleichen',
    link: 'Ziel ist ein Verweis'
  },
  changes: { added: 'Neu', changed: 'Geändert', same: 'Unverändert', removed: 'Wird entfernt' },
  title: 'Titel',
  hidden: 'Inhalt verborgen',
  unnamed: 'Nicht mehr freigegeben',
  technicalId: 'Technische Kennung',
  file: 'Datei',
  next: 'Neu',
  outcomes: {
    written: (path: string) => `Geschrieben · ${path}`,
    uncertain: 'Ausgang ungewiss · erneut prüfen',
    failed: 'Nicht geschrieben',
    stopped: {
      target: 'Abgebrochen · Ziel geändert',
      file: 'Abgebrochen · Datei geändert',
      content: 'Abgebrochen · Inhalt oder Rechte geändert',
      protected: 'Abgebrochen · Datei geschützt'
    }
  }
}
