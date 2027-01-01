# 518: Die wichtigste Frage je Agent auf dem Handy finden

**What to build:** Den Agenteneinstieg aus 332 mit persönlichen Zeilen, Vorschau und Profil nach Stand 09 ergänzen.

**Type:** task

**Blocked by:** 526

**Status:** needs-triage

Plan: [Agentenzentrierte Chats](../specs/zielbild/system-design/stand-09/implementierungsplan.md)

[Stand 09](../specs/zielbild/system-design/stand-09/README.md) · [Prüfwege](../specs/zielbild/system-design/stand-09/abnahme.md)

**Anforderungen:** A1, A2, A7

## Umsetzung

SessionList.vue, ChatFilters.vue und AgentRow.vue nutzen. Mit dem Umschalter aus 325 und dem Bildbaustein aus 282 abstimmen. Den bisherigen Baum nicht duplizieren.

## Abnahmekriterien

- [ ] Name, Rolle und Bild bleiben beim Projektwechsel stabil. Ein fehlendes Bild hat einen lesbaren Ersatz. Das Profil öffnet sich über Bild oder Namen im Kopf der Agentenansicht.
  - Prüfung: critical · Komponententest mit fehlendem Bild und langem Namen · studio
- [ ] Mias eigene Frage von gestern gewinnt gegen eine neue Antwort. Nach ihrer Klärung erscheint die jüngste offene Frage einer Teilnahme, danach die neueste Aktivität. Gleichstand hat eine stabile Reihenfolge.
  - Prüfung: critical · Unit-Test mit drei Aktivitäten und Zeitgleichheit · studio
- [ ] Ungelesen und offene Fragen lassen sich getrennt filtern. Eine geteilte Session zählt am Reiter einmal. Lesen bei Noah aktualisiert auch Mia und beantwortet keine Frage.
  - Prüfung: critical · Integrationstest mit zwei Perspektiven · studio
- [ ] Der Wechsel zum Baum und zurück erhält Projekt, Favoriten, eigene Reihenfolge, Filter und Scrollposition. Fehlende Zuordnungen bleiben auffindbar.
  - Prüfung: critical · Mobiler Navigationstest einschließlich leerer Liste · studio

## Comments
