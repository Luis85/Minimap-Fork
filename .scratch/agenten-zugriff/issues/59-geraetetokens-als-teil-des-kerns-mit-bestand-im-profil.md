# 59: Gerätetokens als Teil des Kerns, mit Bestand im Profil

**What to build:** Die Gerätetokens von Remote Control werden ein Teil des Kerns wie die Client-Tokens: nur als Hash, mit Zeit der Kopplung, Ablauf und Rechten je Gerät, abgelegt im Profil und gegen das Journal abgeglichen.

**Type:** task

**Blocked by:** 45, app-rahmen/119, workflow-board/68

**Status:** needs-info — der Entwurf hat die zweite Prüfung nicht bestanden

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 132, 136, 148, 149, 169, 187

**Anforderungen:** A11, A23, A28

Abgleich, Frist und Umzug gegen den Code von heute und von #358: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 14. Zertifikat und Schlüssel bleiben unter `~/.minimap-remote/` (Teil 15). Ein Gerät ist an keinen Ordner gebunden (E148). Aus E169 und E149 abgeleitet, vom Nutzer nicht eigens entschieden: „ein Recht ohne Zeile gilt als aus“ (Kriterium 3) und die Verwaltung ohne laufenden Server (Kriterium 7). Das neue Koppeln nach dem Umzug (Kriterium 5) hat der Nutzer mit E187 entschieden. Stand je Befund der ersten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 18.

**Baut auf:** Pull Request #358 (Remote Control), seit dem 24. Dezember in `main`

**Zweite Prüfung nicht bestanden (24. Dezember 2026):** Fünf neue Befunde der Stufe P1, und zwei der ersten Prüfung sind nur zum Teil behoben (erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md)). Die Kriterien können sich noch ändern; gebaut wird erst, wenn die Befunde geklärt und erneut geprüft sind oder der Nutzer das Gate überspringt.

## Abnahmekriterien

- [ ] Der Bestand der Geräte liegt im Profil als Register, das Rechte trägt. Je Gerät stehen Kennung, Hash, Zeit der Kopplung, Ablauf und die zwei Rechte („Zusatzrechte“, „Sessions starten“); ändern kann sie nur `owner`.
  - Prüfung: critical · Test je Art von Aufrufer · manual
- [ ] Koppeln, Widerrufen und jede Änderung eines Rechts schreiben eine Zeile ins Journal der Erteilungen, mit Kennung und Hash des Geräts, nie mit dem Token.
  - Prüfung: standard · Test: Einträge im Journal; Test sucht das Token · manual
- [ ] Beim Start und bei jedem Einschalten von Remote Control gleicht der Kern den Bestand mit dem Journal ab (E169): Ein Eintrag ohne Zeile seiner Kopplung gilt nicht, auch wenn nur sein Hash abweicht; ein Recht ohne Zeile seiner Erteilung gilt als aus. Der Abgleich liest auch die gedrehten Dateien des Journals. Das Fenster nennt solche Einträge als Wort.
  - Prüfung: critical · Test mit einem fremden Eintrag, mit geändertem Hash und mit einem von Hand gesetzten Recht; Test: Eine Kopplung gilt weiter, nachdem das Journal gedreht wurde · manual
- [ ] Die Frist eines Tokens ist beim Lesen auf 90 Tage ab der Zeit der Kopplung aus dem Journal begrenzt; ein späterer Ablauf in der Datei wird gekürzt, nicht übernommen (E169).
  - Prüfung: critical · Test mit einem verlängerten Ablauf · manual
- [ ] Umzug: Die Datei unter `~/.minimap-remote/` wird einmal gelesen. Für ihre Einträge gibt es keine Kopplung im Journal, also gilt keiner (E169): Jedes Gerät koppelt einmal neu, und das Fenster sagt das als Wort. Die alte Datei wird im Profil gesichert und am alten Ort gelöscht (A28); ein älterer Build findet dort keinen Bestand mehr.
  - Prüfung: critical · Test mit Daten beider alter Formen; Test: alte Datei weg, Sicherung im Profil · manual
- [ ] Ist die Ablage unlesbar, gilt kein Gerät als gekoppelt.
  - Prüfung: critical · Test mit beschädigter Datei · manual
- [ ] Geräte auflisten, entfernen und ihre Rechte ändern geht auch, während Remote Control aus ist. Ein Widerruf oder Entzug gilt für den nächsten Aufruf und beendet offene Ströme des Geräts sofort.
  - Prüfung: standard · Test bei ausgeschaltetem Server; Test: Strom endet beim Entzug · manual

## Comments
