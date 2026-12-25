# 15: Releases schreiben: anlegen, ändern und veröffentlichen im Katalog

**What to build:** Ein Release lässt sich über Fenster, CLI und MCP anlegen und ändern, auch ohne Fenster; Veröffentlichen ist eine eigene Operation mit eigenen Regeln.

**Type:** task

**Blocked by:** agenten-zugriff/54, agenten-zugriff/44, workflow-board/68, 14

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 97, 107, 116, 146, 278

**Anforderungen:** A2, A4, A11, A23

Die Anforderungen sind die des Plans der Zielarchitektur, nicht die der Spec [Releases](../spec.md).

Einträge (2): `releases.create`, `releases.save` aus `src/shared/contract/releases.ts`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/c-releases.md), Gruppe RE-2. Präfix der Operationen: `releases.*` (E146). `releases.save` wird geteilt (E116, Regel 2; R3 der Einordnung): Felder und Umfang ändern bleibt `releases.save`, das Veröffentlichen wird `releases.publish` mit eigener Vorschau.

**Entschieden (R1, E281):** Ein Release veröffentlicht nur der Mensch im Fenster; ein Agent bereitet es vor und liest die Vorschau. Anlegen, Ändern, Umplanen, Absagen und das Abhaken eines Kriteriums gehen mit `control` (A11; R2 der Einordnung).

agenten-zugriff/44 steht als Blocker, weil es das Merkmal „nur der Mensch“ am Tor durchsetzt. Geteilte Dateien mit 14: `src/main/releases/`, `src/shared/contract/releases.ts`, `src/main/ipc/routes/releases.ts`; dazu `src/shared/releases/`.

## Abnahmekriterien

- [ ] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
- [ ] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
- [ ] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und ändert nur Dateien unter `<Basisordner>/releases/plan/` dieses Ordners. Der Aufrufer nennt eine Version oder einen Dateinamen, nie einen Pfad.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern; Test mit `../` und einem Trenner im Dateinamen · manual
- [ ] Jede schreibende Operation verlangt `control` im Ordner der Wirkung und antwortet mit einem geschlossenen Grund. Hat sich eine der Dateien seit dem Lesen geändert (`hash`), schreibt sie keine (`changed`). Bricht das Schreiben ab, nimmt sie Geschriebenes zurück; was sich nicht zurücknehmen ließ, nennt die Antwort (`written`).
  - Prüfung: critical · Test je Art von Aufrufer; Test mit zwei gleichzeitigen Schreibern; Test mit einem Abbruch nach der ersten von zwei Dateien, mit und ohne fremde Änderung dazwischen · manual
- [ ] `releases.create` legt eine neue Datei an, samt Ordner, und überschreibt nie (`exists`).
  - Prüfung: critical · Test mit vorhandener Version und mit fehlendem Ordner · manual
- [ ] `releases.save` veröffentlicht nicht: Status „veröffentlicht“, `release_date` und `shipped` weist es für jeden Aufrufer ab, ebenso `releases.preview`. An einem veröffentlichten Release ändert es nur Meldungen und Release Notes (`released`).
  - Prüfung: critical · Test je Feld und Art von Aufrufer; Test: die Datei bleibt Byte für Byte gleich · manual
- [ ] Was heute nur die Oberfläche hält, gilt für jeden Aufrufer, an einer Stelle (`changedRelease` in `src/shared/releases/write.ts`), durch die Vorschau, Speichern und Veröffentlichen gehen: An einem abgesagten Release ändert sich nur der Status, und nur zurück auf „geplant“ (D13); Name, Zieldatum, Umfang, Kriterien und Release Notes weist es ab (D15). Meldungen nimmt nur ein veröffentlichtes (D27).
  - Prüfung: critical · Unit-Test je Feld und Status; Test je Regel über die CLI, Vorschau und Speichern mit demselben Grund; die bestehenden Tests von `src/shared/releases/` laufen unverändert · manual
- [ ] Nur ein offenes Release (geplant oder in Arbeit) lässt sich veröffentlichen; ein abgesagtes oder veröffentlichtes weisen `releases.publish` und seine Vorschau mit einem geschlossenen Grund ab.
  - Prüfung: critical · Test je Status; die Datei bleibt Byte für Byte gleich · manual
- [ ] `releases.publish` nimmt das Release, das Datum und je offenem Ticket das Ziel oder „weglassen“. Der Kern rechnet `shipped` selbst aus dem Board (D5, D9); eine Liste vom Aufrufer nimmt er nicht. Nicht genannte offene Tickets weist er mit einem geschlossenen Grund ab, statt sie still wegzulassen. Er schreibt erst die Ziele, zuletzt das veröffentlichte Release. Ruft das Fenster, zählt der Kern dieselben Tickets wie heute der Dialog, auch solche, die nur in einem aktiven Worktree erledigt sind.
  - Prüfung: critical · Test: Ein nicht erledigtes Ticket kommt nie in `shipped`; Test mit einem Ziel, das schon veröffentlicht oder abgesagt ist; Test mit einem nicht genannten Ticket; Test mit offenem Fenster und einem Ticket, das nur im Worktree erledigt ist · manual
- [ ] Die Vorschau zum Veröffentlichen schreibt nichts und nennt die Diffs, `shipped` und die nicht erfüllten Freigabekriterien (D29; sie sperren nicht). Hat sich seitdem eine Release-Datei oder der Stand eines betroffenen Tickets geändert, antwortet `releases.publish` mit `changed` und schreibt nichts (D8).
  - Prüfung: critical · Test: Ein Ticket wird nach der Vorschau wieder geöffnet; Test: Eine Ziel-Datei ändert sich nach der Vorschau · manual
- [ ] `releases.publish` trägt das Merkmal „nur der Mensch“ (A23, E281); ein anderer Aufrufer bekommt auch mit `control` einen geschlossenen Grund und keine Zugriffsanfrage.
  - Prüfung: critical · Test je Art von Aufrufer; Kommentar im Ticket · manual
- [ ] Geht das Ziel in Minimaps Datenordner, gilt die Regel aus agenten-zugriff/65 (E278): Für jeden Aufrufer außer `owner` antwortet die Operation wie bei einem Ordner außerhalb der Umgebung und schreibt nichts.
  - Prüfung: critical · Regeltest aus agenten-zugriff/65: je Operation eine Zeile mit Probe; Vergleich des Datenordners vorher und nachher · manual
- [ ] Die Ansicht „Releases“ arbeitet unverändert: anlegen, einplanen, Seite bearbeiten, Kriterien, Release Notes, Meldungen und „Veröffentlichen …“.
  - Prüfung: standard · Bestehende Tests der Ansicht und die Journey `release-anlegen` laufen · manual

## Comments

- 2026-12-25: Der Nutzer hat R1 im Leitstand beantwortet (`release-veroeffentlichen`, Empfehlung angenommen): Nur er veröffentlicht, im Fenster. Entscheidung E281; das Kriterium zu `releases.publish` verweist darauf statt auf die offene Frage.
- 2026-12-25: Angelegt nach Pull Request #284 (Einordnung der Releases). Ohne Fenster kennt das Board keine Worktrees (Grenze aus workflow-board/67): Was die CLI als erledigt zählt, kann weniger sein als im Fenster. Die Vorschau nennt `shipped`, damit das nicht still geschieht.
