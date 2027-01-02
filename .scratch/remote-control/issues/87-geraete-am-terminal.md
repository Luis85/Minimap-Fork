# 87: Geräte im lokalen Terminal koppeln und entziehen

**What to build:** Die Person im Vordergrund kann die Geräte anzeigen, eine Einladung eröffnen, Kennungen vergleichen und die Rechte für jedes Projekt ändern oder entziehen.

**Type:** task

**Blocked by:** 85, 86, agenten-zugriff/46, agenten-zugriff/58

**Status:** ready-for-agent

Plan: [Remote Control per CLI](../specs/cli-server.md) · Entscheidungen 1, 2, 3

**Anforderungen:** A2, A4

Den bestehenden Kopplungsablauf und die Rückfragen des Terminals nutzen. `--pair` öffnet nur die Einladung. Eine lokale Bestätigung hat keinen befehlsgesteuerten Ersatz.

**Zurückgestellt** bis die genannten Vorarbeiten aus [#369](https://github.com/MichaelKayos/Minimap/pull/369) vorliegen. Die Nachprüfung für Geräte am Tor bleibt maßgeblich (Z229/Z230).

## Abnahmekriterien

- [ ] Nur das lokale interaktive Terminal darf die Verwaltung bedienen. Umleitung, Session-Token, MCP, LAN und versuchte Selbstfreigabe ändern keine Rechte.
  - Prüfung: critical · Der Code erscheint nur am Terminal und niemals in Logs, Prozessargumenten oder der Geräteübersicht. · manual
- [ ] Einmalcode und Kennungsvergleich führen zunächst zu einem wartenden Gerät ohne Projektdaten. Bestätigung gilt nur für die angezeigte Auswahl. Abbruch, Fristablauf und fünfter Fehlversuch schließen die Einladung.
  - Prüfung: critical · Ein zweiter Client kann weder die Einladung erneut nutzen noch eine offene Bestätigung übernehmen. · manual
- [ ] Geräteliste und Rechte zeigen Projekt, Kennung, letzten Kontakt und Wirkung von Aufträgen. Der Mensch kann Startrecht und Zusatzrechte getrennt ändern oder die Kopplung entfernen.
  - Prüfung: review · Zwei parallele Rückfragen nehmen einander keine Tastatureingabe ab. · manual

## Comments

Bedienentwurf im [Clickdummy](../prototype/cli-server/README.md). Die Abnahme durch den Nutzer steht aus.
