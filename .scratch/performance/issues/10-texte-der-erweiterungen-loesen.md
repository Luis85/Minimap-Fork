# 10: Texte der Kern-Erweiterungen aus ihren Daten lösen

**What to build:** Wer die Liste der Kern-Erweiterungen liest, etwa für Befehle und Kürzel, lädt ihre Texte nicht mehr mit. Die Texte stehen je Erweiterung in einer eigenen Datei und in einer eigenen Liste.

**Type:** task

**Status:** needs-triage

Plan: [Einstieg der Oberfläche verkleinern](../specs/einstieg-verkleinern.md) · Entscheidungen 1

**Anforderungen:** A1, A7

Vorbereitung für 11: Allein verkleinert dieses Ticket den Einstieg noch nicht, weil der Kern-Katalog dieselben Texte lädt.

## Entwurf

- Vorbild ist `src/shared/plugins/contracts.ts`: Dort steht der Vertrag schon getrennt, damit die Oberfläche die Schemas nicht vor dem ersten Bild lädt.
- Je Erweiterung `src/shared/plugins/<id>/messages.ts`, dazu die Liste `src/shared/plugins/messages.ts`. `de/index.ts` und `en/index.ts` lesen sie von dort.
- Nutzer-Erweiterungen behalten `messages`; ihre Texte kommen aus dem Manifest.
- `src/renderer/src/extensions/core-entries.ts` liest Namen in beiden Sprachen aus der neuen Liste.
- `scripts/quality/plugin-removal.json` und das Rezept `docs/howto/neue-kern-erweiterung.md` nachführen.

## Abnahmekriterien

- [ ] `src/shared/plugins/index.ts` erreicht über statische Importe kein Modul unter `src/shared/i18n/de/` oder `en/`
  - Prüfung: standard · Test über die Importe · tests/unit/shared/plugins/
- [ ] Namen, Befehle und Einstellungen aller Kern-Erweiterungen erscheinen in beiden Sprachen wie vorher
  - Prüfung: standard · bestehende Tests des Registers und der Liste der Erweiterungen · tests/unit/shared/plugins/
- [ ] Ein Textname, den zwei Erweiterungen oder eine Erweiterung und der Kern tragen, scheitert weiter
  - Prüfung: standard · bestehende Tests zu `withPlugins` und `merged` · tests/unit/shared/plugins/
- [ ] Eine Kern-Erweiterung lässt sich weiter entfernen
  - Prüfung: review · `npm run probe:remove -- canvas` · manual

## Comments
