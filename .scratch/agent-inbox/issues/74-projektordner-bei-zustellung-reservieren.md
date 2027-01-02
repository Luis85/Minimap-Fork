# 74: Projektordner bei schreibender Inbox-Zustellung reservieren

**What to build:** Ein schreibender Inbox-Agent soll denselben Ordnerschutz wie andere schreibende Aufträge verwenden. Eine wartende Zustellung darf weder verschwinden noch zweimal starten.

**Type:** task

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ein Test über die echte Zustellung belegt die Konkurrenz mit Chat und mobiler Routine in beiden Startreihenfolgen.
- [ ] Ist der Ordner belegt, beginnt kein zweiter Schreiber. Die Inbox zeigt den wartenden Auftrag und den Grund an. Nach der Freigabe startet er höchstens einmal.
- [ ] Eine rein lesende Zustellung bleibt möglich. Abbruch, fehlende Berechtigung und Fehler beim Start lassen keine Reservierung zurück. Bei laufender Schreibarbeit bleibt sie bis zum tatsächlichen Ende bestehen.
- [ ] Nach einem Neustart wird geprüft, ob ein früherer Schreiber noch aktiv ist. Die Prüfung deckt auch einen inzwischen freigegebenen Ordner ab.

## Comments

P3 aus der Nachprüfung von Fork-PR #41 auf bd166c661d. Die Lücke in der Inbox bestand bereits vor den mobilen Routinen. Den gemeinsamen Ordnerschutz nach ADR 0024 verwenden.
