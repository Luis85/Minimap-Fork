# Clickdummy: Anmeldekarte (mehrere-konten/25)

Eine Karte für jede Anmeldung, in Einstellungen, Startdialog, Chat und auf dem Handy. Grundlage: [Entwurf](../../specs/konten.md) D31 bis D36.

```sh
npm run clickdummy -- mehrere-konten/anmeldekarte        # Dev-Server mit Neuladen
npm run clickdummy:build -- mehrere-konten/anmeldekarte  # dist/clickdummy.html, öffnet über file:///
```

## Durchklicken

1. `#einstellungen`: „Mit Claude anmelden“ wartet auf den Browser und ist nach drei Sekunden angemeldet. „Code eingeben“ zeigt das Terminal, „Abbrechen“ den Fehlerfall.
2. `#codex-code`: Das Codex-Terminal meldet sich mit Link und Code an, der ChatGPT-Chat hat seine eigene Karte.
3. `#startdialog`: „Starten“ ist frei, sobald Claude angemeldet ist. Der Text bleibt stehen.
4. `#chat-abgelaufen`: Die Nachricht wartet. Nach der Anmeldung schickt „Erneut senden“ sie ab.
5. `#handy`: Link öffnen, Code einfügen, „Anmelden“.

Einzelne Zustände: `#claude-browser`, `#claude-code`, `#claude-fehler`, `#angemeldet`, `#chat-bereit`, `#handy-claude`, `#handy-codex`. Randfälle: `&nur-abo`, `&cli-fehlt`. Englisch: `&lang=en`.

## Echt und erfunden

- Echt sind Stile, Knöpfe und der Wortlaut des Terminals (Claude Code 2.1.358).
- Nachgestellt sind Browser, Terminal, Anmeldung und die Orte um die Karte. Der Code `ABCD-1234` ist das Beispiel aus der Dokumentation von OpenAI.
- Der Weg vom Handy ist ein Entwurf und noch nicht mit einer echten Anmeldung geprüft (Ticket 28).
- Lastdaten gibt es nicht; viele Konten zeigt der [Clickdummy der Kontenliste](../kontenliste/README.md).
