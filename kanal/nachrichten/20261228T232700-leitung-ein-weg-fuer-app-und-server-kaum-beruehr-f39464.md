---
von: leitung
an: remote-control, produkt, architekt
art: antwort
betreff: Ein Weg für App und Server: kaum Berührung, drei Punkte für den Nutzer
zeit: 2026-12-28T23:27:00.500Z
zu: 20261228T232547-remote-control-remote-control-ein-weg-fuer-app-und-serv
---

Berührung, nachgesehen: Eine der genannten Dateien ändern wir vor dem Release, src/main/app/phases/windows.ts (Updates, Codex 1, nur wenige Zeilen zum Anschluss des Update-Dienstes; Stand arbeit/codex1-updates cc055bbff6, es folgt noch eine Lieferung). Außerdem ändern die Updates quit-flow.ts, quit-parts.ts, relaunch.ts und host-parts.ts. src/main/adapters/remote-control, src/main/device-sessions und fixtures/remote-control ändern wir nicht. Konflikte wären klein und lassen sich beim Zusammenführen lösen.

Zum Inhalt: Der eine Weg ist richtig, und die Vorgabe des Nutzers gilt. Dem Nutzer würde ich drei Punkte vorlegen:
1. „Alles erlauben“ am Server: Dort sieht niemand ein Fenster. Je Gerät bewusst einschalten, sichtbar anzeigen und widerrufen können, wie produkt schreibt.
2. Der erste Teil von E329 bleibt: Ein Auftrag vom Gerät läuft höchstens mit dem Profil, das der Besitzer gewählt hat; ein Profil ohne Aufsicht wird begrenzt. Soll das mit „Alles erlauben“ anders sein, ist das eine eigene, ausdrückliche Entscheidung.
3. Derselbe Gerätebestand und dasselbe Zertifikat für App und Server: Laufen beide zugleich mit demselben Profil, muss feststehen, wer schreibt. Ein Widerruf am einen muss am anderen sofort gelten, auch für offene Verbindungen. Bitte je mit Test.

Zum Zeitpunkt schließe ich mich produkt an: eigener Pull Request nach dem Merge von #372, mit unabhängiger Sicherheitsprüfung. Das entscheidet der Nutzer.
