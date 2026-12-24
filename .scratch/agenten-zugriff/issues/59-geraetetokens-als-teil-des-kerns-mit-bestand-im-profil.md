# 59: Gerätetokens als Teil des Kerns, mit Bestand im Profil

**What to build:** Die Gerätetokens von Remote Control werden ein Teil des Kerns wie die Client-Tokens: nur als Hash, mit Ablauf, Rechten je Gerät und Ordnermenge, abgelegt im Profil.

**Type:** task

**Blocked by:** 45, app-rahmen/119, workflow-board/68

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 132, 136, 148, 149

**Anforderungen:** A11, A23, A28

**Wartet auf:** Pull Request #358 (Remote Control ausbauen) in `main` (E143)

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md), Befunde P1-1 bis P1-7. Die Kriterien dieses Tickets werden nach der Überarbeitung des Entwurfs berichtigt.

## Abnahmekriterien

- [ ] Der Bestand der Geräte liegt im Profil als Wert, der Rechte trägt; `~/.minimap-remote/` wird einmal übernommen, mit Sicherung. Ein Eintrag, der sich nicht prüfen lässt, wird nicht übernommen.
  - Prüfung: critical · Test mit Daten alter Form und mit einem gefälschten Eintrag · manual
- [ ] Je Gerät stehen Ablauf, die zwei Rechte („Zusatzrechte“, „Sessions starten“) und die Menge seiner Ordner; ändern kann sie nur `owner`.
  - Prüfung: critical · Test je Art von Aufrufer · manual
- [ ] Koppeln, Widerrufen und jede Änderung der Rechte stehen im Journal der Erteilungen.
  - Prüfung: standard · Test: Einträge im Journal · manual
- [ ] Ist die Ablage unlesbar, gilt kein Gerät als gekoppelt.
  - Prüfung: critical · Test mit beschädigter Datei · manual

## Comments
