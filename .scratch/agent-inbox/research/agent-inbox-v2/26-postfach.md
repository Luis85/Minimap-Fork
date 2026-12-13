# 26 · Zwei externe Postfächer über MCP

Entscheidung am 12.12.2026 für [26](../../issues/26-v2-provideruebergreifende-teilnahme-erproben.md), [Q69, Q94, Q178](../../specs/agent-inbox-v2.md) und den [Vertrag](../../specs/inbox-v2-vertrag.md).

## Entscheidung für 31

Jede stdio-Verbindung verwendet einen eigenen MCP-Serverprozess. Die persönliche Zustellung folgt der stabilen logischen Agenten-ID. Das Ergebnis verweist auf den Auftrag und adressiert dessen ursprünglichen Absender. Die Abholung funktioniert auch dann, wenn der ursprüngliche Client während der Bearbeitung beendet wurde und ein neuer berechtigter Client das Postfach öffnet. Ein Postfach braucht weder einen nativen Provideradapter noch eine interaktive Session.

Den SDK-Transport auf den Adapter begrenzen. Im Produkt die verwendete Bibliothek explizit deklarieren und die Verpackung nach [20](../../issues/20-v2-mcp-ausliefern.md) prüfen. Die Probe verwendet das im Projekt-Lockfile bereits transitiv vorhandene TypeScript-SDK 1.32.2. Resultate als structuredContent mit value oder reason liefern, die zusätzliche Textantwort kurz halten. Eingaben und Ausgaben mit Valibot prüfen.

## Reproduktion

Nach Installation der Projektabhängigkeiten im Stamm ausführen.

~~~sh
node --test .scratch/agent-inbox/research/agent-inbox-v2/26-postfach.mjs
~~~

[Versuchsdatei](26-postfach.mjs) · Windows x64, Build 26300, Node 24.20.0. Ein Test bestanden, drei erfolgreiche MCP-Verbindungsaufbauten samt Werkzeugliste. Die beiden unabhängigen SDK-Clientobjekte laufen im Prüfprozess, ihre stdio-Server in getrennten Kindprozessen. Die Server teilen ausschließlich einen temporären Ordner. Der Prüfstand startet keine Provider, lädt keine Desktop-App und ändert keine Clientkonfiguration.

1. A und B öffnen ihre Verbindung. A delegiert eine mehrzeilige Aufgabe an agent:reviewer. Sein eigenes Postfach bleibt leer. Die Antwort von A auf den eigenen ausgehenden Auftrag wird verweigert.
2. A beendet seine Verbindung. B liest genau einen Auftrag einschließlich Text und Absender agent:builder. B antwortet mit Verweis auf die Auftrags-ID und beendet seine Verbindung.
3. Der Ersatzclient C öffnet das erneut genehmigte Postfach agent:builder. Er erhält zweimal dasselbe Ergebnis mit Referenz auf den ursprünglichen Auftrag. Die gemeinsame Ablage enthält genau zwei Markdown-Dateien. Der Prüfstand entfernt den temporären Ordner.

## Grenzen

Die Probe verwendet echte MCP-Initialisierung, Werkzeugentdeckung und Werkzeugaufrufe. Die statisch zugewiesenen Rollen in den Testargumenten sind ausschließlich Testdaten. Im Produkt ist keine Identitätswahl über Startparameter zulässig. [21](21-identitaet.md) prüft die Bindung an eine genehmigte Verbindung. Der Prüfprozess koordiniert hier bewusst die Reihenfolge. Die Dateischreibvorgänge überlappen sich nicht.

Die drei Werkzeuge delegate, list_messages und reply haben verkürzte Eingabeschemata. Die Testdateien bilden nur die für diesen Austausch nötigen Felder ab. Vollständiges V2-Schema, Journal, Cursor, Idempotenz, Übernahme, Widerruf, Systeminstallation und menschliche Entscheidungen sind nachfolgende Aufgaben. Dieser Nachweis ersetzt die Interoperabilitätsmatrix aus [39](../../issues/39-v2-interoperabilitaet-und-v20-abnahme.md) nicht.

## Quellen

- [MCP 2025-11-25, stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports#stdio) für Prozessrichtung und Transport.
- [MCP, Lebenszyklus](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) für die Initialisierung jeder Verbindung.
- [MCP, Werkzeuge](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) für Ermittlung, Aufruf und strukturierte Ergebnisse.
- [Projekt-Lockfile](../../../../package-lock.json) für die verwendete SDK-Version.
