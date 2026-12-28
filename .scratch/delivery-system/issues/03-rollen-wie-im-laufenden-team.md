# 03: Der Team-Skill kennt die heutigen Rollen

**What to build:** `product-team` bringt den Product Owner des Delivery Systems als wählbare Rolle mit und beschreibt Delivery Manager und Agile Coach so, wie der Nutzer sie am 28.12. geklärt hat.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

Plan: [Delivery System](../spec.md) · Entscheidungen D3

**Anlass:** Die Vorlage sagt, der Delivery Manager verantworte „System, Prozess und Delivery Team“. Seit der Klärung verantwortet er die Ausführung der aktuellen Version. Die Rolle `delivery-system` fehlt.

**Wo:** `.claude/skills/product-team/templates/` (`team.json`, `AUFTRAG.md`, `rollen/`), `SKILL.md` Schritt 1.

**Grenzen:** Schlank bleiben. Der Product Owner ist nur sinnvoll, wenn ein Projekt das System selbst weiterentwickelt; der Skill schlägt ihn darum nicht von sich aus vor. Kein kleineres Team wird dadurch größer.

## Abnahmekriterien

- [ ] Die Vorlage `rollen/delivery-system.md` beschreibt Aufgabe und Grenzen wie `.minimap/delivery-system.md`.
  - Prüfung: review · Vergleich beider Texte · manual
- [ ] Delivery Manager und Agile Coach sind in `team.json` und in ihren Vorlagen nach D3 beschrieben; keine zwei Rollen beanspruchen dasselbe.
  - Prüfung: review · Lesen aller Rollen nebeneinander · manual
- [ ] Der Skill schlägt das volle und das kleine Team ohne diese Rolle vor und nennt sie als Zusatz mit einem Satz, wann sie sich lohnt.
  - Prüfung: review · Lesen von Schritt 1 · manual
- [ ] Ein Team ohne die Rolle entsteht ohne Verweis auf sie.
  - Prüfung: standard · Test der erzeugten Aufträge · manual

## Comments
