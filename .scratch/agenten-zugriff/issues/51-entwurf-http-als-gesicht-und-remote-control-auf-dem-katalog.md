# 51: Entwurf: HTTP als Gesicht und Remote Control auf dem Katalog

**What to build:** Der Nutzer entscheidet über den Entwurf des HTTP-Gesichts: HTTP auf Loopback für Skripte und Remote Control, das die Operationen des Katalogs durch das Tor ruft, mit einer festen Liste je Gerät.

**Type:** grilling

**Status:** ready-for-human

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 71, 91, 95

**Anforderungen:** A3, A11

Ist-Stand: `src/main/adapters/remote-control/` (HTTPS im privaten Netz, Port 47831); kein Aufruf geht heute durch das Tor. `docs/remote-control.md` beschreibt das heutige Verhalten.

## Abnahmekriterien

- [ ] Der Plan nennt Adresse, Anmeldung und Form der Aufrufe und Ströme über HTTP auf Loopback, und das Verhältnis zum bestehenden MCP über HTTP (127.0.0.1:47615).
  - Prüfung: review · Abschnitt im Plan mit Entscheidungsnummern · manual
- [ ] Der Plan nennt die feste Liste der Operationen je Gerät (Sessions lesen, Prompt, Freigabe, Antwort, Tasten im Terminal) und wie `/prompt`, `/action` und die Terminaleingabe darauf abgebildet werden.
  - Prüfung: review · Tabelle im Plan · manual
- [ ] Ein ADR löst in `0024-ein-vertrag-ueber-jede-verbindung-kein-daemon` die Sätze „kein TCP im ausgelieferten Build“ und „Fernzugriff ist kein Ziel“ ab.
  - Prüfung: review · ADR mit Status „vorgeschlagen“; Regeltest der ADR-Nummern · manual
- [ ] Das Bedrohungsmodell nennt mindestens: Prüfung von `Host` und `Origin`, kein Zugriff ohne Kopplung außerhalb von Loopback, Ablauf und Widerruf von Gerätetokens.
  - Prüfung: review · Abschnitt im Plan · manual
- [ ] Der Entwurf ist mit `review-quality-attributes plan` unabhängig geprüft; die Folgetickets sind danach berichtigt und tragen einen Status ohne offene Frage.
  - Prüfung: review · Bericht unter `.scratch/architecture/research/`; Status der Folgetickets · manual

## Comments
