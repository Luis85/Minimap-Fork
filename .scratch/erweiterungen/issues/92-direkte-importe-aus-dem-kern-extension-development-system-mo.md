# 92: Direkte Importe aus dem Kern: extension-development, system-monitor, pull-requests und harness-details

**What to build:** Die Haupt-Teile von `extension-development`, `system-monitor`, `pull-requests`, `harness-details` importieren nichts mehr aus dem Kern: Was die Ausnahmeliste für sie noch nennt, geht über einen Host-Dienst, einen eigenen Port oder eine Operation (E140).

**Type:** task

**Blocked by:** 64, 65, 66, 67, 68, 73, 58, 76, 78, 81, 82

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 140

**Anforderungen:** A10

Kein Eintrag der Erlaubnisliste. Für alle vier gilt, was die Erhebung allgemein nennt: `publish`, `broadcaster`, `WindowPart`, `environmentPathIn`. Offene Frage: Den Umfang zeigt erst die Ausnahmeliste; ist er mehr als eine Session, wird das Ticket je Erweiterung geteilt. E137 nennt keinen Dienst für das Senden an Fenster (`page/publish`, `page/connection-scope`, `routes/window`). Empfehlung: Was an Fenster geht, wird ein Ereignis des Katalogs oder ein eigenes Ereignis der Erweiterung, kein zwölfter Dienst.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Die Ausnahmeliste aus 64 hat für `extension-development`, `system-monitor`, `pull-requests`, `harness-details` keinen Eintrag mehr; jeder frühere Import geht über den Weg, den die Liste als Ziel nennt.
  - Prüfung: standard · Lauf des Regeltests mit der kürzeren Liste · manual
- [ ] Braucht ein Import einen Dienst, den E137 nicht nennt, wird er nicht gebaut: Er steht mit Grund unter `## Comments`, und das Ticket bleibt dafür offen.
  - Prüfung: review · Kommentar im Ticket · manual
- [ ] Die Probe „Entfernen“ läuft für `extension-development`, `system-monitor`, `pull-requests`, `harness-details`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
