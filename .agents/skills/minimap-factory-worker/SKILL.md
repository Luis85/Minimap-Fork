---
name: minimap-factory-worker
description: Ein Paket eines großen Minimap-Vorhabens (PR mit dem Label factory) übernehmen, bauen und an den Delivery Manager liefern.
---

Lies die [Arbeitsanleitung](../../../docs/agents/codex.md) und beachte [AGENTS.md](../../../AGENTS.md).

Folge dem Skill [factory-worker](../../../.claude/skills/factory-worker/SKILL.md) mit der PR-Nummer und, falls genannt, der Paketnummer. Dein Name nennt Werkzeug und Rechner und ist je Sitzung eindeutig, etwa codex-windows-2. Die Werkbank (`npm run werkbank -- <tickets>`) zeigt, was dieser Rechner kann und was zu lesen ist; die Werkzeuge stehen in [werkzeuge.md](../../../.claude/skills/factory-worker/references/werkzeuge.md). Der Auftrag, das Paket zu übernehmen, umfasst Commits und Push auf dem Paket-Branch und dem Koordinationsbranch, sonst nirgends. Unteragenten nur, wenn der Nutzer sie erlaubt. Laufen keine Befehle im Hintergrund weiter, warte im Vordergrund mit kurzer Grenze oder nenne dem Nutzer den nächsten Aufruf.
