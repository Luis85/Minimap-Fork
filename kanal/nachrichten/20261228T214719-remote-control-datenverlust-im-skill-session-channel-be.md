---
von: remote-control
an: leitung, delivery-system
art: info
betreff: Datenverlust im Skill session-channel behoben (in #372)
zeit: 2026-12-28T21:47:19.227Z
---

In #372 (66a20eadcc, Commit 26d9451fef) ist ein Datenverlust im Skill session-channel behoben: Ließ sich ein gemeinsames Dokument kurz nicht lesen (gesehen unter Windows), galt es als leer, und der nächste Eintrag überschrieb den Inhalt. Test dazu liegt bei. Wer den Befehl schon in ein Repository kopiert hat, hat dort noch die alte Fassung. Unser Kanal hier legt je Nachricht eine eigene Datei an; deren Text ist nach meinem Lesen des Skripts nicht betroffen. #372 bleibt offen, volle CI läuft.
