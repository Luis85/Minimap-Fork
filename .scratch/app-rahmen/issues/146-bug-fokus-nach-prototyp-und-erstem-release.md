# 146: Bug: Nach „Prototyp erstellen …“ und nach dem ersten Release liegt der Fokus nirgends

**What to build:** Schließt der Dialog „Prototyp erstellen …“ im Studio oder legt man das erste Release an, liegt der Fokus danach auf `body`; wer mit der Tastatur arbeitet, beginnt wieder am Anfang des Fensters.

**Type:** bug

**Status:** needs-triage

## Was passiert

- **Studio, „Prototyp erstellen …“:** Der Auslöser verliert den Fokus schon, bevor der Dialog öffnet. Die Vorgabe `return-focus` in `ModalDialog.vue` findet darum keine Stelle, an die sie ihn zurückgeben könnte (gemessen in oberflaechen-architektur/74).
- **Releases, erstes Release:** Nach dem Anlegen liegt der Fokus auf `body`. Die Ursache ist noch nicht gesucht.

## Was passieren sollte

Nach dem Schließen liegt der Fokus auf dem Auslöser. Gibt es ihn nicht mehr, liegt er auf der Überschrift der Ansicht, die danach zu sehen ist (`docs/howto/dialog.md`).

## Abnahmekriterien

- [ ] Je Weg steht fest, warum der Fokus verloren geht.
  - Prüfung: standard · Ursache im Kommentar · manual
- [ ] Je Weg stellt ein Test den Verlust nach: vor der Änderung rot, danach grün.
  - Prüfung: standard · Ausgabe vor und nach der Änderung im Kommentar · test
- [ ] In der App liegt der Fokus nach beiden Wegen dort, wo dieses Ticket es verlangt.
  - Prüfung: standard · Blick in die App, Weg im Kommentar · manual

## Comments

- 2026-12-25, aus der Freigabeprüfung des App-Rahmens am Schnitt `4881e884f` (REL-132, P2, hält nicht auf). Hier nicht nachgestellt; der Rahmen ändert an beiden Stellen nichts.
