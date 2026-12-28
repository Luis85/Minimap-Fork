# 364: Eine erteilte Freigabe verschwindet sofort, auch wenn der Befehl noch läuft

**What to build:** Nach „Erlauben“ oder „Ablehnen“ steht die Anfrage nirgends mehr als offen, sobald der Agent die Antwort hat. Der Befehl läuft sichtbar weiter, der Chat gilt als arbeitend.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 151 (offene Rückfrage beim Ende der Freigabe), 57 („Alles erlauben“)

## Was passiert

Gemeldet am 29.12.2026 über die Session „Remote Control Neustart nach Absturz“, die den Server betreut: Der Nutzer erlaubt am iPhone einen Befehl, die Karte bleibt stehen, bis er fertig ist, und weiteres Tippen meldet nur „belegt“. Nach ihren Angaben aus dem Protokoll der Geräte: 0:01:15 Uhr angenommen, 0:01:26 zweimal `session-busy`, 0:02:10 Ergebnis des Befehls.

## Ursache

Im Code geprüft: `claude-native/decisions.ts` meldet eine Anfrage erst mit dem Ergebnis des Werkzeugs als erledigt (`settled`). Bis dahin steht sie unverändert in `pending`, und `native-answers.ts` weist jede weitere Antwort mit `busy` ab. Betroffen sind auch die Karte am Rechner und der Stand in den Listen, denn alle lesen `openRequests`.

## Acceptance criteria

- [x] Nimmt der Anbieter eine Antwort an, ist die Anfrage sofort nicht mehr offen, auch wenn der Befehl noch läuft; der Stand steht im Snapshot und gilt damit nach Neuladen und auf jedem Gerät.
  - Prüfung: critical · Test mit einem Befehl, der nach der Freigabe nicht endet · `tests/unit/main/sessions/`
- [x] Nimmt der Anbieter sie nicht an, bleibt die Anfrage offen, wie bisher.
  - Prüfung: critical · Test mit abgelehnter Antwort · `tests/unit/main/sessions/`
- [x] Dieselbe Antwort noch einmal, etwa ein Doppeltipp, ergibt keinen Fehler und erreicht den Agenten nur einmal; eine andere Antwort wird weiter abgelehnt.
  - Prüfung: critical · Test mit zweiter gleicher und anderer Antwort · `tests/unit/main/sessions/`
- [ ] Am iPhone verschwindet die Karte nach dem Tippen, der Chat zeigt, dass er arbeitet.
  - Prüfung: review · der Nutzer am Gerät mit einem Befehl von rund einer Minute

## Comments

- 29.12.2026, Umsetzung: Fehler im täglichen Ablauf, deshalb noch für #372 vorgesehen, nach der Behebung der Spitzen.
- 29.12.2026, Umsetzung: **Gebaut** (`d87f3031fe`, noch nicht gepusht). Die angenommene Anfrage bekommt denselben Vermerk wie eine, die Minimap selbst beantwortet; jede Ansicht blendet sie damit aus. Nach einem Abriss fällt der Vermerk weg, damit keine offene Anfrage verdeckt bleibt. Eine nicht angenommene Antwort lässt sich wie bisher nicht wiederholen, weil offen ist, ob sie ankam. Ein älterer Test verlangte „belegt“ beim zweiten gleichen Tippen und ist angepasst. Die Tests zu Sessions und Handyanbindung sind grün (822).
