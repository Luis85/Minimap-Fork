---
stage: verify
---

# 151: Endet die Freigabe am Server, gilt eine offene Rückfrage als abgelehnt

**What to build:** Schließt jemand das Terminal des Servers, während ein Agent auf eine Erlaubnis wartet, lehnt Minimap sie ab. Der Lauf geht damit zu Ende, der Server endet, und ein neuer Start klappt sofort.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 146 (Server startet), 147 (Server freigeben und durchspielen), 149 (Update wartet auf Ruhe)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Beim Durchspielen am 27.12.2026 gefunden: Das Terminal wurde geschlossen, ohne Strg+C, während eine Rückfrage offen war. Die Freigabe endete sofort, der Kern lief weiter, längstens bis zur Frist des Auftrags (30 Minuten). Niemand konnte die Rückfrage mehr beantworten, und `serve --remote` endete so lange mit `core-running`.

## Abnahmekriterien

- [x] Endet die Freigabe am Server, werden offene Freigaben und Fragen aller Chats abgelehnt, nie erlaubt. Der Befehl läuft nicht.
  - Prüfung: critical · Unit-Test je Art der Rückfrage
- [x] Fragt der Agent im selben Lauf noch einmal, gilt dasselbe.
  - Prüfung: critical · Unit-Test
- [ ] Danach endet der Server mit dem Lauf von selbst, und ein neuer Start geht ohne Warten.
  - Prüfung: standard · Durchspielen mit dem gebauten Programm
- [x] Beim nächsten Verbinden steht am Chat, warum abgelehnt wurde.
  - Prüfung: standard · Komponententest
- [x] Die App ist nicht betroffen: Schaltet man dort die Freigabe aus, bleibt die Rückfrage am Rechner offen.
  - Prüfung: critical · Unit-Test

## Comments

- 27.12.2026, Projektleitung: freigegeben. Bauen nach der ersten Probe des Nutzers, im selben Push wie das, was dabei auffällt.
- 27.12.2026, Umsetzung: Gebaut, noch nicht gepusht, CI steht aus. Endet die Freigabe am Server, lehnt Minimap in jedem Projekt ohne Fenster ab, was offen ist und was derselbe Auftrag danach noch fragt (`native-unattended.ts`, `native-answers.ts`). „Alles erlauben“ gilt weiter; erlaubt wird dadurch nichts zusätzlich. Am Chat steht „Rückfrage abgelehnt: Die Freigabe am Server war beendet.“, bis der nächste Auftrag beginnt.
  - Tests: `native-unattended.test.ts` je Art (Datei, Befehl, Werkzeug, Frage; Minimaps eigene nach Zweig, Ereignissen, Berichten, Verknüpfung), offen wie später und nach einem Abriss; `serve-share.test.ts` am echten Server samt Gegenprobe der App; `ChatRun.test.ts` für den Hinweis.
  - **Durchgespielt** mit dem gebauten Programm (Linux, eigenes HOME und Profil, Port 47832, nachgestelltes `claude`), je einmal mit offener Freigabe und offener Frage: Terminal hart geschlossen, nach 0,15 Sekunden abgelehnt, der Befehl lief nicht. Der neue Start ging nach rund 2 Sekunden, beim zweiten Versuch; der erste, sofort danach, endete noch mit `core-running`. Der Grund stand am Chat, und er ging mit der nächsten Nachricht weiter.
  - Darüber steht bei Claude „Auftrag fehlgeschlagen“, wie nach jeder abgelehnten Freigabe schon bisher.
- 27.12.2026, Umsetzung: CI von `0a5aa98c28` ist grün (Lauf 52122690714, `Entwurf grün`). Offen: „ohne Warten“. Der neue Start gelang erst beim zweiten Versuch nach rund 2 Sekunden; der erste, sofort danach, endete mit `core-running`.
