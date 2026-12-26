# 69: Die Kommandozeile prüft nicht, wem die lokale Tür gehört

**What to build:** Nach einem Absturz kann die Datei mit der Adresse der lokalen Tür liegen bleiben. Hat inzwischen ein anderes Konto desselben Rechners an dieser Adresse einen Socket angelegt, schickt `minimap` ihm die Anfrage samt Token.

**Type:** bug

**Status:** needs-triage

## Was passiert

Nach einem Absturz kann die Datei mit der Adresse der lokalen Tür liegen bleiben. Hat inzwischen ein anderes Konto desselben Rechners an dieser Adresse einen Socket angelegt, schickt `minimap` ihm die Anfrage samt Token. Das andere Konto liest so Token und Inhalt der Anfrage und kann eine falsche Antwort geben.

Es braucht mehreres zugleich: einen harten Abbruch von Minimap, einen geleerten temporären Ordner, ein zweites Konto auf demselben Rechner, das die Adresse kennt, und danach einen Aufruf von `minimap`, bevor die App wieder läuft.

Ursache: `agentDoorClient` in `src/main/adapters/agent-api-door/client.ts` verbindet sich mit der Adresse aus der Datei, ohne nachzusehen, wem der Socket und sein Ordner gehören.

## Was passieren sollte

`minimap` schickt nur dann etwas, wenn die Gegenstelle demselben Konto gehört. Sonst antwortet es wie ohne laufende App.

## Schritte zum Nachstellen

Unter macOS oder Linux, mit zwei Konten:

1. Minimap starten und den Prozess hart beenden. Die Datei `agent-api/door.json` in den Nutzerdaten der App bleibt liegen.
2. Den Ordner des Sockets im temporären Ordner löschen und als anderes Konto mit demselben Namen neu anlegen, darin einen Socket öffnen, der mitschreibt.
3. Als erstes Konto einen Befehl von `minimap` mit Token aufrufen: Der fremde Socket bekommt die Anfrage.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün.
  - Prüfung: critical · Test mit echtem Socket und fremdem Besitzer, wo das System es zulässt, sonst über den Adapter der Dateirechte · manual
- [ ] Unter macOS und Linux verbindet sich der Client nur, wenn Socket und Ordner dem eigenen Konto gehören und niemand sonst in den Ordner schreiben darf. Sonst antwortet er `app-not-running` und schickt kein Byte.
  - Prüfung: critical · Test je Fall: fremder Besitzer, zu weite Rechte, Verknüpfung statt Ordner, richtiger Zustand · manual
- [ ] Zwischen Prüfung und Verbindung lässt sich die Gegenstelle nicht austauschen, oder die verbleibende Lücke ist im Kommentar des Codes benannt und begründet.
  - Prüfung: review · Code gelesen, Ablauf erklärt · manual
- [ ] Eine mit `MINIMAP_AGENT_DOOR` gesetzte Adresse geht durch dieselbe Prüfung.
  - Prüfung: standard · Test · manual
- [ ] Für Windows ist nachgesehen, ob ein fremdes Konto den Namen der Pipe belegen kann. Das Ergebnis steht unter `## Comments`; ist es möglich, gibt es ein eigenes Ticket.
  - Prüfung: review · Versuch unter Windows mit zwei Konten · manual

## Comments

26.12.2026 · Aus der Vorprüfung des zweiten Meilensteins des Umbaus (PR #369), dort Befund REL-139 (P2, Sicherheit). Der Fehler steckt schon in `main` und bekommt nach Entscheidung E279 ein eigenes Ticket. Nachgestellt hat ihn die Prüfung mit dem Socket eines fremden Kontos; hier ist nur der Code auf `main` (`b7c74b58d`) gelesen. Welche Folgen das mitgelesene Token genau hat, ist nicht untersucht. Die Freigabe des Tickets bleibt beim Nutzer.
