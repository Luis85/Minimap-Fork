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

- [ ] Im Menü einer Session ohne Agenten steht „An einen Agenten hängen“. Es öffnet die Agenten desselben Projekts, ein Tipp ordnet zu, und die Seite sagt es.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Auf der Seite des Agenten lassen sich mehrere Sessions ohne Agenten auf einmal auswählen und anhängen. Zugeordnete stehen dort mit in der Liste und nach „Nach Agent“ gruppiert unter seinem Namen.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Eine Session hat höchstens einen Agenten. Hat sie schon einen, bietet Minimap nur „Vom Agenten lösen“ an; ein zweites Gerät, das gleichzeitig zuordnet, bekommt eine klare Meldung statt eines stillen Überschreibens.
  - Prüfung: critical · Vertragstest mit zwei Geräten
- [ ] Die Zuordnung liegt auf dem Rechner, nicht auf dem Handy: Sie gilt auf allen Geräten und übersteht Neustart, Archivieren und Umbenennen der Session oder des Agenten.
  - Prüfung: critical · Integrationstest mit Neustart
- [ ] Es gilt für jede Session, die in der Liste steht, auch für laufende und für solche im Terminal. Geht es bei einer Art nicht, steht der Grund da.
  - Prüfung: critical · Vertragstest je Art
- [ ] Zuordnen ändert nichts am Lauf: keine Nachricht, kein Start, keine anderen Rechte, kein anderes Modell.
  - Prüfung: critical · Test: Verlauf und Einstellungen vorher und nachher gleich
- [ ] Wird der Agent entfernt, steht die Session wieder unter „Ohne Zuordnung“; nichts geht verloren. Zwei gleichnamige Agenten bleiben getrennt.
  - Prüfung: critical · Unit-Test
- [ ] Nur ein Gerät, das Chats ordnen darf, darf zuordnen. Agenten und Sessions anderer Projekte sieht es dabei nicht.
  - Prüfung: critical · Vertragstest

## Comments

- 31.12.2026, 15:19 Uhr, Projektleitung: Angelegt, dringend. Annahme: Es geht zuerst um das Ordnen. Agenten ordnen über CLI und MCP kommt mit 533, damit dieses klein bleibt.
