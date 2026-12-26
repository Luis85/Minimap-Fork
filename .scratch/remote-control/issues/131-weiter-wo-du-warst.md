---
stage: verify
---

# 131: Am Haus steht „Weiter, wo du warst“

**What to build:** Über den Projekten führt eine Zeile mit einem Tipp zurück zur letzten Arbeit.

**Type:** task

**Blocked by:** –

**Status:** ready-for-agent

Plan: [Zielbild](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/README.md), Frage 5 · Ansicht H1

**Nutzen:** Die Projektauswahl (208) ist jetzt der Anfang jeder Sitzung. Ohne die Zeile braucht der Weg zurück in den letzten Chat mehrere Tipps.

## Hinweise zum Bau

- Heute merkt sich die Seite den Weg im `sessionStorage` (`src/renderer/src/phone/place-store.ts`), also nur für den offenen Tab. Für die Zeile muss die letzte Stelle einen Neustart der installierten App überstehen.
- Unabhängig von Nuxt UI; vor 132 baubar.

## Abnahmekriterien

- [ ] Nach einem Neustart der installierten App nennt die Zeile den zuletzt geöffneten Chat, Pull Request oder die Unterhaltung mit Titel und Projekt und öffnet sie mit einem Tipp, im richtigen Projekt.
  - Prüfung: standard · Komponententest · manual
- [x] Gibt es die Stelle nicht mehr oder ist ihr Projekt nicht geöffnet, fehlt die Zeile oder nennt den Grund; sie führt nie ins Leere.
  - Prüfung: standard · Komponententest
- [x] Beim ersten Öffnen und nach dem Abmelden steht keine Zeile da, und am Gerät ist nichts mehr davon gespeichert.
  - Prüfung: critical · Unit-Test
- [x] „Zurück“ führt von dort über die Liste ins Haus.
  - Prüfung: standard · Komponententest

## Comments

- 26.12.2026, Projektleitung: Aus dem Zielbild geschnitten, das der Nutzer am selben Tag angenommen hat (#386).
- 26.12.2026, Umsetzung: Gebaut. Am Gerät stehen nur Art, Kennung, Titel und Projekt der letzten Stelle, neben dem Zugang; mit ihm verschwinden sie. Ob es die Stelle noch gibt, sagt die Liste vom Rechner: Bis sie da ist, steht die Zeile gesperrt da, damit darunter nichts springt. Gibt es die Stelle nicht mehr oder ist ihr Projekt zu, fehlt die Zeile. Der Tipp wählt das Projekt und führt über die Liste hinein. Nach einem Agenten, einer Mindmap oder einem angefangenen neuen Chat führt die Zeile zum zuletzt geöffneten Chat, Pull Request oder zur Unterhaltung davor.
- 26.12.2026, Umsetzung: `Entwurf grün` für `9f9bc9b4c9` ([Lauf 51996508063](https://github.com/MichaelKayos/Minimap/actions/runs/51996508063)), mit den betroffenen E2E-Tests. In der Prüfspalte. Offen: Neustart der installierten App am iPhone; der Komponententest dazu ist grün.
