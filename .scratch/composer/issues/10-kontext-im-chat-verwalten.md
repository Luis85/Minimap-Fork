# 10: Kontext im Chat sehen und aufräumen

**What to build:** Eine Reihe über dem Feld zeigt, was am Chat hängt. Jeder Knopf öffnet direkt darüber genau seine Art, mit allem, was sich damit tun lässt.

**Type:** task

**Blocked by:** 07, 09

**Status:** needs-triage

Plan: [Ein Composer, ein Verlauf](../specs/ein-composer.md)

Füllstand, Verdichten und Fortsetzen gibt es schon; hier bekommen sie einen gemeinsamen Platz.

## Abnahmekriterien

- [ ] Die Reihe zeigt Änderungen, Verknüpftes, Dateien, Zweige und Kontext, als Zeichen mit Anzahl und nur, was es gibt; der Kontext ist ein Ring und steht immer zuerst. Das Wort steht im Tooltip und für Vorleser.
  - Prüfung: standard · Komponententest
- [ ] Ein Klick öffnet direkt über der Reihe das Feld dieser Art. Der Knopf bleibt markiert, auch für Vorleser; ein anderer wechselt, derselbe und Esc schließen, und der Fokus kehrt zum Knopf zurück.
  - Prüfung: critical · Komponententest
- [ ] Jeder Eintrag lässt sich öffnen und noch einmal mitgeben, Verknüpftes auch lösen.
  - Prüfung: standard · Komponententest
- [ ] Unter „Änderungen“ lässt sich eine Lieferung erstellen; danach steht sie in der Reihe.
  - Prüfung: critical · Komponententest
- [ ] „Kontext“ zeigt den Füllstand, den der Anbieter meldet, mit „Platz schaffen“ und „In neuem Chat fortsetzen“. Meldet er keinen, steht keiner da. Der Kreis im Kopf am Handy und die Anzeige im Composer am Rechner sind entfernt.
  - Prüfung: critical · Komponententest
- [ ] Am Handy schließt das Schreiben ein offenes Feld der Reihe, am Rechner bleibt es offen.
  - Prüfung: standard · Komponententest

## Comments
