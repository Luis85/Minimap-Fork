# 51: Entwurf: HTTP als Gesicht und Remote Control auf dem Katalog

**What to build:** Der Nutzer entscheidet über den Entwurf des HTTP-Gesichts: HTTP auf Loopback für Skripte und Remote Control, das die Operationen des Katalogs durch das Tor ruft, mit einer festen Liste je Gerät.

**Type:** grilling

**Status:** ready-for-human

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 71, 91, 95, 148, 149, 150, 167, 168, 169, 170, 171

**Anforderungen:** A3, A11

Ist-Stand: `src/main/adapters/remote-control/` (HTTPS im privaten Netz, Port 47831); kein Aufruf geht heute durch das Tor. `docs/remote-control.md` beschreibt das heutige Verhalten. Erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md): kein P0, sieben P1, sechs P2. Stand je Befund der ersten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 18.

## Abnahmekriterien

- [ ] Der Plan nennt Adresse, Anmeldung und Form der Aufrufe und Ströme über HTTP auf Loopback, das Verhältnis zum bestehenden MCP über HTTP (127.0.0.1:47615), den Schalter mit seinen Zuständen und was `minimap serve --http` tut (E150, E170, E171).
  - Prüfung: review · Abschnitt im Plan mit Entscheidungsnummern · manual
- [ ] Der Plan nennt die feste Liste je Gerät in drei Teilen (mit Kopplung, mit „Zusatzrechte“, mit „Sessions starten“) nach E148 und E168; die Erhebung nennt je Operation das Recht und die heutige Adresse der Handyseite.
  - Prüfung: review · Zeile `device` im Plan; Tabelle in der [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 13 · manual
- [ ] ADR `0054` löst in `0024-ein-vertrag-ueber-jede-verbindung-kein-daemon` die Sätze „kein TCP im ausgelieferten Build“ und „Fernzugriff ist kein Ziel“ ab und nennt die Regeln gegen Browser, `serve --http`, Schalter und Zustände, die Grenzwerte und was für ein Gerät im LAN gilt.
  - Prüfung: review · ADR mit Status „Vorgeschlagen“; Regeltest der ADR-Nummern · manual
- [ ] Das Bedrohungsmodell nennt mindestens: Prüfung von `Host` und `Origin`, kein Zugriff ohne Kopplung außerhalb von Loopback, Ablauf und Widerruf von Gerätetokens, den Abgleich des Gerätebestands (E169) und die benannte Folge eines Auftrags in eine Terminal-Session (E167).
  - Prüfung: review · ADR `0054`; [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 7 und 14 · manual
- [ ] Der Entwurf besteht die zweite unabhängige Prüfung mit `review-quality-attributes plan`: Jeder Befund der ersten ist erledigt oder mit Grund offen, und die Folgetickets tragen danach einen Status ohne offene Frage.
  - Prüfung: review · Zweiter Bericht unter `.scratch/architecture/research/einordnung/`; Status der Folgetickets · manual

## Comments
