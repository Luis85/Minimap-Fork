---
stage: verify
---

# 266: Der Kopf steht ohne Trennlinie über dem Inhalt

**What to build:** Unter dem Titel im Kopf entfällt die Linie, in allen Ansichten der Handyseite.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-074 · Verwandt: 132 (Kopf nach dem Zielbild), 228 (Kopf weiter oben), 258 (Rahmen am Titel)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „der header title braucht keinen border bottom“

**Nutzen:** Kopf und Verlauf wirken wie eine Fläche, die Seite wird ruhiger.

## Befund

**Belegt** (nur gelesen): Die Linie ist `border-b border-default` in `ScreenTop.vue`. Diese Leiste nutzt jede Ansicht. Kopf und Inhalt haben denselben Hintergrund.

## Abnahmekriterien

- [x] Kein Kopf zeigt eine Linie unter dem Titel, weder in den Reitern noch in Chat, Pull Request und Einstellungen.
  - Prüfung: standard · Komponententest
- [ ] Rollt der Inhalt, endet er sauber an der Unterkante des Kopfs. Kein Text scheint unter Titel oder Knöpfen durch.
  - Prüfung: review · Bilder aus dem Browser, am iPhone · Nutzer
- [ ] Hinweise unter dem Kopf und die Reiter im Pull Request bleiben klar abgesetzt; ihre eigenen Linien bleiben.
  - Prüfung: review · Bilder aus dem Browser

## Comments

- 27.12.2026, Feedback: Annahme: Es gilt für alle Ansichten, nicht nur für den Chat, weil sie sich eine Leiste teilen.
- 27.12.2026, Projektleitung: Freigegeben, mit dem nächsten Push der Handyseite (150, 259).
- 27.12.2026, Umsetzung: **gebaut**, die CI steht aus. Die Linie ist in der gemeinsamen Leiste weg, damit in jeder Ansicht. Im Browser bei 390 und 320 px angesehen: Der Verlauf endet an der Unterkante des Kopfs, ein Hinweis darunter behält Fläche und Linie. Die Reiter im Pull Request behalten ihre Linie im Code, ein Bild davon habe ich nicht gemacht. Am iPhone offen.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft: noch kein Kriterium ganz belegt. Offen: 1: Der Test deckt Reiter und Chat ab, nicht Pull Request und Einstellungen. 3: Bild der Reiter. 2: iPhone.
- 28.12.2026, Umsetzung: Test erweitert (`PhoneApp.test.ts`): Auch Pull Request und Einstellungen haben unter dem Titel keine Linie (1). Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: Restpaket grün auf `5e255caf2c` (Lauf 52286597472) und in der App. Abgehakt: Kriterium 1. Der Rest braucht das iPhone oder VoiceOver.
