# Minimap Studio: Abnahme der gebauten Tickets

Stand 27.12.2026 · gehört zum [Epic-Plan](minimap-studio.md) · geschlossen wird ein Ticket nur vom Nutzer

Von 67 Tickets in der Prüfspalte haben 55 alle Kriterien abgehakt. Bei 12 Tickets im Design Studio sind zusammen 23 Kriterien offen. Kein Ticket trägt bisher ein Review-Urteil. Grundlage sind die Häkchen und Belege in den Tickets; die App wurde für diese Übersicht nicht gestartet.

| Runde | Tickets | Stand | Vorher klären |
| --- | --- | --- | --- |
| 1 · Designsysteme | 11: design-systems/03–12, 14 | alle Kriterien mit Beleg | nichts |
| 2 · Research und Personas | 8: agents-actors-and-personas/29–33, 36–38 | alle Kriterien abgehakt, ohne Belegzeile | [#354](https://github.com/MichaelKayos/Minimap/issues/354) und [#355](https://github.com/MichaelKayos/Minimap/issues/355): Nachtlauf auf macOS am 24.12. rot, betrifft 31 und 37 |
| 3 · Produktmodell | 31: studio-ecs/01–04, 06, 08–14, 16, 17, 24, 33, 36, 37, 39, 49–56, 58, 60, 64, 66 | alle Kriterien mit Beleg | nichts |
| 3b · Ereignisse und Wächter | 2: studio-ecs/05, 07 | alle Kriterien mit Beleg, Status `needs-info` | 05 wartet auf erweiterungen/51 und testarchitektur/95, 07 auf 05 |
| 4a · Design Studio, vollständig | 3: design-studio/09, 13, 28 | alle Kriterien abgehakt, ohne Belegzeile | nichts |
| 4b · Design Studio, mit Lücken | 12: design-studio/08, 10–12, 14–20, 24 | 23 offene Kriterien | je Lücke entscheiden, siehe unten |

Geprüft wird auf dem Stand von [#369](https://github.com/MichaelKayos/Minimap/pull/369), nicht auf `main`. Vor Runde 4 den Fehler [design-studio/41](../issues/41-rueckmeldung-speichern-haelt-minimap-an.md) nachprüfen: Eine präparierte Rückmeldung hielt Minimap beim Speichern an. Laut Commits ist das in #369 behoben, das Ticket ist noch offen.

## Von Hand prüfen

**Runde 1.** Im Studio ein Designsystem anlegen und als Standard setzen. Einen Prototyp damit verknüpfen, in `DESIGN.md` eine Farbe ändern und prüfen, dass der Prototyp ihr folgt. Eine Leitlinie ändern, „Übernehmen“ und „Ignorieren“ ausprobieren. Zuletzt das Designsystem löschen und den Prototyp umhängen.

**Runde 2.** Die Schritte stehen in [Research-Pool in der App](../../../docs/produktstudio.md#research-pool-in-der-app): Notiz anlegen, zwei Personas zuordnen, Persona ändern und freigeben, Beleg einordnen, Erkenntnis ins Feedback übernehmen. Dazu ein Interview beginnen, Minimap schließen und es fortsetzen.

**Runde 3.** Unter Produktmodell → Regeln eine Kopie mit Mindestabstand 32 anlegen und mit 95 und 64 Punkten samt Schlüssel prüfen. Speichern, aktivieren, zurücksetzen. Danach eine Spur festhalten und mit einer anderen Regel vergleichen. Von der Projektkarte über Ticket 19 „Im Studio öffnen“ und zurück. Weitere Schritte: [Revisionen und Regeln](../../studio-ecs/research/revisionen-und-regeln.md).

**Runde 4.** Einen Clickdummy öffnen, ein Element markieren, eine Rückmeldung schreiben, den Auftrag an eine Session senden und das Ergebnis prüfen.

## Lücken in Runde 4b

Die Gründe stammen aus den Kommentaren vom 12. und 13. Dezember. Ob spätere PRs einzelne Lücken schon geschlossen haben, ist noch zu prüfen, vor allem bei den nativen Sessions.

| Thema | Tickets | Offene Kriterien | Vermerkter Grund |
| --- | --- | --- | --- |
| Native Agenten-Sessions | 08, 16 | 3 | Native Sessions fehlten beim Bau |
| Werkzeugzugang der Agenten | 20, 24 | 5 | Im Paket fehlt das Werkzeug, die Pipe unter Windows ist nicht auf den eigenen Nutzer beschränkt |
| Ansicht, Isolation und Skalierung | 10, 11, 12, 14 | 8 | Teils nicht gemessen, vor allem unter Windows |
| Rückmeldung, Auftrag, Ergebnis | 15, 17, 18 | 4 | Marker nur auf dem eingefrorenen Bild, Vorschau ohne Belege |
| Wiederfinden von Stellen | 19 | 3 | Sicherheitsrand 8,4 statt mindestens 10 Punkte |

**Vorschlag:** Je Lücke am Code nachsehen, dann entweder das Kriterium belegen, ein Folgeticket ab `design-studio/42` anlegen oder das Ticket zurückgeben. Die Sicherheitslücken aus 20 und 24 gehören zu Schnitt S3.
