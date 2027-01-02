# 09: Ein Verlauf für beide Geräte

**What to build:** Rechner und Handy zeigen den Verlauf mit derselben Komponente und denselben Worten.

**Type:** task

**Blocked by:** 05

**Status:** needs-triage

Plan: [Ein Composer, ein Verlauf](../specs/ein-composer.md)

Heute stehen `NativeTranscript.vue` und `ChatHistory.vue` nebeneinander, mit zwei Zeilenmodellen. Wer sie zusammenführt, entscheidet der Architekt zuerst.

## Abnahmekriterien

- [ ] Ein Zeilenmodell deckt beide Quellen ab; die zweite Verlaufskomponente ist gelöscht.
  - Prüfung: review · Durchsicht
- [ ] Was heute nur ein Gerät zeigt, bleibt dort erhalten: Belegsprünge, Inhaltsblöcke, Zweige, Bilder, Daumen, Ereignisse, Wartendes.
  - Prüfung: critical · vorhandene Tests beider Seiten
- [ ] Ein Chat mit 1.000 Zeilen öffnet und rollt nicht langsamer als heute.
  - Prüfung: standard · Messung vorher und nachher
- [ ] Arbeit steht in einer Zeile mit Zahl und Stand und lässt sich aufklappen.
  - Prüfung: standard · Komponententest
- [ ] Unter der neuesten Antwort stehen Daumen und „Bring mich auf Stand“, solange nichts auf sie folgt. Wartende Nachrichten lassen sich zurücknehmen oder sofort senden. Abzweigen geht an jeder Antwort.
  - Prüfung: critical · Komponententest
- [ ] Unter eigenen Nachrichten stehen Kopieren, „Ins Feld übernehmen“ und Abzweigen. Abzweigen nimmt den Verlauf bis davor mit und legt den Text zum Ändern ins Feld.
  - Prüfung: critical · Komponententest
- [ ] Ein geöffneter Chat steht am Ende und bleibt dort, auch wenn Composer oder Tastatur wachsen. Wer weiter oben liest, wird nicht verschoben.
  - Prüfung: critical · Test im Browser, der misst

## Comments
