/**
 * Port „Wohin ein Pfad führt“ (agenten-zugriff/65): das aufgelöste Ziel eines Pfads mit den Kennungen der Ordner
 * darüber. An den Kennungen erkennt man denselben Ordner, gleich wie er geschrieben ist (Groß und Klein, Kurznamen,
 * Umlaute); so vergleicht das Dateisystem selbst. Umgesetzt in `adapters/node-files/real-places.ts`.
 */

export interface RealPlace {
  /** Der Pfad nach dem Auflösen aller Verweise; was es noch nicht gibt, steht so da, wie es genannt ist. */
  path: string
  /** Die Kennungen vom tiefsten vorhandenen Eintrag bis zur Wurzel; `undefined`, wo das Dateisystem keine gibt. */
  ids: readonly (string | undefined)[]
  /** So viele Namen am Ende von `path` gibt es noch nicht. */
  missing: number
  /** Gefragt war über den Griff eines offenen Ordners: Der genannte Pfad sagt nichts, es zählt nur `path`. */
  held?: true
}

export interface RealPlaces {
  /**
   * Wohin `path` führt, auch durch einen Verweis ins Leere. `follow: false` löst einen Verweis am Ende nicht auf.
   * `undefined`, wenn es sich nicht feststellen lässt (fehlende Rechte, Verweise im Kreis).
   */
  placeOf(path: string, options?: { follow?: boolean }): Promise<RealPlace | undefined>
  /** Die Namen der Verweise in `folder`, keine, wenn es ihn nicht gibt; `undefined`, wenn er sich nicht lesen lässt. */
  linksIn(folder: string): Promise<readonly string[] | undefined>
  /** Ist der Ordner selbst ein Checkout, etwa ein Worktree (`.git` darin)? `undefined`, wenn es sich nicht feststellen lässt. */
  isCheckout(folder: string): Promise<boolean | undefined>
  /**
   * Liegt in `folder` etwas, dessen Namen von oben auf `names` passen? Mit Wissen, das sich nicht lesen lässt, `true`:
   * Danach entscheidet sich, ob ein ganzer Ordner fort darf (agenten-zugriff/73).
   */
  holds(folder: string, names: readonly ((name: string) => boolean)[]): Promise<boolean>
  /**
   * Ist `folder` oder ein Ordner darin selbst ein Checkout, und liegt in ihm etwas, dessen Namen auf eine der Listen
   * passen? Folgt keinem Verweis; ist `folder` einer, nein. Was sich nicht lesen lässt, zählt wie bei `holds`.
   */
  checkoutHolds(folder: string, lists: readonly (readonly ((name: string) => boolean)[])[]): Promise<boolean>
}
