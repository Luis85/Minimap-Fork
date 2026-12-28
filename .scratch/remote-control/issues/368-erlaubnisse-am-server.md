# 368: Erlaubnisse gelten am Server wie in der App

**What to build:** Am Server gelten „Für diesen Chat erlauben“ und „Alles erlauben“ wie in der App. Was der Nutzer für einen Chat schon erlaubt hat, wird dort nicht wieder gefragt.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 57 („Alles erlauben“ hält), 145 und 146 (Server, Geräte), 367 (Freigaben reagieren sofort), 366 (Server als Dienst)

Plan: [Remote Control per CLI](../specs/cli-server.md)

## Anlass

Der Nutzer arbeitet seit dem 28.12.2026, 23:56 Uhr, über den Server und wird dort ständig gefragt. Am 27.12.2026 hatte er „Alles erlauben“ dort gesperrt (E329). Auf die Frage, ob es am Server gehen soll, antwortete er am 29.12.2026: „wir müssen die permissions jetzt angehen.“

## Ursache

**Belegt** (gelesen auf `e0f3806e1a`):

- `serve-share.ts` ruft `withholdAllowances()`: Ein gespeichertes „Alles erlauben“ ruht, solange der Server läuft.
- `served-ways.ts` nimmt `allow-all` nicht an, und `reads.ts` blendet beide weitergehenden Antworten aus. Übrig bleibt je Befehl ein einzelnes Ja.

**Vorarbeit:** `174f833a41` auf `fix/hauptthread-protokoll` schaltet „Alles erlauben“ frei, mit beiden Rechten des Geräts. „Für diesen Chat erlauben“ bleibt dort noch gesperrt.

## Abnahmekriterien

- [ ] „Alles erlauben“ lässt sich am Server am Chat und beim Start wählen, braucht beide Rechte des Geräts und fragt vorher nach, wie in der App.
  - Prüfung: critical · Vertragstest mit und ohne jedes der Rechte · standard
- [ ] Ein früher gewähltes „Alles erlauben“ gilt am Server nur, wenn der Nutzer es an einem Gerät mit beiden Rechten gewählt hat oder am Rechner; „Wieder fragen“ nimmt es zurück.
  - Prüfung: critical · Test mit Wechsel zwischen App und Server · standard
- [ ] „Für diesen Chat erlauben“ gilt am Server mit derselben Reichweite wie in der App.
  - Prüfung: critical · Vertragstest · standard
- [ ] Wird dem Gerät ein Recht genommen, kann es sofort nichts mehr erlauben.
  - Prüfung: critical · Test mit Entzug bei offener Verbindung · standard
- [ ] E329 trägt die neue Entscheidung, die Anleitung stimmt.
  - Prüfung: standard · review

## Comments

- 29.12.2026, Projektleitung: Angelegt und freigegeben, noch in #372. Bekannte Lücke bis 366: Rechte der Geräte nimmt der Server über eine Datei an, in die auch ein Agent schreiben kann.
- 29.12.2026, Projektleitung: Geht in 369 auf (ein Weg für App und Server). Die Kriterien hier gelten dort mit.
- 29.12.2026, Projektleitung: Entscheidung des Nutzers: „wir haben an den server freigaben bereits gearbeitet, sie kommen in den pr“. Kommt ganz in #372, unabhängig vom Rest aus 369.
