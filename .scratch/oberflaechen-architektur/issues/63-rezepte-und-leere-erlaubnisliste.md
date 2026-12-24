# 63: Rezepte nachführen, die Erlaubnisliste ist leer

**What to build:** Die Rezepte beschreiben nur noch den Weg über die Erweiterung, `docs/architecture.md` beschreibt den Rahmen als Hülle, und die Erlaubnisliste aus Stufe 0 ist leer.

**Type:** task

**Blocked by:** 07, 62, 64, 65, 66, 72

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 7 · Entscheidungen 1, 4, 67

**Anforderungen:** A1, A2, A12

## Abnahmekriterien

- [ ] Die Erlaubnisliste aus Ticket 17 ist leer und entfällt; ein Import aus dem Rahmen in einen Bereich lässt `npm run check` scheitern.
  - Prüfung: standard · Probe-Import in einem Wegwerf-Commit ist rot · manual
- [ ] `docs/howto/ansicht-im-hauptbereich.md` und `docs/howto/neue-kern-erweiterung.md` beschreiben für Seite, Feld, Ribbon-Bereich und Statuswort nur noch den Weg über die Erweiterung.
  - Prüfung: standard · Kein Schritt nennt mehr `MainPages.vue` oder `frame/pages.ts` als Ort zum Eintragen · manual
- [ ] `docs/architecture.md` beschreibt Regionen, Ansichtsregister, die drei Klassen und das Werkzeug je Regel als Ist-Stand; der Abschnitt „Zielarchitektur“ nennt, was davon erreicht ist.
  - Prüfung: standard · Text gegen A1, A2 und A13 abgeglichen · manual
- [ ] `npm run probe:remove` besteht für jede feste Kern-Erweiterung ohne Ausnahme (Entscheidung 67).
  - Prüfung: standard · Der Job „Probe Entfernen“ am Pull Request ist grün · test
- [ ] Die Tabelle „Ziel“ des Plans trägt die Endwerte.
  - Prüfung: standard · Plan nachgeführt · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
