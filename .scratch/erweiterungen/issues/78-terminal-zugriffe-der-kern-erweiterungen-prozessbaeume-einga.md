# 78: Terminal-Zugriffe der Kern-Erweiterungen: Prozessbäume, Eingabe und Leasing

**What to build:** Drei Kern-Erweiterungen erreichen Terminals heute über `core.terminals`: `system-monitor` liest Prozessbäume und findet Fenster und Feld für „Zeigen“, `design-studio` tippt einen Verweis in die Eingabe einer laufenden Session, `inbox` leiht eine Session für Hintergrundarbeit und trennt ihr Terminal. Diese Zugriffe gehen danach über Wege, die E92 und E117 zulassen.

**Type:** task

**Blocked by:** agenten-zugriff/48, sessions/69, sessions/71, sessions/77, sessions/79

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 92, 117, 127, 137

**Anforderungen:** A10, A24

Einträge, die dieses Ticket entfernt (3 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `system-monitor`: `terminals`; `design-studio`: `terminals`; `inbox`: `terminals`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Offene Frage: Die Tabelle nennt als Ziel Operationen des Bereichs Terminal. Nach E92 schreibt keine Operation in ein Terminal, nach E117 bleiben alle 17 Einträge von Terminal und Shell beim Fenster, und für das Leasing nennt der Plan kein Ticket. Empfehlung: Prozessbaum, Fenster und Feld als lesende Felder des Session-Registers; Leasing als Schreibreservierung der Sessions (A24); Tippen als Operation, die das Tor nur annimmt, wenn der Aufruf der Erweiterung aus einem Aufruf der Art `owner` stammt.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] `system-monitor` liest Prozessbäume und den Ort eines Terminals ohne `core.terminals`.
  - Prüfung: standard · Test des Monitors ohne das Glied · manual
- [ ] `design-studio` tippt nur auf einen Aufruf aus dem Fenster in eine Terminal-Session (E92, E127); die Tippsperre gilt weiter.
  - Prüfung: critical · Test je Art von Aufrufer; Test der Tippsperre · manual
- [ ] `inbox` leiht eine Session für Hintergrundarbeit, ohne dass zwei Prozesse in sie schreiben (A24).
  - Prüfung: critical · Test mit einer Session, an der ein Terminal hängt · manual
- [ ] Die 3 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `system-monitor`, `design-studio`, `inbox`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
