---
stage: build
---

# 16: Befehle in nativen Chats, am Rechner und vom Handy

**What to build:** Ein neuer nativer Chat darf Dateien ändern und Befehle ausführen, jeweils nach Freigabe. Eine Freigabe gilt einmal oder für genau diesen Befehl, bis der Chat schließt. Das gilt am Rechner und für Chats, die das Handy beginnt.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Von der Idee zum Pull Request](../specs/idee-bis-pr.md) · Entscheidungen 12, 13, 14

**Anforderungen:** A5

## Abnahmekriterien

- [x] Ein neuer nativer Chat beginnt mit „Erst fragen“, wo der Anbieter Befehle freigeben lässt, sonst mit „Mit Dateifreigabe“, sonst mit „Nur lesen“; „Nur lesen“ bleibt wählbar.
  - Prüfung: critical · Unit-Test der Vorgabe je Anbieterfähigkeit · manual
- [x] „Für diese Session erlauben“ gibt danach nur genau denselben Befehl frei; jeder andere fragt, auch wenn er mit dem erlaubten beginnt.
  - Prüfung: critical · Unit-Test von Regel und Hauptprozess · manual
- [x] Die Erlaubnis endet mit dem Chat und wird nie gespeichert.
  - Prüfung: critical · Unit-Test mit Neustart · manual
- [x] Das Handy startet mit „Nur lesen“ oder „Erst fragen“, und Folgeaufträge behalten die Wahl; weitere Berechtigungen lehnt der Rechner ab.
  - Prüfung: critical · Test des Starts am Hauptprozess · manual
- [x] Ein Handy mit dem Recht „Freigaben und Terminaleingaben“ kann einen Befehl einmal oder für die Session erlauben.
  - Prüfung: standard · Komponententest der Handyseite · studio
- [x] Automationen, Reviews, Mail und Delegation bleiben lesend.
  - Prüfung: critical · bestehende Tests bleiben unverändert grün · manual
- [ ] Ein eingereihter Folgeauftrag geht bei „Erst fragen“ nach einem erfolgreichen Abschluss von selbst ab; Ablehnen, Schließen und ein gescheitertes Werkzeug pausieren.
  - Prüfung: critical · Unit-Test von Oberfläche und Hauptprozess · manual

## Comments

- 24.12.2026, Nutzer: „Ich brauche außerdem auch bash zugriff in chats die ich remote starte, generell brauchen auch native-sessions bash zugriff.“
- 24.12.2026, Nutzer: Folgeaufträge sollen bei „Erst fragen“ von selbst abgehen (Entscheidung 15 im Plan).
- 24.12.2026, `Entwurf grün` für `a9446fee3` ([CI-Lauf 51668726405](https://github.com/MichaelKayos/Minimap/actions/runs/51668726405)). Belege in der Reihenfolge der Kriterien: `native-options.node.test.ts`; `sessions/native-grants.test.ts` („nur genau denselben Befehl“, auch mit angehängtem `&& …`); ebenda („speichert sie nie und verwirft sie beim Schließen“); `remote-control/session-start.test.ts`; `PhoneApp.test.ts` und `native-state.test.ts`; Automationen, Reviews, Mail und Delegation: ihre Tests sind unverändert grün.
- Bleibt in „Umsetzen“: `quality:change` lief wegen des knappen Speichers nicht, Komplexität und CRAP misst erst der volle Lauf auf dem fertigen Pull Request. Von Hand ungeprüft: Freigabe mit einem echten Anbieter vom Handy.
