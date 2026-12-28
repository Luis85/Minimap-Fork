/**
 * Der Ansichts-Vertrag (oberflaechen-architektur/21 bis 23, Plan „App-Rahmen als reine Hülle“): was der Renderer-Teil
 * einer Erweiterung je Ansicht gibt (`ViewPart`, dazu gehört die Rückfrage vor dem Verlassen), was `ViewHost.vue` einer
 * gezeigten Ansicht gibt (`ViewProps`) und an ihr ruft (`ViewExposed`). Die Daten stehen ohne Vue in
 * `src/shared/plugins/define.ts` (`PluginView`). Komponenten stehen hier als `object`, wie in `plugins/define.ts`: Ein
 * reines Modul importiert den Typ `Component` nicht. Die übrigen Felder des Plans kommen mit dem Ticket, das sie zuerst
 * braucht (schmale API: 25).
 */
import type * as v from 'valibot'
import type { ViewRegion } from '../../../shared/extension-api/api'
import type { PluginView } from '../../../shared/plugins/define'

/** Die Angaben einer Ansicht, wie ihr Schema sie liefert; ohne Schema keine. */
export type ViewParams<V extends PluginView> = V extends { readonly params: infer S extends v.GenericSchema }
  ? v.InferOutput<S>
  : Record<never, never>

/** Der Teil einer Ansicht im Fenster (`unstable`). Er liest Stores, keine Composables. */
export interface ViewPart<P = unknown> {
  /** Lädt ihre Komponente (`() => import(…)`), erst wenn eine Region sie zeigt. */
  readonly load: () => Promise<{ default: object }>
  /**
   * Ob sie diese Angaben zeigt; Pflicht für alle ohne `files`, die sich einen gemerkten Namen teilen
   * (`registerViews`). Sie bekommt die Angaben geprüft; was ihr Schema ablehnt, nimmt sie nie.
   */
  takes?(params: P): boolean
  /**
   * Wie dieser Inhalt heißt, etwa im Tab; gilt auch für einen, den gerade niemand zeichnet. Ohne sie, oder wenn sie
   * wirft, gilt `title` aus den Daten.
   */
  describe?(params: P): ViewFacts
  /**
   * Was von ihr lebt, auch ohne Platz (geparkt), mit den Angaben, wie ihr Schema sie gab; ein anderes `build` baut neu.
   * Nur mit `keep: 'mounted'`, und mit `moves` Pflicht.
   */
  kept?(): readonly { readonly params: P; readonly build?: number }[]
  /**
   * Hält dieser Inhalt Ungespeichertes, oder schreibt er gerade noch? Sie fragt und sichert nichts und gilt auch für
   * einen Inhalt, den niemand zeichnet: verdeckt, noch nicht geladen oder ausgefallen und abgebaut. Darum liegt ein
   * Entwurf im Store, nicht in der Komponente. Ein Wurf zählt als Ja. Nur zusammen mit `leave`.
   */
  unsaved?(params: P): boolean
  /**
   * Die Rückfrage vor dem Verlassen (Entscheidung 103), einmal für alle `contents` dieser Ansicht, die gehen und
   * `unsaved` sind; ohne `unsaved` für alle. Ein Wechsel des Tabs fragt nie. Was sie von selbst sichert, sichert sie
   * hier still und fragt nur, wenn das scheitert (Entscheidung 119). Was der Nutzer wählt, wirkt hier noch nicht: Es
   * steht in der Antwort und läuft erst, wenn alle Antworten feststehen (Entscheidung 113).
   *
   * Ob ein Inhalt geht, rechnet der Rahmen je Ansicht nach allen Angaben (Sessions in Feldern nach ihrer ID), nicht nach
   * `identity`: Zeigt eine andere Ansicht denselben Inhalt weiter, wird trotzdem gefragt. Das fragt zu viel, nie zu wenig;
   * lebt der Entwurf dort weiter, antwortet sie ohne Frage mit einem leeren `finish`.
   *
   * Die Antwort nennt je Inhalt genau eine Entscheidung, in derselben Folge; bei `window` dürfen weitere folgen, für
   * Entwürfe ohne offenen Inhalt. `'stay'`, ein Wurf und eine andere Zahl halten alles an.
   *
   * Sie wartet nie auf `navigate` und kommt immer zu einem Ende: Der Rahmen beantwortet eine Rückfrage nach der anderen,
   * und hängt eine, warten alle weiteren. Darum fragt sie über den gemeinsamen Dialog, nie in ihrer Komponente: Die
   * steht vielleicht nicht. Wer `leave` hat, meldet im selben Commit seine alten Wächter ab (`guardPage`,
   * `addLeaveCheck`), sonst fragt er doppelt; die eines Feldes (`registerLeaveGuard`, offene Dateien) übergeht der
   * Rahmen selbst.
   */
  leave?(contents: readonly P[], why: LeaveReason, hold: LeaveHold): Promise<readonly LeaveDecision[] | 'stay'>
}

