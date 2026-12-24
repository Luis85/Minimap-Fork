# 49: Art `device` am Tor für ein gekoppeltes Gerät

**What to build:** Ein Aufruf eines gekoppelten Geräts kommt als Art `device` mit der Kennung des Geräts am Tor an und darf nur die feste Liste von Operationen aus E148 rufen.

**Type:** task

**Blocked by:** 43, 51, 59

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 91, 95, 107, 148

**Anforderungen:** A3, A11, A23

**Wartet auf:** Pull Request #358 (Remote Control ausbauen) in `main` (E143)

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md), Befunde P1-1 bis P1-7. Die Kriterien dieses Tickets werden nach der Überarbeitung des Entwurfs berichtigt.

## Abnahmekriterien

- [ ] Ein Gerätetoken ergibt einen Aufrufer der Art `device` mit der Menge seiner Ordner; ein abgelaufenes oder widerrufenes Token ergibt keinen Aufrufer.
  - Prüfung: critical · Test mit gültigem, abgelaufenem und widerrufenem Token · manual
- [ ] Die feste Liste steht als Daten am Tor, in drei Teilen: mit Kopplung (Sessions lesen und beobachten, senden, lenken, unterbrechen, Pull Requests lesen, `remote.screen`), mit „Zusatzrechte“ (`sessions.answer`, Tasten und Text über `remote.input`), mit „Sessions starten“ (`sessions.start` für native Sessions).
  - Prüfung: critical · Test je Operation und je Recht · manual
- [ ] Eine Operation außerhalb der Liste weist das Tor für `device` mit einem geschlossenen Grund ab, mit jedem Recht.
  - Prüfung: critical · Test mit `settings.set`, `catalog.list` und `sessions.end` · manual
- [ ] Ein Gerät liest in jedem seiner Ordner; schreiben und starten kann es nur in einer offenen Umgebung, und ohne Fenster unter `minimap serve` nur lesen.
  - Prüfung: critical · Test mit geschlossener Umgebung und ohne Fenster · manual
- [ ] Liegt der Ordner des Ziels nicht in der Menge des Geräts, antwortet das Tor `outside-scope`.
  - Prüfung: critical · Test mit zwei Ordnern · manual

## Comments
