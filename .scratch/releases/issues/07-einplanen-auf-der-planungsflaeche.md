# 07: Einplanen auf der Planungsfläche

**What to build:** Links neben den Bahnen steht der Backlog als Baum aus Epics, Features und Tickets; eine Karte auf eine Bahn ziehen oder über ihr Menü einplanen ändert den Umfang, Züge sammeln sich, und „n Änderungen · Speichern …“ schreibt alle betroffenen Release-Dateien nach einem Diff.

Plan: [Releases](../spec.md) · Entscheidungen D3, D8, D10, D14, D15, D16; Festlegungen 2, 8, 15. Clickdummy: `BacklogBaum.vue`, `PlanungsFlaeche.vue`, `UmfangKarte.vue`, `planung.ts` (Zustände `#planung`, `#ziehen`, `#aenderungen`, `#diff`).

**Anforderungen:** A2, A3, A5

**Type:** task

**Blocked by:** 04

**Status:** ready-for-agent

Teilt Store, Katalog, `PlanungsFlaeche` und `UmfangKarte` mit 04, 08 und 09.

Einstieg: Karten des Backlogs aus `src/shared/workflow/backlog.ts` und `epics.ts`; Ziehen im Backlog heute mit `composables/use-list-order.ts`, auf dem Board mit `use-board-drag.ts`; die reine Logik der Züge aus `planung.ts` zieht nach `src/shared/` um.

## Abnahmekriterien

- [ ] Der Backlog zeigt Epics, Features und Tickets des Ordners als Baum, mit Fortschritt oder Stand als Wort. Eine eingeplante Zeile nennt die Version ihres offenen Releases, bei mehreren die kleinste und die Zahl („0.1.0 +1“); der Filter „nicht eingeplant“ zeigt nur, was in keinem offenen Release steht (Festlegung 15).
  - Prüfung: standard · Komponententests mit eingeplantem Epic, Feature, Ticket, einem Ticket in zwei Releases und dem Filter · manual
- [ ] Eine Karte aus dem Backlog auf eine Bahn ziehen nimmt sie als `epic`, `feature` oder `ticket` in den Umfang dieses Releases; dasselbe geht ohne Ziehen über das Menü ⋯ der Zeile („Einplanen in <Version>“), auch mit Tastatur und auf Touch (D14).
  - Prüfung: standard · Komponententests für Ziehen und für das Menü, je Art des Eintrags · manual
- [ ] Eine Karte von einer Bahn auf eine andere ziehen verschiebt sie; „Auch in <Version> einplanen“ im Menü lässt sie in beiden; „Aus dem Release nehmen“ oder zurück in den Backlog ziehen nimmt sie aus dem Umfang (D15, D10).
  - Prüfung: standard · Unit-Tests der Änderung für Verschieben, Auch-Einplanen und Herausnehmen · manual
- [ ] Ein Eintrag, der schon im Ziel steht, erscheint dort nicht doppelt; veröffentlichte, abgesagte und ungültige Releases sind kein Ziel (D15, Festlegung 2).
  - Prüfung: standard · Unit-Test ohne zweiten Eintrag; Komponententest ohne Ziel für ein ungültiges Release · manual
- [ ] Züge schreiben nicht: Die Fläche zeigt den geplanten Stand und „n Änderungen“; „Verwerfen“ stellt den gelesenen Stand wieder her (D16).
  - Prüfung: standard · Komponententest: nach drei Zügen kein Aufruf zum Schreiben, nach „Verwerfen“ der gelesene Stand · manual
- [ ] „Speichern …“ zeigt einen Diff je betroffener Release-Datei und schreibt erst nach dem Klick, alle über das Schreiben mehrerer Dateien aus 03 (Festlegung 8).
  - Prüfung: review · Komponententest mit zwei betroffenen Releases sieht beide Diffs und einen Aufruf mit beiden Dateien · manual
- [ ] Meldet der Hauptprozess `changed`, ist keine Datei geschrieben, die Züge bleiben erhalten und beziehen sich auf den neuen Stand; ein Zug, den der neue Stand schon enthält oder dessen Karte es nicht mehr gibt, fällt weg (D8).
  - Prüfung: review · Komponententest mit Fake, der `changed` und einen neuen Stand liefert · manual
- [ ] Die Journey aus 04 plant ein Feature über das Menü in ein Release, speichert und sieht den Fortschritt als Wort an der Bahn.
  - Prüfung: standard · Journey läuft mit `--affected` grün · manual
- [ ] Texte nur aus dem Katalog `src/shared/i18n/de/` und `src/shared/i18n/en/`, keine Erklärtexte; Status immer auch als Wort.
  - Prüfung: standard · Katalogtests bestehen, beide Sprachen ohne Lücke · manual
- [ ] Ziehen, Menü und Diff sind in der echten App gegen den Clickdummy geprüft (`docs/howto/live-pruefung.md`).
  - Prüfung: review · Screenshots von Fläche und Diff bei 1280 und 1030 px unter `## Comments` · manual
- [ ] `npm run check:fast`, `npm run quality:change` und die CI des Pull Requests sind grün.
  - Prüfung: standard · grüner CI-Lauf des Commits unter `## Comments` · manual

## Comments

- 2026-12-24 · Geschnitten nach Runde 1 des Clickdummys (D14 bis D28); vom Nutzer zum Bau freigegeben („Alles Baubare“).
