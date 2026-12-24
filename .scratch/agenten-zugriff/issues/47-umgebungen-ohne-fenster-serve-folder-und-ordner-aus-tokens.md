# 47: Umgebungen ohne Fenster: `serve --folder` und Ordner aus Tokens

**What to build:** Ein Kern ohne Fenster bedient die Ordner, die `minimap serve --folder` nennt, und die, für die ein gültiges Client-Token vorliegt, sobald ein Aufruf sie nennt.

**Type:** task

**Blocked by:** 32, 35

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 80

**Anforderungen:** A1, A4

## Abnahmekriterien

- [ ] `minimap serve --folder <Ordner>` (mehrfach möglich) öffnet diese Umgebungen ohne Fenster; `core.status` nennt sie.
  - Prüfung: standard · E2E gegen ein eigenes Profil mit zwei Ordnern · manual
- [ ] Ein Aufruf mit gültigem Client-Token für einen noch nicht offenen Ordner öffnet dessen Umgebung. Ohne gültiges Token öffnet der Kern keinen Ordner.
  - Prüfung: critical · Test: Aufruf mit falschem Token, danach ist keine Umgebung offen · manual
- [ ] Ohne offene Umgebung antworten nur die Operationen für das ganze Profil; alle anderen mit einem geschlossenen Grund.
  - Prüfung: standard · Test gegen `core.status` und eine Operation eines Ordners · manual
- [ ] Tokens je Session hängen ohne Fenster an diesen Ordnern statt an den Seiten der Fenster (`WindowRegistry.environmentPages()`).
  - Prüfung: review · Test: Token für einen Ordner ohne Fenster wird ausgestellt und vom Tor angenommen · manual

## Comments
