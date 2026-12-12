# Markdown-Erweiterungen

## Darstellung und Lizenz

Die reguläre Vorschau lädt `preview/markdown-extensions.ts` per dynamischem Import. Der Arbeits-Thread teilt den Parser für Dateien und Nachrichten. Die Agent-Inbox nutzt weiterhin nur den reduzierten Parser. HTML aus der Quelle bleibt maskiert.

Die folgenden Pakete verwenden die MIT-Lizenz, enthalten eigene Typdeklarationen und verlangen Markdown-it ab 15.0.3 innerhalb der Hauptversion 15. Die Projektversion ist 15.0.3.

| Funktion | Paket | Version |
| --- | --- | --- |
| Definitionslisten | `@mdit/plugin-dl` | 1.2.0 |
| Emoji-Kürzel | `@mdit/plugin-emoji` | 1.3.0 |
| Fußnoten | `@mdit/plugin-footnote` | 1.3.0 |
| Markierungen | `@mdit/plugin-mark` | 2.2.0 |
| Tiefstellung | `@mdit/plugin-sub` | 1.2.1 |
| Hochstellung | `@mdit/plugin-sup` | 1.2.1 |
| Aufgaben | `@mdit/plugin-tasklist` | 1.3.1 |

Die Plugins und ihre Abhängigkeiten `@mdit/helper` und `@mdit/plugin-inline-rule` stehen über die Paketliste in `.fallowrc.jsonc` in der Lizenzdatei des Builds. Die sieben Plugins sind im statischen Einstieg durch `scripts/quality/entry-budget.json` ausgeschlossen. Die dortige Byte-Grenze bleibt unverändert.

## Fußnoten und Weblinks

Eine Fußnote zeigt beim Fokussieren oder Zeigen mit der Maus bis zu 240 Zeichen als maskierten Text. Enter springt zum Inhalt, die Rücksprünge führen jeweils zur zugehörigen Erwähnung im selben Artikel. Das funktioniert auch bei mehrfach verwendeten Fußnoten und geteilten Ansichten. Die Weblink-Erkennung verwendet vollständige HTTP- und HTTPS-Adressen. Ein Dateiname wie `README.md` soll keine externe Adresse erhalten.
