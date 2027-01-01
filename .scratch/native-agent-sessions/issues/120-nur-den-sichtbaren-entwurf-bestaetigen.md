# 120: „Bestätigen“ kann den falschen Entwurf eines Arbeitsstands übernehmen

**What to build:** Ein Klick auf „Bestätigen“ kann spätere Eingaben oder einen inzwischen übernommenen anderen Entwurf bestätigen.

**Type:** bug

**Status:** ready-for-agent

**Blocked by:** 118

**Entscheidung:** E362

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · [Paket 02](../../architecture/pakete/02-offene-fehler.md)

## Was passiert

Ein Klick auf „Bestätigen“ kann spätere Eingaben oder einen inzwischen übernommenen anderen Entwurf bestätigen.

## Was passieren sollte

Mit „Bestätigen“ übernimmt Minimap genau die Fassung, die der Nutzer beim Klick gesehen hat. Spätere Eingaben bleiben als Entwurf offen. Verwirft oder ersetzt der Nutzer den Entwurf vor dem Absenden, entfällt der Auftrag.

## Schritte zum Nachstellen

1. Im Editor eines Arbeitsstands einen Eintrag ändern. Die automatische Sicherung des Entwurfs A ist noch unterwegs.
2. Auf „Bestätigen“ klicken. Die Antwort der Sicherung steht noch aus.
3. A verwerfen und aus „Weitere Entwürfe“ B übernehmen. Dann trifft die Antwort ein.

Auf `144f46ff5b` liest `commit` in `src/renderer/src/stores/work-context-drafts.ts` erst nach `await settled(id)`, welcher Entwurf offen ist. Der Klick für A kann so B bestätigen. Auch beim Abgleich eines Vorgangs ohne Antwort kann die anschließende Bestätigung spätere Eingaben einschließen.

## Abnahmekriterien

- [ ] Der Klick im Editor gilt der gezeigten Fassung. Auch nach verzögerter Sicherung gelangen nur die zu diesem Zeitpunkt sichtbaren Änderungen und der gezeigte Titel in den bestätigten Inhalt.
  - Prüfung: critical · Komponententest und Store mit SQLite · manual
- [ ] Nach dem Klick eingegebener Text bleibt offen und ist nach dem Sichern und erneuten Öffnen vorhanden. Das gilt auch beim Bearbeiten eines gerade angelegten Eintrags.
  - Prüfung: critical · Store mit SQLite und neuem Fensterzustand · manual
- [ ] Verwerfen oder Übernehmen eines anderen Entwurfs vor dem Absenden verhindert die alte Bestätigung. Sie ändert und löscht auch keine neuere gesicherte Fassung.
  - Prüfung: critical · zwei Fensterzustände mit gemeinsamem SQLite-Bestand und verzögerter Antwort · manual
- [ ] Ein Vorgang mit offenem Ausgang wird weiterhin mit derselben ID abgeglichen. Der Folgeauftrag übernimmt höchstens die beim Klick sichtbare Fassung. Auch ein zweiter Klick und vertauschte Antworten nehmen nichts Bestätigtes zurück.
  - Prüfung: critical · Wiederholungen, Gegenprobe mit späterer Eingabe und Tests aus 105 und 118 · manual

## Comments

- 28.12.2026, Codex 2. Die Leitung hat die Behebung für Paket 02 vor der Arbeit am App-Rahmen beauftragt. Speicherung, Berechtigungen und IPC-Vertrag bleiben bestehen.
- 01.01.2027, Product Manager: Laut [#415](https://github.com/MichaelKayos/Minimap/pull/415) seit dem 29.12.2026 in `main`. Die Kriterien sind noch nicht mit Belegen abgehakt.
