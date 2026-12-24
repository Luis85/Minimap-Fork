# 40: Studio lesen: Designsysteme beobachten

**What to build:** Die Designsysteme einer Umgebung sind als Strom über Fenster, CLI und MCP lesbar.

**Type:** task

**Blocked by:** agenten-zugriff/54, agenten-zugriff/38, workflow-board/68, 32

**Status:** needs-info — Entscheidung zu Frage S4 fehlt: Darf das Lesen der Designsysteme `tokens.css` und Token-Blöcke nachziehen, oder zieht der Kern sie getrennt vom Lesen nach?

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 127, 97, 107

**Anforderungen:** A2, A4, A5

Einträge (1): `studioDesignSystems.show`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/c-studio.md), Gruppe ST-1 (Frage S4). Seitenast der Kette: Keine andere Gruppe wartet darauf. Der Eintrag trägt im Vertrag bewusst kein `reads`: Das Lesen erzeugt heute `tokens.css` und Token-Blöcke. E127 nennt Frage S4 nicht.

## Abnahmekriterien

- [ ] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
- [ ] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
- [ ] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
- [ ] Ein Aufrufer unter der Stufe der Tabelle wird mit einem geschlossenen Grund abgewiesen; keine Antwort enthält ein Geheimnis (Schlüssel, Token).
  - Prüfung: standard · Test je Art von Aufrufer und Stufe · manual
- [ ] Was heute nur als Ereignis antwortet, antwortet als Ergebnis oder als Strom mit Momentaufnahme; ein Paar aus Beobachten und Abbestellen wird ein Strom.
  - Prüfung: standard · Test je betroffener Operation · manual
- [ ] `tokens.css` und die Token-Blöcke werden so nachgezogen, wie die Entscheidung zu Frage S4 der Tabelle es nennt; die Entscheidung steht mit Nummer im Plan.
  - Prüfung: critical · Entscheidung im Plan; Test nach ihrem Wortlaut · manual

## Comments
