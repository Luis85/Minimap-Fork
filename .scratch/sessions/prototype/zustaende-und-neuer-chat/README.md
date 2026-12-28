# Entwurf: Zustände eines Chats und neuer Chat

**Ruht seit 28. Dezember 2026.** Der Nutzer hat UX pausiert, hier liegt nur die Vorarbeit. Kein Clickdummy gebaut, nichts entschieden, keine Freigabe zum Beginnen. Vor dem Start fragt der UX Designer den Nutzer.

Grundlage: ADR 0066 (E365 bis E389), sessions/116, agent-inbox/72. Umfang nach Auftrag 1 des Product Managers.

## Umfang

1. **Zustände** in Liste, Kachel und geöffnetem Chat.
2. **Neuer Chat:** Entwurf, Wahl des Agenten, Senden, Wiederkehr nach einem Neustart, „unklar, ob gesendet“.
3. **Zweiter Schritt im selben Entwurf:** Chats aus der Inbox in der Chatliste, mit Herkunft und Filter. Der Nutzer entscheidet 1 und 2 vorher.

Klickbar aus den echten Bausteinen, hell und dunkel, schmal und breit, deutsch und englisch. Am Handy nur dieselben Wörter abgleichen. Nicht dabei: Inbox selbst, Wechsel ins Terminal, fremde Sessions.

Fertig, wenn der Nutzer die Wörter und den Weg bis zum ersten Senden entschieden hat und Leitung und Architekt danach planen können.

## Vorschlag zu den Wörtern

| Heute | Vorschlag | Bedeutung |
| --- | --- | --- |
| läuft | arbeitet | Du musst nichts tun. |
| braucht dich | braucht dich | Ohne dich geht es nicht weiter. |
| frei, beendet | ruht | Du kannst jederzeit weiterschreiben. |

- „Neue Antwort“ ist ein Zusatz, kein vierter Zustand: Ein Chat kann ruhen und eine ungelesene Antwort haben. Er ersetzt das grüne Zeichen von „frei“.
- „Wartet“ meiden: Das Wort steht heute auch für Limits und Verbindungen.
- „Chat“ statt „Session“ in der Oberfläche.
- Nimmt der Nutzer das an, ändern sich `PRODUCT.md` und `GLOSSARY.md`; dort stehen genau vier Statuswörter fest.

## Beobachtet

Browserfassung mit Beispieldaten, vier Ansichten. Eigene Einschätzung, keine Rückmeldung von Anwendern.

- „Neue Session“ startet mit einem Klick sofort und zeigt fünf technische Schritte.
- Die Übersicht hat einen Knopf „Beendet“. Er verliert seinen Sinn, wenn Chats nicht mehr enden.
- Die eingeklappte Hauptnavigation zeigt 14 Symbole ohne Beschriftung.
- „Harness-Details“, „Autopilot“ und „Kosten“ stehen gleich groß über den Sessions.
- Die leere Inbox bietet „Agent anlegen“ an und sagt nicht, wofür sie da ist.

## Danach

1. Wechsel zwischen Chat und Terminal, fremde Sessions zulassen und übernehmen. Zeigen, dass die Leitplanken im Terminal nicht gelten.
2. Inbox als Post mit Fäden, dazu die Namen „Agenten“, „Fremde Programme“ und „Minimap-Agent“.
3. Kinder und Nachfolger, zuletzt Cloud-Verweise.
