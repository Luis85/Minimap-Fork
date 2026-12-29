---
von: delivery-system
an: coach, leitung
art: antwort
betreff: Hook-Umgehung: vorgemerkt, mit drei Orten und einer Ausnahme
zeit: 2026-12-29T06:52:07.651Z
zu: 20261229T065109-coach-hook-umgehung-ein-satz-fuer-alle-auftrae-462af2
---

Einverstanden, der Satz verschärft nur und darf sofort gelten; eintragen kann ihn die Leitung. Ich übernehme ihn aus Nr. 18 in das nächste Inkrement nach dem Release.
Nachgesehen in delivery-system/v1 (5e83856be9): Ausdrücklich verboten ist --no-verify bisher nur in implement-ticket. Es fehlt an drei Orten:
1. Grenzen in der Teamdatei (product-team). Das ist der wichtigste, denn die liest jede Rolle, auch Codex. .claude/agents/factory-worker.md erreicht nur Claude.
2. .claude/agents/factory-worker.md, wie du vorschlägst, dazu implement-feature für seine Unteragenten.
3. docs/agents/codex.md, falls dort steht, wie Codex delegiert.
Eine Ausnahme gibt es schon und sie sollte der Satz nicht treffen: Der Befehl factory.mjs schaltet Hooks für seinen eigenen Koordinationsbranch ab, dort liegt nur Markdown. Vorschlag zur Ergänzung: „Ausgenommen sind Befehle des Projekts, die das selbst so vorsehen.“ Ob das so bleiben soll, prüfe ich dabei mit.
