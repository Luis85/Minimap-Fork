---
stage: verify
---

# 535: Eine bestehende Session an einen Agenten hängen

**What to build:** Der Nutzer hängt Sessions, die noch keinen Agenten haben, an einen Agenten des Projekts. Danach stehen sie bei diesem Agenten statt unter „Ohne Zuordnung“.

**Type:** task

**Blocked by:** –

**Status:** ready-for-agent

Verwandt: #455 (Agenten-Chats am Handy), 526 (Zuordnung im großen Plan), 519, 210 (eigene Gruppen), 534

## Anlass

Der Nutzer am 31.12.2026: „ich muss bestehende sessions an einen agent hängen können wenn sie noch keinen agent haben. Das muss Asap möglich sein“

**Nutzen:** Laufende Arbeit findet sich beim zuständigen Agenten, ohne neu anzufangen.

## Befund

**Belegt** (nur gelesen, `main` auf `c192afbe31`): Einem Agenten gehören heute nur Gespräche aus der Inbox (`lead`, `owned-sessions.ts`). Normale Sessions liefern keine Agentenadresse; gruppiert „Nach Agent“ stehen sie alle unter „Ohne Zuordnung“ (`session-groups.ts`).

## Was es bedeutet, und was nicht

Die Zuordnung sagt, zu wem die Session gehört. Verlauf, Anbieter, Modell, Worktree und Rechte bleiben, wie sie sind; eine laufende Antwort läuft weiter. Anweisungen und Wissen des Agenten wirken in dieser Session **nicht** von selbst, und es geht keine Nachricht an ihn. Ob das später dazukommt, entscheidet der Nutzer getrennt.

## Abnahmekriterien

- [x] Im Menü einer Session ohne Agenten steht „An einen Agenten hängen“. Es öffnet die Agenten desselben Projekts, ein Tipp ordnet zu, und die Seite sagt es.
  - Prüfung: critical · Komponententest · Nutzer
  - Beleg: `SessionAgents.test.ts` „hängt ein Tipp das ganze Gespräch an“; Bilder im Pull Request
- [x] Auf der Seite des Agenten lassen sich mehrere Sessions ohne Agenten auf einmal auswählen und anhängen. Zugeordnete stehen dort mit in der Liste und nach „Nach Agent“ gruppiert unter seinem Namen.
  - Prüfung: critical · Komponententest · Nutzer
  - Beleg: `SessionAgents.test.ts` „hängt mehrere auf einmal an“ und „gruppiert nach Agent“
- [x] Eine Session hat höchstens einen Agenten. Hat sie schon einen, bietet Minimap nur „Vom Agenten lösen“ an; ein zweites Gerät, das gleichzeitig zuordnet, bekommt eine klare Meldung statt eines stillen Überschreibens.
  - Prüfung: critical · Vertragstest mit zwei Geräten
  - Beleg: `agent-sessions.test.ts` „überschreibt keinen anderen Agenten“ mit zwei gekoppelten Geräten
- [x] Die Zuordnung liegt auf dem Rechner, nicht auf dem Handy: Sie gilt auf allen Geräten und übersteht Neustart, Archivieren und Umbenennen der Session oder des Agenten.
  - Prüfung: critical · Integrationstest mit Neustart
  - Beleg: `chat-list.test.ts` (neu geöffnete Ablage), `agent-sessions.test.ts` „bleibt nach Umbenennen und Archivieren“, `SessionAgents.test.ts` „folgt einem neuen Namen“
- [x] Es gilt für jede Session, die in der Liste steht, auch für laufende und für solche im Terminal. Geht es bei einer Art nicht, steht der Grund da.
  - Prüfung: critical · Vertragstest je Art
  - Beleg: `agent-sessions.test.ts` „geht bei jeder Session der Liste“; geschlossenes Projekt nennt den Grund (`SessionAgents.test.ts`)
- [x] Zuordnen ändert nichts am Lauf: keine Nachricht, kein Start, keine anderen Rechte, kein anderes Modell.
  - Prüfung: critical · Test: Verlauf und Einstellungen vorher und nachher gleich
  - Beleg: `agent-sessions.test.ts` „ändert am Lauf nichts“
- [x] Wird der Agent entfernt, steht die Session wieder unter „Ohne Zuordnung“; nichts geht verloren. Zwei gleichnamige Agenten bleiben getrennt.
  - Prüfung: critical · Unit-Test
  - Beleg: `agent-sessions.test.ts` „gibt eine Session frei“, `SessionAgents.test.ts` „trennt zwei gleichnamige Agenten“
- [x] Nur ein Gerät, das Chats ordnen darf, darf zuordnen. Agenten und Sessions anderer Projekte sieht es dabei nicht.
  - Prüfung: critical · Vertragstest
  - Beleg: `agent-sessions.test.ts` „braucht das Recht“, „nimmt nur Agenten des eigenen Projekts“, `SessionAgents.test.ts` „bietet nur an, was zu keinem Agenten gehört“

## Comments

- 31.12.2026, 15:19 Uhr, Projektleitung: Angelegt, dringend. Annahme: Es geht zuerst um das Ordnen. Agenten ordnen über CLI und MCP kommt mit 533, damit dieses klein bleibt.
- 31.12.2026, Umsetzung: Gebaut. Gespeichert neben Favorit und Gruppe in `chat-list.json`. Einmal unabhängig gegengelesen; behoben: Projekt nach Kennung statt nach Name, mehrere offene Arbeitskopien, deaktivierte Agenten behalten ihre Sessions, ein zweiter Auftrag wartet statt zu verschwinden.
  Bekannte Grenzen: Bekommt eine Session eine neue Kennung (im Terminal gegabelt oder in einem neuen Chat fortgesetzt), beginnt sie ohne Agenten, wie bei Favorit und Gruppe. Gespeichert ist die Adresse ohne Projekt; wechselt eine Session das Projekt und gibt es dort dieselbe Adresse, gilt sie dort.
