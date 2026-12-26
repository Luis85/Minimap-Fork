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
- 2026-12-26, in der App nachgestellt (Linux unter Xvfb, echte Eingaben) auf `b7c74b58d` (`main`) und `525714110` (Rahmen), je Weg 3 von 3 mit Maus und mit Tastatur, danach unabhängig wiederholt. Beide Stände gleich: Der Fokus liegt danach auf `body`.
  - **Studio:** Er liegt schon vor `showModal` auf `body`, und die App steht nach dem Schließen auf „Sessions“ statt im Studio. Ursache: `use-main-area.ts:22-24` wechselt beim Öffnen von „Neue Session“ zum Raster, damit verschwindet der Auslöser. Ohne den Wechsel kehrt der Fokus beim Knopf der leeren Seite 3 von 3 zurück.
  - **Studio, Plus-Menü:** Hier kommt eine zweite Ursache dazu: `use-menu-focus.ts:12-14` gibt den Fokus erst nach einem Tick zurück, da ist der Dialog schon offen. Beides behoben, liegt er auf „Prototyp hinzufügen“; eines allein genügt nicht.
  - **Erstes Release:** Der Dialog gibt den Fokus an „Neues Release …“ zurück, wenige Millisekunden später verschwindet dieser Knopf mit dem leeren Zustand (`ReleasesView.vue:59`). Bleibt der stehen, behält er den Fokus.
  - Ohne Fehler: zweites Release, und der Dialog des ersten Release mit Esc verlassen.
  - Alle Eingriffe waren Proben und sind entfernt. Nicht geprüft: macOS, Windows, Abschluss mit gestarteter Session.
