# 21 · Identität und Widerruf

Entscheidung am 12.12.2026 für [21](../../issues/21-v2-identitaet-und-widerruf-pruefen.md), [Q75, Q85–87, Q106 und Q107](../../specs/agent-inbox-v2.md) und den [Vertrag](../../specs/inbox-v2-vertrag.md).

## Entscheidung für 29 und 31

Der gemeinsame Koordinator bindet jede Verbindung an eine lokal genehmigte Freigabe. Die Zuordnung enthält den Inbox-Stamm, die stabile Agenten-ID, den maximalen Umfang der Verbindung, die Ablaufgrenze und eine Generation der Freigabe. Der Client darf seine Identität weder durch einen Alias noch durch einen Projektpfad oder ein Nachrichtenfeld festlegen. Das Werkzeug lehnt ein zusätzliches Feld `from` ab. Der Koordinator trägt den Absender ein. Eine Markdown-Datei bleibt lokal zugeschrieben.

Vor der ersten Zustimmung sind nur die minimale Auskunft und der Registrierungsantrag erlaubt. Die lokale Oberfläche kann ablehnen, einmal zulassen oder dauerhaft zustimmen. Bei einer neuen Verbindung reicht selbst bei dauerhafter Zustimmung der gleiche Name zur Wiedererkennung nicht aus. Ohne nachgewiesene Zuordnung ist erneut zu bestätigen. Eine neue Anmeldung darf eine bestehende Freigabe weder verlängern noch erweitern.

Vor jedem Lesen die aktuelle Freigabe prüfen. Vor jedem Schreibschritt die Prüfung innerhalb der serialisierten Operation wiederholen. Ablehnen, sobald die gespeicherte Generation wechselt, der Widerruf greift oder die Ablaufgrenze erreicht ist. Rechte gelten nur innerhalb der Schnittmenge aus Verbindung, lokaler Zustimmung, Profil, Ziel- und Umgebungsregeln. Bereits veröffentlichte Nachrichten bleiben nach Ablauf für weiterhin berechtigte Empfänger verfügbar.

## Reproduktion

Mit den installierten Projektabhängigkeiten im Stamm ausführen.

~~~sh
node --test .scratch/agent-inbox/research/agent-inbox-v2/21-identitaet.mjs
~~~

Der [Versuch](21-identitaet.mjs) startet zwei getrennte Node-Kindprozesse als Ersatzclients. Der Prüfstand gibt jedem Kind die Testeingaben vor. Die Kinder senden diese über ihre jeweils eigene IPC-Verbindung zurück. Der Koordinator verwendet das Prozessobjekt auf seiner Seite als Verbindungsschlüssel. Beide Clients teilen eine simulierte Inbox. Eine steuerbare Uhr und ein gezielter Eingriff unmittelbar vor dem Schreiben machen die Reihenfolge reproduzierbar.

## Ergebnisse auf Windows x64, Build 26300, Node 24.20.0

| Versuch | Beobachtung |
|---|---|
| A beantragt B vor Freigabe und schreibt | Antrag bleibt offen, Schreiben verweigert |
| A und B schreiben gleichzeitig aneinander | Zwei Publikationen mit den gebundenen Absendern. Jedes Postfach liefert genau die für es bestimmte Nachricht |
| B übergibt fremdes `from` oder meldet sich als A an | `invalid_input` bzw. `unauthorized` |
| Profil ergänzt Delegation, Ziel C fehlt, Umgebungsregel entfällt vor dem Schreiben | Alle drei Vorgänge verweigert |
| A erreicht bei der Veröffentlichung die Ablaufgrenze 10 | Schreiben und erneutes Lesen ergeben `expired`. B kann die frühere Nachricht weiterhin abrufen |
| Widerruf von B zwischen Annahme und Veröffentlichung | Schreiben, Lesen und Neuanmeldung ergeben `revoked` |
| Erneute Freigabe während einer offenen Operation | Alte Operation bleibt gesperrt |
| Nur Leserecht auf der Verbindung oder nur lokal erlaubt | Beide Schreibversuche verweigert. Insgesamt bleiben genau zwei Nachrichten |

## Aussagegrenze und Quellen

Das Experiment isoliert die Entscheidung im Koordinator. Die Kontrolle des Prüfstands über die Kindprozesse ersetzt im Versuch die lokale Bestätigung. In der Probe stehen Objektidentitäten für Freigabegenerationen. Prozessübergreifendes Wiedererkennen, dauerhafte Ablage und Widerruf über Neustarts, der Schutz lokaler IPC-Endpunkte, Transaktionen mit Dateisystem und Journal sowie der vollständige MCP-Transport sind separat zu prüfen. Für die spätere Einrichtung dürfen keine vertraulichen Zugangsdaten in der kopierbaren Konfiguration, in Markdown oder im Ereignisprotokoll stehen.

- [MCP, Transport über stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports#stdio) beschreibt die Prozessrichtung und den Austausch von JSON-RPC-Nachrichten. In der Anwendung startet der externe Client den lokalen Server. Dieser muss seine eigene Verbindung zum Koordinator aufbauen.
- [Node.js, IPC über Kindprozesse](https://nodejs.org/api/child_process.html#subprocesssendmessage-sendhandle-options-callback) beschreibt den separaten Nachrichtenkanal des Prüfstands.
- [Valibot, strictObject](https://valibot.dev/api/strictObject/) dokumentiert die Ablehnung unbekannter Felder. Im Versuch werden Werkzeugname und Argumente vor der Autorisierungsentscheidung geprüft.
