# 61: Remote Control schreibt durch das Tor

**What to build:** Die schreibenden Wege der Handyseite rufen Operationen des Katalogs als Art `device`; kein Weg von Remote Control ruft mehr einen Dienst am Tor vorbei.

**Type:** task

**Blocked by:** 53, 60, agent-harness/12, sessions/73

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 92, 99, 148, 149

**Anforderungen:** A3, A11, A24

Regeln, die heute im Adapter entschieden werden: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 6.5.

**Wartet auf:** Pull Request #358 (Remote Control ausbauen) in `main` (E143)

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md), Befunde P1-1 bis P1-7. Die Kriterien dieses Tickets werden nach der Überarbeitung des Entwurfs berichtigt.

## Abnahmekriterien

- [ ] Auftrag, Lenken, Unterbrechen, Antwort auf eine Freigabe, Start einer nativen Session und Eingabe ins Terminal rufen `sessions.send`, `steer`, `interrupt`, `answer`, `start` und `remote.input`.
  - Prüfung: standard · Suche im Code: kein Aufruf von `startNative`, `item.steer` oder `item.answer` im Adapter · manual
- [ ] Für die Art `device` gilt im Handler: Der erste Auftrag und der erste nach einem unbeaufsichtigten Profil laufen im Lesemodus, das Gerät wählt nie Modell oder Profil und lenkt nie in einen unbeaufsichtigten Lauf.
  - Prüfung: critical · Test je Regel · manual
- [ ] In eine Session schreibt ein Gerät nur, wenn kein anderer schreibt (A24).
  - Prüfung: critical · Test mit einem zweiten Schreiber · manual
- [ ] Das dokumentierte Verhalten bleibt: Die Kopplung erlaubt Aufträge, „Zusatzrechte“ erlaubt Freigaben und Tasten, „Sessions starten“ den Start.
  - Prüfung: critical · Test mit und ohne jedes Recht; `docs/remote-control.md` nachgezogen · manual
- [ ] Die Paketprobe für Remote Control läuft gegen die neuen Wege.
  - Prüfung: standard · Lauf der Probe in der CI · manual

## Comments
