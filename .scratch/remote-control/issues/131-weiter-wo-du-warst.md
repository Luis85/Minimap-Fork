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
- [ ] Gibt es die Stelle nicht mehr oder ist ihr Projekt nicht geöffnet, fehlt die Zeile oder nennt den Grund; sie führt nie ins Leere.
  - Prüfung: standard · Komponententest
- [ ] Beim ersten Öffnen und nach dem Abmelden steht keine Zeile da, und am Gerät ist nichts mehr davon gespeichert.
  - Prüfung: critical · Unit-Test
- [ ] „Zurück“ führt von dort über die Liste ins Haus.
  - Prüfung: standard · Komponententest

## Comments

- 26.12.2026, Projektleitung: Aus dem Zielbild geschnitten, das der Nutzer am selben Tag angenommen hat (#386).
