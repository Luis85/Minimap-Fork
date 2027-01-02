# 571: Auf langsamer Platte halten die übrigen synchronen Schreiber die App an

**What to build:** Projekt öffnen, Layout ändern und Sessions starten lassen das Fenster auch auf einer beschäftigten Platte nicht stehen.

**Type:** task

**Blocked by:** 542

**Status:** needs-triage

## Befund

542 (Fork #60) nimmt dem Session-Register das synchrone Sichern von Beobachtungen ab. Andere Bestände schreiben weiter mit `fsync` im Hauptthread. Auf langsamer Platte standen Projekt öffnen, Layout ändern, eigene Starts und Shells in der Messung von 542 noch 1 bis 4 s. Unter sehr hoher Plattenlast lagen danach 3 von 10 Läufen mit zwanzig Sessions über 500 ms (678, 767 und 807 ms). Protokoll und SQLite-Sperre als Ursache sind nur vermutet.

Verwandt: 313, 350, performance/19 (Start blockiert gut eine Sekunde; dort liefen `chats.load`, `store.session-register.write` und `store.environments.read`).

## Grenzen

- Was vor einem Absturz sicher sein muss, bleibt sicher: eigene Starts, Schreibrechte, Kennungen, Chats.
- Das Protokoll bleibt so geschrieben, dass nach einem Absturz die letzte Zeile da ist.

## Abnahmekriterien

- [ ] Je Bestand, der im Hauptthread mit `fsync` schreibt, steht hier Anlass, Häufigkeit und ob er warten darf.
  - Prüfung: review · Tabelle im Ticket
- [ ] Mit 200 ms verzögertem `fsync` bleibt die längste Pause beim Öffnen eines Projekts und beim Ändern des Layouts unter 500 ms.
  - Prüfung: critical · Messreihe vorher und nachher
- [ ] Nach einem harten Ende fehlt nichts, was vorher sicher war.
  - Prüfung: critical · Test je Bestand, der jetzt warten darf

## Comments

- 2027-01-02, angelegt von der Inbox der Factories aus dem Bericht zu 542.
- 2027-01-02, Product Manager: nicht für 0.1.0. Erst messen, was im Alltag auffällt, das Öffnen eines Projekts zuerst, dann ändern. Das Protokoll bleibt absichtlich sofort geschrieben.