/** Warum ein Inhalt geht. */
export type LeaveReason =
  /** Sein Feld oder Tab schließt. */
  | { readonly kind: 'close' }
  /** Der Nutzer schaltet die Erweiterung ab (Entscheidung 125). */
  | { readonly kind: 'extension-off' }
  /** Ein anderer Workspace kommt in den Tab, auch über Zurück und Vor. */
  | { readonly kind: 'workspace' }
  /**
   * Das Fenster schließt oder die App endet; unterscheiden lässt sich das hier nicht. Gefragt wird jede Ansicht mit
   * `leave`, auch ohne offenen Inhalt (`contents` leer).
   */
  | { readonly kind: 'window' }
  /** Eine Seite weicht im selben Tab einem anderen Ziel. */
  | { readonly kind: 'replace'; readonly next: ViewTarget }

/**
 * Eine Entscheidung beim Verlassen, deren Wirkung wartet, bis alle Antworten feststehen. Leer: Alles ist gesichert.
 * Danach darf der Inhalt nicht mehr `unsaved` sein, sonst bleibt alles offen. Nur „Verwerfen“ ist davon frei: ein
 * `finish` ohne `save`, notfalls ein leeres, oder beim Fenster `drafts` mit mindestens einem Eintrag. Mit `save` wird
 * immer nachgeprüft, vor dem ersten `finish`.
 */
export interface LeaveDecision {
  /** Sichert; `false` oder ein Wurf: Alles bleibt offen, und nichts wird verworfen. */
  save?: () => Promise<boolean>
  /**
   * Etwa Verwerfen; läuft nach jedem `save`, unmittelbar vor dem Wechsel. Bei `window` verwirft sie nichts endgültig:
   * Das Fenster kann danach noch offen bleiben, etwa weil ein anderes das Beenden abbricht.
   */
  finish?: () => void
  /** Nur bei `window`: Sicherungen, die mit dem Ende des Fensters wegfallen. */
  drafts?: readonly LeaveDraft[]
}

/** Die Sicherung einer Markdown-Datei auf der Platte: ihr Pfad relativ zur Umgebung und ihre Fassung. */
export interface LeaveDraft {
  readonly path: string
  readonly revision: string
}

/** Was eine Ansicht dem Rahmen melden kann, solange `leave` läuft und danach. */
export interface LeaveHold {
  /** Beim Abschalten endet mit der Runde auch eine gerade sichtbare Rückfrage dieser Ansicht. */
  readonly signal?: AbortSignal
  /**
   * Eine Rückfrage steht, oder stilles Sichern dauert länger. Bei `window` fragt das System dann nicht dazwischen; das
   * gilt auch für ein Fenster, das auf die Rückfrage eines anderen Anlasses wartet. Ohne diese Meldung fragt nach zehn
   * Sekunden das System.
   */
  asking(): void
  /**
   * Die Antwort gilt nicht mehr, etwa nach einer neuen Eingabe: Es bleibt alles offen. Nach „Verwerfen“ ist das der
   * einzige Weg, eine neue Eingabe zu melden, denn `unsaved` sagt dabei die ganze Zeit ja. Bei `window` gilt es, bis
   * das Fenster zu ist, sonst bis `finish` läuft. Bei `extension-off` schaltet der Hauptprozess erst danach ab, und
   * zurücknehmen lässt es sich nicht mehr: Sagt `unsaved` dann wieder ja, bleibt das Feld offen.
   */
  revoke(): void
}

