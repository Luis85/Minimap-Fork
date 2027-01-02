# 19: Beim Start blockiert der Hauptprozess gut eine Sekunde

**What to build:** Minimap startet mit einem länger benutzten Profil, ohne dass das Fenster stehen bleibt.

**Type:** bug

**Status:** needs-triage

## Befund

Gemessen auf `c2cecd9669` unter Linux, abgeschotteter Start auf der Kopie eines länger benutzten Profils mit 33 Chatdateien: In zwei von drei Starts meldet das Protokoll `main-thread.blocked` mit 1.119 und 1.143 ms. In dieser Zeit liefen `chats.load`, `store.session-register.write` und `store.environments.read`. Ursache und Vergleich mit dem Stand vor dem Hauptprojekt #472 (`b12968a31a`) fehlen. Gemessen wird mit einem erzeugten Profil, nicht mit dem eines Nutzers.

## Abnahmekriterien

- [ ] Ein erzeugtes Profil mit mindestens 33 Chats zeigt die Blockade; gemessen ist sie auf `b12968a31a` und auf `main`, je zehn Starts.
  - Prüfung: standard · Messung steht hier
- [ ] Der Start blockiert den Hauptprozess mit diesem Profil nie länger als 200 ms.
  - Prüfung: critical · Messung mit demselben Profil, zehn Starts
- [ ] Kein Chat fehlt danach oder steht in anderer Reihenfolge.
  - Prüfung: critical · Test mit dem erzeugten Profil

## Comments

- 2027-01-02, angelegt von der Inbox der Factories. Die Grenze von 200 ms ist ein Vorschlag und gehört in die Triage.
