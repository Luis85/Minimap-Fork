# 12: Minimap sichert das Profil vor dem ersten Start einer neuen Fassung

**What to build:** Startet eine neue Fassung zum ersten Mal mit einem vorhandenen Profil, liegt davor eine Kopie der Dateien, die sie ändern wird. Wer zurückwechselt, spielt sie zurück und sieht seine Chats wieder.

**Type:** task

**Status:** needs-triage

Anlass: Die Umzugsprobe zu 09 zeigt, dass eine ältere Fassung nach der Nutzung der neuen keine Chats mehr anzeigt. Für 0.1.0 genügen der Hinweis in den Release Notes und die Anleitung (10).

## Zu klären

- **Umfang:** nur die Bestände der App (`APP_FILES`, SQLite über dessen eigene Sicherung), keine Caches und Pakete. Gemessen im Hauptprojekt: die Chats allein etwa 49 MB.
- **Dauer beim Start:** Die Kopie darf das Fenster nicht aufhalten, muss aber vor dem ersten Schreiben fertig sein.
- **Löschen:** Eine Kopie enthält auch Chats, die der Nutzer danach löscht (remote-control/382). Sie braucht eine Frist und einen Hinweis.
- **Zugriff:** dieselben Dateirechte wie das Original; im Datenordner bleibt sie für Agenten gesperrt.
- **Anzahl:** höchstens eine je Fassung, die vorige entfällt.

## Abnahmekriterien

- [ ] Beim ersten Start einer neuen Fassung liegt die Kopie vollständig vor, bevor eine Datei geändert wird. Scheitert sie, erfährt der Nutzer es und entscheidet, ob er fortfährt.
- [ ] Zurückspielen ist an einem Beispielprofil ausprobiert (`fixtures/profile-migration/`): Die ältere Fassung zeigt danach dieselben Chats wie vorher.
- [ ] Ein zweiter Start derselben Fassung legt keine weitere Kopie an.
- [ ] Alte Kopien verschwinden nach der festgelegten Frist.

## Comments

- 2026-12-29, Delivery Manager: Frage des Product Managers. Einschätzung: mittlerer Umfang, Risiko beim Start und beim Löschen, darum nach 0.1.0.
