/** Texte: siehe ../index.ts. Abschnitt `files`: Explorer, Suche, Vorschau, Leseansicht. */
export const files = {
  explorer: {
    title: 'Explorer',
    collapseAll: 'Alle zuklappen',
    searchFile: 'Datei suchen',
    searchFileShortcut: (shortcut: string) => `Datei suchen (${shortcut})`,
    readingFolders: 'Ordner werden gelesen …',
    /** Hinweis unter einem aufgeklappten Ordner. */
    note: { unreadable: 'Ordner nicht lesbar', empty: 'Ordner ist leer' },
    link: 'Verweis',
    linkOutside: 'Verweis auf ein Ziel außerhalb des Ordners',
    linkBroken: 'Verweis ohne Ziel',
    /** Hinter dem Namen einer Datei, die schon in einem Feld steht (app-rahmen/39). */
    inField: 'im Feld',
    deleting: 'wird gelöscht …',
    inFieldHint: 'Steht schon in einem Feld. Klick macht dieses Feld aktiv.',
    noMention: 'Der Name lässt sich nicht ans Terminal übergeben.',
    /** Im Hinweis einer zurückgenommenen Zeile. */
    hidden: 'Versteckt: Der Name oder ein Ordner darüber beginnt mit einem Punkt.'
  },
  fileSearch: {
    label: 'Datei suchen',
    field: 'Dateiname oder Pfad',
    placeholder: 'Dateiname oder Pfad …',
    close: 'Dateisuche schließen',
    hits: 'Treffer',
    failed: 'Die Suche ist ausgefallen.',
    updating: 'Treffer werden aktualisiert …',
    reading: 'Dateien werden gelesen …',
    noMatch: 'Keine Datei passt.',
    unreadable: (count: number) =>
      count === 1
        ? 'Ein Ordner ist nicht lesbar. Seine Dateien fehlen in der Suche.'
        : `Nicht lesbare Ordner: ${count}. Ihre Dateien fehlen in der Suche.`,
    /** `shown`: die Zahl, nach der Sprache formatiert. */
    tooManyFiles: (count: number, shown = String(count)) =>
      `Der Ordner hat mehr als ${shown} ${count === 1 ? 'Datei' : 'Dateien'}. Die tiefsten fehlen in der Suche.`,
    firstHits: (count: number) => (count === 1 ? 'Erster Treffer' : `Erste ${count} Treffer`),
    fileCount: (count: number) => (count === 1 ? '1 Datei' : `${count} Dateien`),
    choose: 'wählen',
    open: 'öffnen',
    dismiss: 'schließen'
  },
  folderSearch: {
    field: 'Startordner',
    placeholder: 'Ordner suchen …',
    reading: 'Ordner werden gelesen …',
    hits: 'Passende Startordner',
    noMatch: 'Kein Ordner passt.',
    firstHits: (count: number) => (count === 1 ? 'Nur der erste Treffer.' : `Nur die ersten ${count} Treffer.`),
    tooManyFolders: 'Der Ordner hat zu viele Unterordner. Die tiefsten fehlen in der Suche.',
    wholeEnvironment: (name: string) => `${name} (ganzer Ordner)`
  },
  preview: {
    backTitle: 'Zurück zu den Sessions',
    back: '◀ Sessions',
    view: 'Ansicht',
    rendered: 'Gerendert',
    source: 'Quelltext',
    closePane: 'Feld schließen',
    more: 'Weitere Aktionen für die Datei',
    focusMode: 'Fokusmodus',
    readOnlyMarkdown: 'Nur lesen',
    limitedMarkdown: 'Nur lesen · Die Vorschau enthält die ersten 20 MiB.',
    previousPart: 'Voriger Abschnitt',
    nextPart: 'Nächster Abschnitt',
    partNumber: (page: number, total: number) => `Abschnitt ${page} von ${total}`,
    searchMarkdown: 'Geladenen Text durchsuchen',
    nextMatch: 'Nächster Treffer',
    noMatch: 'Kein Treffer',
    renderPart: 'Abschnitt darstellen',
    truncated: (size: string) =>
      `Die Datei ist groß. Hier steht nur der Anfang (${size}), und sie lässt sich nicht bearbeiten.`,
    openExternally: 'Im Standardprogramm öffnen',
    opening: 'Wird geöffnet …',
    openFailed: (error: string) => `Ließ sich nicht öffnen: ${error}`,
    content: 'Inhalt der Datei',
    reading: 'Datei wird gelesen …',
    rendering: 'Markdown wird dargestellt …',
    nothing: 'Keine Vorschau',
    imageTooLarge: (size: string) => `Das Bild ist größer als ${size}.`,
    missing: 'Diese Datei gibt es nicht (mehr).',
    outside: 'Der Verweis führt zu einem Ziel außerhalb des Ordners.',
    unreadable: 'Die Datei ließ sich nicht lesen.',
    imageBroken: 'Das Bild ließ sich nicht anzeigen.',
    frameTitle: (name: string) => `Gerenderte Seite ${name}`,
    htmlTooLarge: (size: string) => `Die Datei ist größer als ${size}.`,
    linkRequest: (address: string) => `Die Seite möchte ${address} öffnen.`,
    openInBrowser: 'Im Browser öffnen',
    dismissLink: 'Schließen'
  },
  /** Die Canvas-Ansicht (`components/canvas`). */
  canvas: {
    label: 'Canvas',
    loading: 'Canvas wird gelesen …',
    invalidAtStart: 'Diese Datei ist keine gültige Canvas. Hier steht der Quelltext.',
    tooLarge: 'Die Canvas ist zu groß für die Darstellung. Hier steht der Anfang des Quelltexts.',
    fileLoading: 'Wird gelesen …',
    noPreview: 'Keine Vorschau in der Canvas.',
    openFile: (name: string) => `${name} öffnen`,
    openLink: (host: string) => (host ? `${host} im Browser öffnen` : 'Im Browser öffnen'),
    imageBroken: 'Das Bild ließ sich nicht anzeigen.',
    edit: {
      toolbar: 'Canvas bearbeiten',
      addText: 'Text',
      addTextTitle: 'Textknoten anlegen (auch per Doppelklick auf die Fläche)',
      addFile: 'Datei',
      addFileTitle: 'Datei als Knoten einfügen',
      addLink: 'Link',
      addLinkTitle: 'Link als Knoten einfügen',
      addGroup: 'Gruppe',
      addGroupTitle: 'Gruppe anlegen',
      linkField: 'Adresse des Links',
      linkPlaceholder: 'https://…',
      linkConfirm: 'Einfügen',
      linkCancel: 'Abbrechen',
      linkInvalid: 'Nur Adressen mit http:// oder https:// sind möglich.',
      textField: 'Text des Knotens',
      styleBar: 'Stil der Auswahl',
      color: 'Farbe',
      noColor: 'Keine Farbe',
      colors: ['Rot', 'Orange', 'Gelb', 'Grün', 'Cyan', 'Violett'],
      shape: 'Form',
      border: 'Rahmen',
      align: 'Ausrichtung',
      path: 'Linie',
      arrow: 'Spitze',
      fromEnd: 'Anfang',
      toEnd: 'Ende',
      pathfinding: 'Wegfindung',
      groupLabel: 'Name der Gruppe',
      edgeLabel: 'Beschriftung der Kante',
      flip: 'Richtung umdrehen',
      remove: 'Löschen',
      ends: { none: 'Keine', arrow: 'Pfeil' },
      shapes: {
        rectangle: 'Rechteck',
        pill: 'Kapsel',
        diamond: 'Raute',
        parallelogram: 'Parallelogramm',
        circle: 'Kreis',
        'predefined-process': 'Vordefinierter Ablauf',
        document: 'Dokument',
        database: 'Datenbank'
      },
      borders: { solid: 'Durchgezogen', dashed: 'Gestrichelt', dotted: 'Gepunktet', invisible: 'Unsichtbar' },
      aligns: { left: 'Links', center: 'Mitte', right: 'Rechts' },
      paths: {
        solid: 'Durchgezogen',
        'long-dashed': 'Lang gestrichelt',
        'short-dashed': 'Kurz gestrichelt',
        dotted: 'Gepunktet'
      },
      arrows: {
        triangle: 'Dreieck',
        'triangle-outline': 'Dreieck, hohl',
        'thin-triangle': 'Dreieck, schmal',
        'halved-triangle': 'Halbes Dreieck',
        diamond: 'Raute',
        'diamond-outline': 'Raute, hohl',
        circle: 'Kreis',
        'circle-outline': 'Kreis, hohl',
        blunt: 'Stumpf'
      },
      pathfindings: { bezier: 'Kurve', direct: 'Gerade', square: 'Eckig', 'a-star': 'Eckig, umgehend' },
      overwritten: (what: string, more: number) =>
        `Änderung an „${what}“${more > 0 ? ` und ${more} weiteren` : ''} wurde von außen überschrieben.`,
      undoOverwritten: 'Rückgängig',
      dismiss: 'Schließen',
      invalid:
        'Die Datei ist von außen ungültig geworden. Die Ansicht bleibt stehen, gespeichert wird erst, wenn sie wieder gültig ist.',
      deleted: 'Die Datei wurde gelöscht oder umbenannt. Deine Änderungen bleiben hier stehen.',
      restore: 'Wiederherstellen',
      close: 'Schließen',
      saveFailed: (reason: string) => `Speichern gescheitert: ${reason}`,
      retry: 'Erneut versuchen',
      discard: 'Die Änderungen an der Canvas ließen sich nicht speichern. Änderungen verwerfen?'
    }
  },
  /** Bearbeiten in der Vorschau: Speichern, Änderungen von außen, Rückfragen. */
  /** Löschen im Explorer (dateien/24). */
  deleting: {
    question: (name: string) => `„${name}“ in den Papierkorb verschieben?`,
    questionMany: (count: number) => `${count} Einträge in den Papierkorb verschieben?`,
    more: (count: number) => `… und ${count} weitere`,
    toTrash: 'Aus dem Papierkorb lässt sich alles wiederherstellen.',
    open: (names: string) => `Offen in Minimap, die Ansicht schließt sich: ${names}`,
    unsaved: (names: string) => `Ungespeicherte Änderungen gehen verloren: ${names}`,
    /** Eigene Warnung für heikle Ordner an der Wurzel, nach dem Namen ohne Punkt. */
    warning: {
      git: '„.git“ enthält die ganze Versionsgeschichte des Ordners: Commits, Branches und alles, was noch nicht gepusht ist. Ohne ihn ist der Ordner kein Git-Repository mehr.',
      minimap: '„.minimap“ enthält, was Minimap für diesen Ordner gespeichert hat. Das geht verloren.'
    },
    delete: 'Löschen',
    deleteAnyway: 'Trotzdem löschen',
    cancel: 'Abbrechen',
    permanentQuestion: (count: number) =>
      count === 1
        ? 'Kein Papierkorb verfügbar. Endgültig löschen?'
        : `Kein Papierkorb verfügbar für ${count} Einträge. Endgültig löschen?`,
    permanentDetail: 'Endgültig Gelöschtes lässt sich nicht wiederherstellen.',
    deletePermanently: 'Endgültig löschen',
    failed: (count: number) =>
      count === 1 ? 'Ein Eintrag ließ sich nicht löschen.' : `${count} Einträge ließen sich nicht löschen.`,
    failedEntry: (path: string, reason: string) => `${path}: ${reason}`,
    refused: 'liegt außerhalb des Ordners'
  },
  writing: {
    toolbar: 'Formatleiste',
    options: 'Schreibhilfen',
    done: 'Fertig',
    actions: {
      h1: 'H1',
      h2: 'H2',
      h3: 'H3',
      h4: 'H4',
      h5: 'H5',
      h6: 'H6',
      bold: 'Fett',
      italic: 'Kursiv',
      strike: 'Durchgestrichen',
      link: 'Link',
      image: 'Bild',
      bullet: 'Liste',
      ordered: 'Nummerierung',
      task: 'Aufgabe',
      quote: 'Zitat',
      code: 'Code',
      fence: 'Codeblock',
      table: 'Tabelle'
    },
    blocks: {
      heading: 'Überschrift',
      title: 'Titel',
      text: 'Text',
      target: 'Ziel',
      alt: 'Bildbeschreibung',
      path: 'Pfad',
      language: 'Sprache',
      first: 'Spalte 1',
      second: 'Spalte 2',
      value: 'Wert',
      notice: 'Hinweis',
      rule: 'Trennlinie'
    },
    helpers: {
      slash: 'Blöcke mit / einfügen',
      lists: 'Listen fortsetzen',
      numbers: 'Nummerierung fortsetzen',
      tasks: 'Aufgaben fortsetzen',
      quotes: 'Zitate fortsetzen',
      fences: 'Codeblöcke schließen',
      indent: 'Einzüge übernehmen und mit Tab ändern',
      tables: 'Mit Tab durch Tabellen springen',
      urls: 'Eingefügte URL mit Auswahl verknüpfen',
      wrap: 'Auswahl beim Tippen umschließen'
    }
  },
  codeMirror: {
    search: 'Suchen',
    whitespace: 'Leerzeichen anzeigen',
    phrases: {
      Completions: 'Vorschläge',
      Find: 'Suchen',
      Replace: 'Ersetzen',
      next: 'Weiter',
      previous: 'Zurück',
      all: 'Alle',
      'match case': 'Groß-/Kleinschreibung',
      regexp: 'Regulärer Ausdruck',
      'by word': 'Ganzes Wort',
      replace: 'Ersetzen',
      'replace all': 'Alle ersetzen',
      close: 'Schließen',
      'current match': 'Aktueller Treffer',
      'on line': 'in Zeile',
      'Folded lines': 'Eingeklappte Zeilen',
      'Unfolded lines': 'Ausgeklappte Zeilen',
      to: 'bis',
      'folded code': 'Eingeklappter Code',
      unfold: 'Ausklappen',
      'Fold line': 'Zeile einklappen',
      'Unfold line': 'Zeile ausklappen'
    }
  },
  editing: {
    reviewTitle: 'Rückmeldung im Projekt speichern?',
    reviewGit:
      'Minimap legt Rückmeldungen unter .minimap/reviews/notes/ ab. Wer diese Dateien über Git teilt, gibt auch Kommentare und Textauszüge weiter. Die Originaldatei bleibt unverändert.',
    textArea: 'Text der Datei',
    unsavedMark: 'Ungespeicherte Änderungen',
    /** In der Kopfzeile des Feldes vor dem Pfad (app-rahmen/38). */
    savedWord: 'gespeichert',
    savingWord: 'speichert …',
    unsavedWord: 'ungespeichert',
    notice: {
      changed: 'Die Datei wurde außerhalb geändert.',
      missing: 'Die Datei wurde außerhalb gelöscht oder umbenannt. Speichern legt sie neu an.',
      unreadable: 'Die Datei wurde außerhalb geändert und ist kein bearbeitbarer Text mehr.'
    },
    reload: 'Neu laden',
    keepMine: 'Meine Fassung behalten',
    saveFailed: (reason: string) => `Das Speichern ist fehlgeschlagen: ${reason}`,
    unsaved: (name: string) => `„${name}“ hat ungespeicherte Änderungen.`,
    unsavedDetail: 'Speichern oder verwerfen?',
    changedOutside: (name: string) => `„${name}“ wurde außerhalb geändert.`,
    changedOutsideDetail: 'Speichern überschreibt die Änderungen von außen.',
    save: 'Speichern',
    discard: 'Verwerfen',
    overwrite: 'Überschreiben',
    cancel: 'Abbrechen'
  },
  /** Im HTML aus dem Arbeits-Thread der Vorschau (`preview/markdown.ts`). */
  draft: {
    available: 'Für diese Datei gibt es einen lokalen Entwurf.',
    restore: 'Entwurf wiederherstellen',
    discard: 'Lokalen Entwurf löschen',
    readOnly: 'Die Datei lässt sich gerade nicht bearbeiten. Der Entwurf bleibt gesichert.',
    busy: 'Lokale Sicherung pausiert. Vor dem Wiederherstellen die aktuellen Änderungen speichern.',
    unavailable: 'Die lokale Sicherung ist fehlgeschlagen. Die Datei lässt sich weiterhin von Hand speichern.',
    changed: 'Ein anderer Stand des Entwurfs liegt vor. Die Sicherung bleibt erhalten.',
    retry: 'Erneut versuchen'
  },
  sections: {
    fold: (title: string) => `Abschnitt „${title}“ umschalten`,
    hidden: (count: number) => `${count} Unterabschnitte verborgen`,
    actions: (title: string) => `Aktionen für „${title}“`,
    copy: 'Abschnitt als Markdown kopieren',
    link: 'Abschnittslink kopieren',
    source: 'Zum Quelltext',
    session: 'Zeilenverweis in Session einfügen',
    copied: 'Kopiert',
    failed: 'Kopieren fehlgeschlagen',
    inserted: 'Eingefügt',
    unavailable: 'Keine passende Session verfügbar',
    all: 'Alle einklappen',
    none: 'Alle ausklappen',
    level: 'Einklappen ab Ebene'
  },
  outline: {
    title: 'Gliederung',
    close: 'Gliederung schließen',
    path: 'Abschnittspfad',
    progress: 'Lesefortschritt',
    top: 'Zum Anfang',
    fold: (title: string) => `Unterabschnitte von „${title}“`
  },
  reader: {
    button: 'Aa',
    theme: 'Lesetheme',
    themes: { minimap: 'Minimap', light: 'Light', paper: 'Paper' },
    title: 'Lesedarstellung',
    font: 'Schrift',
    fonts: { sans: 'Sans · Inter', serif: 'Serif · Source Serif 4', mono: 'Mono · JetBrains Mono' },
    size: (pixels: number) => `Größe · ${pixels} px`,
    width: 'Lesebreite',
    widths: { narrow: 'Schmal', normal: 'Normal', full: 'Volle Breite' },
    leading: 'Zeilenabstand',
    spacings: {
      workspace: 'Workspace · 1,52',
      compact: 'Kompakt · 1,45',
      normal: 'Normal · 1,7',
      relaxed: 'Weit · 1,9'
    },
    metadata: 'Wortzahl und Lesezeit anzeigen',
    reset: 'Zurücksetzen',
    done: 'Fertig'
  },
  documentSplit: {
    sync: 'Scrollen koppeln',
    layout: 'Teilung anpassen',
    swap: 'Seiten tauschen',
    stack: 'Untereinander',
    beside: 'Nebeneinander',
    source: 'Quelle maximieren',
    reader: 'Vorschau maximieren',
    restore: 'Teilung zeigen',
    divider: 'Teilung mit Pfeiltasten ändern, mit Eingabe oder Doppelklick halbieren'
  },
  markdown: {
    editBlock: 'Absatz bearbeiten',
    modeLabel: 'Markdown öffnen in',
    doubleClick: 'Absatz mit Doppelklick bearbeiten',
    modes: { read: 'Lesen', split: 'Geteilt', source: 'Quelltext' },
    issues: 'Ungeklärte Wikilinks',
    ambiguous: 'Mehrere Treffer. Ziel auswählen.',
    incomplete: 'Die Dateiliste ist unvollständig.',
    createTitle: 'Leere Markdown-Datei anlegen?',
    create: 'Datei anlegen',
    createFailed: 'Datei konnte nicht angelegt werden.',
    openHere: 'Im Feld öffnen',
    openBeside: 'Daneben öffnen',
    openBackground: 'Daneben im Hintergrund öffnen',
    missingHeading: 'Überschrift nicht gefunden.',
    missingTarget: 'Das Ziel fehlt oder liegt außerhalb der Umgebung.',
    /** Überschrift der Eigenschaften aus dem Kopf (Frontmatter). */
    properties: 'Eigenschaften',
    rawYaml: 'YAML-Quelltext',
    unsupportedYaml: 'Dieser YAML-Kopf lässt sich nicht als Eigenschaften anzeigen. Hier steht der Quelltext.',
    emptyDocument: 'Diese Datei ist leer.',
    emptyHint: 'Im Quelltext kannst du mit dem Schreiben beginnen.',
    readingStats: (words: number, minutes: number) =>
      `${words} ${words === 1 ? 'Wort' : 'Wörter'} · ${minutes} Min. Lesezeit`,
    empty: 'Leer',
    image: (name: string) => `Bild: ${name}`,
    embedded: 'eingebettet',
    imageProblem: {
      missing: 'Datei nicht gefunden',
      'not-a-file': 'Keine Datei',
      outside: 'Ziel außerhalb der Umgebung oder gesperrt',
      'too-large': 'Bild zu groß oder Grenze für Bilder erreicht',
      type: 'Bildtyp nicht unterstützt oder unpassend',
      failed: 'Bild nicht lesbar',
      external: 'Externes Bild wartet auf Freigabe',
      base: 'Kein eindeutiger Dateipfad'
    },
    diagramFailed: (error: string) => `Diagramm nicht darstellbar: ${error}`
  },
  reading: {
    /** Der Ort, am Anfang des Bereichs über dem Verlauf. Kein Statuswort: „läuft“ ist ein Status. */
    place: {
      terminal: 'Im Terminal',
      desktop: 'In der Claude-Desktop-App',
      vscode: 'In VS Code'
    },
    /** Was die App hier kann, solange die Session woanders läuft. */
    readOnly: 'Du liest mit, schreiben geht nur dort.',
    howTakeOver: 'Wie übernehmen?',
    /** Um `<code>/bg</code>` herum. */
    takeOverBefore: 'Tippe im Terminal',
    takeOverAfter:
      'oder drücke dort bei leerer Eingabe ←. Danach erscheint die Session hier von selbst, als dieselbe Session.',
    /** Nach `<code>/bg</code>` im Knopf. */
    copy: 'kopieren',
    copied: 'Kopiert. Füge es im Terminal ein.',
    /** Am Ende des Verlaufs, nach dem Wort für *braucht dich*. */
    answerThere: 'Antworte dort, wo sie läuft.',
    toEnd: 'Zum Ende',
    /** Eine Zeile eingeklappter Werkzeug-Aufrufe. */
    tools: (count: number) => (count === 1 ? '1 Werkzeug' : `${count} Werkzeuge`),
    toolsSubagents: (count: number) => (count === 1 ? 'davon 1 Subagent' : `davon ${count} Subagents`),
    resumeFailed: (error: string) => `Fortsetzen nicht möglich: ${error}`,
    history: 'Verlauf',
    loadFailed: (error: string) => `Der Verlauf ließ sich nicht laden: ${error}`,
    loading: 'Verlauf wird geladen …',
    empty: 'Noch keine Nachrichten.',
    you: 'Du',
    claude: 'Claude',
    subagent: 'Subagent',
    tool: 'Werkzeug'
  }
}

export type FilesMessages = typeof files
