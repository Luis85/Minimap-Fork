# 219: Der untere Rand des Chats bewegt den Verlauf nur einmal

**What to build:** Senden, Tastatur und Hinweise ändern den Platz des Verlaufs in einer Bewegung statt in mehreren Sprüngen.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-021 · Verwandt: 56 (Freigaben ohne Springen), 74 (Rahmen), 79, 202 (Tastatur einklappen), 212, 217, 218, 134

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidung 45

## Anlass

Zweiter Teil der Durchsicht, um die der Nutzer am 26.12.2026 bat (Zitat in 218).

**Nutzen:** Nach dem Tippen landet der Blick sofort dort, wo die Antwort beginnt.

## Befund

**Belegt** (Code gelesen, nicht am Gerät gemessen):

1. **Senden bewegt den Verlauf mehrfach.** Die Nachricht erscheint, das Eingabefeld wird eine Zeile, die Tastatur geht zu, die Navigation kommt zurück; danach folgt der Wechsel der Statuszeile (217). Jede Änderung der Höhe rollt sofort hart ans Ende (`resized` in `use-chat-scroll.ts`).
2. **Schließen wird nicht vorausgesehen.** Beim Öffnen der Tastatur macht die Seite vorab Platz, beim Schließen wartet sie auf die Meldung von Safari oder 350 ms (`use-visible-area.ts`).
3. **Hinweise schieben den Verlauf hoch.** „Chat beginnt“, Fehlerhinweise, die Leisten für Entwurf, Übergabe und Pull Request und „Nächste Session“ kommen einzeln über dem Eingabefeld dazu und verschwinden wieder (`SessionView.vue`, `SessionDock.vue`).
4. **Das Eingabefeld wächst beim Antippen** um die Zeile mit Auswahl und Knöpfen, im Lauf manchmal zusätzlich um „Entwurf für danach“ (`ComposeDock.vue`).
5. **Scheitert das Senden,** kehrt der Text zurück: Das Feld wächst wieder, die Nachricht verschwindet, und ein Hinweis kommt dazu, alles auf einmal.

**Vermutet:** Auf dem iPhone fällt 2 am stärksten auf, weil Safari die neue Höhe erst spät meldet. Das zeigt nur ein Film am Gerät.

## Abnahmekriterien

- [ ] Ein Film vom iPhone zeigt Senden mit offener Tastatur vorher und nachher. Die Stufen der Bewegung stehen in den Comments.
  - Prüfung: review · Film am Gerät · Nutzer
- [ ] Nach „Senden“ bewegt sich der Verlauf in einem Zug zu seiner endgültigen Lage; danach steht er still, bis neuer Inhalt kommt.
  - Prüfung: standard · Film · manual
- [ ] Bewegungen folgen „Bewegung reduzieren“: Dann wechselt die Lage einmal, ohne Übergang.
  - Prüfung: standard · Komponententest
- [ ] Vorübergehende Hinweise verschieben den Verlauf nicht, verdecken aber weder die letzte Zeile dauerhaft noch einen Knopf. Fehler bleiben stehen, bis man sie schließt.
  - Prüfung: standard · Test im Browser bei 390 und 320 px · manual
- [ ] Am unteren Rand taucht nie ein Knopf dort auf, wo eben noch ein anderer war, ohne den vorhandenen Schutz vor Doppeltipps.
  - Prüfung: critical · Komponententest
- [ ] Scheitert das Senden, stehen Text, Anhänge und Grund da; die Tastatur öffnet sich nicht von selbst.
  - Prüfung: standard · vorhandene Tests aus 202
- [ ] Wer weiter oben liest, behält seine Zeile bei allen diesen Wechseln.
  - Prüfung: standard · Test im Browser

## Comments

- 26.12.2026, Feedback: Vorschlag: nach 217 und 218, zusammen mit 134 oder kurz davor, weil 134 das Eingabefeld neu baut. Umfang nach dem Film noch einmal prüfen.
