# Überblick

Den Faden verloren? Lies die [Roadmap](roadmap.md) und starte dann:

```powershell
npm run ueberblick
```

| Frage | Antwort |
| --- | --- |
| Was kommt jetzt, was danach, was nicht? | [Roadmap](roadmap.md) |
| Wo stehen wir? | `npm run ueberblick` |
| Was ist neu, seit ich weg war? | `npm run ueberblick -- neu` (sieben Tage, sonst `--seit <Datum>`) |
| Was wartet auf mich? | `npm run ueberblick -- entscheidungen` |
| Was war letzte Woche? | [Wochen](wochen/) |
| Wie funktioniert dieser Teil? | [Themen](themen/) |
| Sind diese Dokumente aktuell? | `npm run ueberblick -- pruefen` |

Der Skill `keep-overview` pflegt die Dokumente. Sag ihm einfach: „Ich habe den Überblick verloren.“ Der Stand wird jedes Mal berechnet und nicht eingecheckt; [warum](../../.scratch/projektkarte/specs/ueberblick-behalten.md#entscheidungen).
