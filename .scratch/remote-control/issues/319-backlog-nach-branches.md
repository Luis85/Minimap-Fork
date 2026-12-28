---
stage: verify
---

# 319: Backlog: Ansicht „Nach Aufbau“

**What to build:** Eine dritte Sortierung zeigt den Baum aus Git: Jeder Pull Request steht unter dem, in dessen Branch er geht. Sie ist nur zum Lesen.

**Type:** task

**Blocked by:** 317

**Status:** ready-for-agent

Meldung: FB-117 · Verwandt: 317, #385 (Stapel), 312 (veralteter lokaler Stand)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Backlog-Konzept (`prototype/backlog-konzept/konzept.md`), vom Nutzer am 27.12.2026 nach dem Clickdummy bestätigt.

**Nutzen:** Man sieht, was worauf aufbaut, ohne die eigene Ordnung zu verlieren.

## Befund

- Konzept K10, Entscheidung E9. Der Baum entspricht dem Stapel aus #385 und soll dieselben Daten nutzen.
- Befund des Konzepts vom 27.12.2026: 68 von 70 Datensätzen nennen „main“ als Ziel, auf GitHub zielt nur einer der 28 offenen Pull Requests auf main.

## Abnahmekriterien

- [x] Jeder Pull Request steht unter dem offenen Pull Request, dessen Quell-Branch sein Ziel-Branch ist.
  - Prüfung: critical · Unit-Test
- [x] Wer in einen Branch ohne offenen Pull Request geht, steht oben unter dem Namen dieses Branches, etwa „main“. Ein Kreis führt nicht zu einer Endlosschleife oder fehlenden Einträgen.
  - Prüfung: critical · Unit-Test
- [ ] Die zweite Zeile nennt statt der Aktivität das Ziel: „auf #372“ oder „auf main“. Ab der sechsten Ebene wächst der Einzug nicht weiter.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Geschwister stehen nach letzter Aktivität. Auf- und Zugeklapptes merkt sich diese Ansicht getrennt vom eigenen Baum.
  - Prüfung: standard · Komponententest
- [x] Kein Ziehen und kein Unterordnen; langes Drücken sagt, warum. Nichts hier ändert Ziel oder Branch.
  - Prüfung: critical · Komponententest
- [x] Eigener Baum und eigene Reihenfolge bleiben beim Wechseln unverändert.
  - Prüfung: standard · Komponententest
- [x] Weichen Datensatz und GitHub ab, gilt GitHub. Ändert sich ein Ziel, stimmt der Baum nach dem nächsten Abgleich.
  - Prüfung: critical · Unit-Test

## Comments

- 27.12.2026, Feedback: Dass GitHub bei Abweichung gilt, ist eine Annahme aus dem Konzept. Den Kreis habe ich ergänzt.
- 27.12.2026, Projektleitung: Freigegeben für Etappe 3 (#387), gebaut nach 313 und Etappe 2.
- 27.12.2026, Projektleitung: Vorgezogen: Der Nutzer will das neue Backlog vor dem Chatbaum. Gebaut von der Umsetzung direkt in #372, nach 313 und 312; Etappe 2 ist keine Bedingung mehr.
- 27.12.2026, Feedback: **Nach der Freigabe geändert** (erweitertes Konzept, FB-118): Die Ansicht heißt „Nach Aufbau“. Inhalt unverändert, nur der Dateiname nennt noch den alten Namen.
- 27.12.2026, Projektleitung: Die Änderung nach FB-118 ist freigegeben.
- 28.12.2026, Umsetzung: Gebaut. Bild: `bilder/319-aufbau.png` (390 px deutsch, 320 px englisch, sieben Ebenen).
  - **Quelle:** Der Rechner schickt je Zeile Quell- und Ziel-Branch. Nennt GitHub ein anderes Ziel als der Datensatz, gilt GitHub, auch in den Einzelheiten; die Datei bleibt unverändert.
  - **Kreis:** Einer der Beteiligten steht oben unter dem Namen seines Ziel-Branches, die übrigen darunter.
  - **Forks** nennen ihren Branch nicht: Er kann heißen wie einer von hier, etwa „main“.
  - **Mit Schalter oder Stufe** ist die Liste wie bisher flach und nach Aktivität; dort bleibt auch das Ordnen über „⋯“.
  - Bei 320 px rutscht das Ziel in eine eigene Zeile, wenn es sonst abgeschnitten wäre.
- 28.12.2026, Umsetzung: `Entwurf grün` auf `e8fd4e3870` (Lauf 52224741202), läuft in der App. Belegt: 1, 2, 4, 5, 6, 7 (`pull-stack.node.test.ts`, `stack-target.test.ts`, `PullStack.test.ts`). Offen: 3 am iPhone, auch die Ebenen ab der sechsten.