/** Was der Rahmen über einen Inhalt weiß. */
interface ViewFacts {
  readonly title: string
  /** Der Inhalt braucht dich, mit dem Grund als Text: Der Tab zeigt das Wort, Name und Tooltip nennen den Grund. */
  readonly attention?: string
}

/** Wohin eine Ansicht den Rahmen schickt: Typ-ID und Angaben, nie eine Komponente. */
export interface ViewTarget {
  readonly view: string
  readonly params?: object
}

/** Wo die Ansicht steht. */
export interface ViewPlace {
  /** `nested`: Eine andere Ansicht nimmt sie auf. Fokus und Esc gehen dann über die äußere. */
  readonly region: ViewRegion | 'nested'
  /** Die Hülle des Platzes, etwa das Feld samt Kopfzeile. */
  readonly shell: HTMLElement
  /** Ihr Platz hat die Tastatur. */
  readonly active: boolean
}

/** Was eine Ansicht vom Rahmen wünschen kann. Sie importiert dafür keinen Store. */
export interface FrameApi {
  /**
   * Zeigt ein Ziel, ein Eintrag im Verlauf; `false`: Es ging nicht, und nichts hat sich geändert. Bisher nur Seiten
   * ohne Angaben (oberflaechen-architektur/27).
   */
  navigate(target: ViewTarget): Promise<boolean>
  /** Sagt einen Satz für Bildschirmleser an. */
  announce(text: string): void
}

/** Die Props jeder gezeigten Ansicht. Will sie schließen, meldet sie das Ereignis `close`. */
export interface ViewProps<P = unknown> {
  /** Die Angaben, geprüft und ergänzt von ihrem Schema. */
  readonly params: P
  /** Montiert, aber gerade nicht zu sehen, auch weil die Ansicht darum es nicht ist oder `KeepAlive` sie weglegte. */
  readonly hidden: boolean
  /** Steht erst nach dem ersten Einhängen fest; ohne Platz `undefined`. */
  readonly place: ViewPlace | undefined
  readonly frame: FrameApi
}

/** Was der Rahmen an einer Ansicht ruft (`defineExpose`), alles wahlweise. */
export interface ViewExposed {
  /**
   * Nimmt den Fokus, nach dem Zeigen und wenn ihn nach einem Dialog niemand mehr hat; `false`: Sie hat keine Stelle
   * dafür, und er geht an die Hülle.
   */
  focus?(): boolean
  /**
   * Holt den Fokus nach einem Dialog, der Suche oder der Auswahl vom Auslöser zurück; `false`: Er bleibt dort. Ohne sie
   * bleibt er immer beim Auslöser (A6). Nur für eine Ansicht, in der danach gleich weitergetippt wird, wie im Terminal.
   * Eine eigene Methode statt einer Angabe neben `focus`: Das Terminal entscheidet je Fall (`focusStep`), einem Knopf
   * außerhalb nimmt es ihn, der Kopfzeile seines Feldes nicht.
   */
  refocus?(): boolean
  /** `true`: Die Ansicht hat Esc verbraucht; sonst entscheidet der Rahmen. */
  escape?(): boolean
}

/** Warum eine Ansicht nicht zu sehen ist (Entscheidung 106). */
export type ViewFailure =
  /** Ihr Code ließ sich nicht laden. */
  | 'load-failed'
  /** Sie warf beim Aufbau oder beim Zeichnen. */
  | 'render-failed'
  /** Niemand meldet die Typ-ID an. */
  | 'unknown-type'
  /** Ihr Schema lehnt die Angaben ab. */
  | 'invalid-params'
