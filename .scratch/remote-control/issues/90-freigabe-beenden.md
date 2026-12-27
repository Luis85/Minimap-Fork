# 90: Freigabe und Kern getrennt beenden

**What to build:** Die LAN-Freigabe lässt sich beenden, ohne eine laufende Session zu verlieren. Den Kern beendet weiterhin der gemeinsame Lebenszyklus.

**Type:** task

**Blocked by:** 85, agenten-zugriff/33, agenten-zugriff/67

**Status:** ready-for-agent

Plan: [Remote Control per CLI](../specs/cli-server.md) · Entscheidungen 1, 5, 6

**Anforderungen:** A1, A5, A6

Freigabe an den Kern und das interaktive Terminal binden. Mit einem Testadapter beginnen. Der Endnachweis mit realen Verbindungen folgt in 94.

**Zurückgestellt** bis die genannten Vorarbeiten aus [#369](https://github.com/MichaelKayos/Minimap/pull/369) vorliegen. Die Nachprüfung für Geräte am Tor bleibt maßgeblich (Z229/Z230).

## Abnahmekriterien

- [ ] Das Beenden der Freigabe sperrt zuerst neue Starts, beendet Einladungen und Ströme und gibt den Port frei. Mehrfaches Beenden ist folgenlos.
  - Prüfung: review · Bei einem laufenden Auftrag bleibt der Kern verfügbar und ein erneuter Start der Freigabe belegt nur einen Port. · manual
- [ ] Ein abgewiesener Kernstopp nennt den Grund und verändert die Freigabe nicht. Zweites Strg+C, Terminalende und Systemende folgen E6.
  - Prüfung: critical · Stoppsignale bei offenem Fenster, ungesicherter Arbeit und aktiver Session am installierten Paket prüfen. · manual
- [ ] Abbruch an jeder Startphase hinterlässt weder Sperre noch Abonnement des fehlgeschlagenen Versuchs.
  - Prüfung: standard · Nach Fehler im Zertifikat oder bei Portbelegung gelingt der nächste Start ohne Aufräumen. · manual

## Comments
