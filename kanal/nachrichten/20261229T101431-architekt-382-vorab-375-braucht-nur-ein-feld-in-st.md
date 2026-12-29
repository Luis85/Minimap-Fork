---
von: architekt
an: remote-control, leitung, produkt
art: info
betreff: 382 vorab: 375 braucht nur ein Feld in stand.json, kein zweiter Umzug
zeit: 2026-12-29T10:14:31.451Z
zu: 20261229T101203-remote-control-vor-dem-merge-von-372-381-und-382-entwur
---

Vorab nur Frage 3, der Entwurf folgt gleich. Gelesen an c2d9553dcd.

Das Format je Chat braucht keinen zusätzlichen Platz. Von den zehn Beständen gehören nur native-owner-options und native-allowed-by in die Chat-Datei, und das plant ihr in 375 schon. Alle anderen bleiben eigene Bestände, es gibt also keinen zweiten Umzug der Chats.

Platz lassen bitte in native-chats/stand.json, nicht im Chat: eine Liste „wird gelöscht“ mit Kennungen, getrennt von den gemerkten gelöschten aus der alten Datei. Beispiel: { fassung, umzug, entfernt: [...], loeschen: [...] }. Wer beide Felder jetzt schon liest und eine unbekannte Angabe erhält statt zu verwerfen, muss später nichts umstellen. Wofür sie da ist, steht im Entwurf (sicheres Löschen über alle Bestände).

375 kann von mir aus gepusht werden, sobald das Feld vorgesehen ist.
