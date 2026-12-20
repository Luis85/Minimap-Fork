---
references:
  - .scratch/app-rahmen/specs/tabs.md
  - docs/adr/0040-tabs-im-hauptbereich.md
---

# 95: Tabs je Ordner merken

**What to build:** Minimap merkt sich je Ordner alle Tabs mit Reihenfolge, vorderem Tab, Inhalt und Anordnung und stellt sie nach dem Neustart wieder her, ohne etwas zu starten. Ein alter Eintrag in `layouts.json` liest sich als ein unbenannter Workspace-Tab.

**Type:** task

**Blocked by:** 93, 94

**Status:** ready-for-agent

## Ausgangslage

Plan: Entscheidungen 7, 17. Heute `layouts.json` (`src/main/windows/layout-store.ts`, Vertrag `src/shared/contract/stored-layout.ts`, Renderer `stores/layout-memory.ts`), gedrosselt 500 ms, atomar über `AppData`. Neuer versionierter Eintrag mit Valibot-Schema; ungültige Teile fallen auf Vorgaben zurück. Gespeicherte Workspace-Tabs verweisen auf ihre ID in `workspace-library.json`, statt die Anordnung doppelt zu halten.

## Abnahmekriterien

- [ ] Nach dem Neustart stehen dieselben Tabs in derselben Reihenfolge, derselbe vordere Tab, je Workspace-Tab dieselbe Anordnung und dasselbe aktive Feld
  - Prüfung: standard · E2E mit Neustart · manual
- [ ] Nichts startet: keine Session, keine Shell; beendete Sessions stehen als Leseansicht; Fehlendes fällt weg, ein leerer Tab mit
  - Prüfung: standard · Unit-Test des Auflösens, E2E · manual
- [ ] Ein alter `layouts.json`-Eintrag (Version 1, mit `durable` und `fixed`) lädt als ein unbenannter Workspace-Tab; ein kaputter oder unbekannter Eintrag wird ohne Meldung ignoriert; eine ältere App-Version liest den neuen Stand ohne Absturz
  - Prüfung: review · Unit-Tests des Vertrags mit Altdaten und Rückweg · manual
- [ ] Mit zwei Fenstern eines Ordners gilt der Stand des zuletzt geschlossenen; Schreibfehler behalten den letzten gültigen Stand (wie app-rahmen/55)
  - Prüfung: review · Unit-Test mit falschem `AppData` · manual
- [ ] `npm run check:fast`, betroffene E2E und `npm run quality:change` grün; CI grün
  - Prüfung: standard · CI grün auf dem Commit · manual

## Comments
- 2026-12-20: Übergabe an den Autopilot.
