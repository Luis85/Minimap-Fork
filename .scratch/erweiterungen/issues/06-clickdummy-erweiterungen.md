# 06: Clickdummy: Einstellungsseite, Liste der Erweiterungen, Vertrauensfrage, Fehlermeldung

**What to build:** Clickdummy im echten Stil der App für die app-weite Einstellungsseite mit der Liste der Erweiterungen (Kern und Nutzer, Ein/Aus, Status als Wort, Abschnitt je Erweiterung), die Vertrauensfrage je Ordner, die leise Meldung einer abgeschalteten Erweiterung und den abgesicherten Start.

**Type:** prototype

**Status:** ready-for-human

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md).

## Abnahmekriterien

- [ ] Clickdummy unter `prototype/erweiterungen/` mit dem Skill `ui-clickdummy`.
- [ ] Zeigt: Liste mit Ein/Aus für optionale Kern-Erweiterungen, feste Kernteile nicht schaltbar (Q11); Status je Erweiterung als Wort (an, aus, braucht X, fehlgeschlagen, nicht vertraut); Einstellungen aus Schema.
- [ ] Zeigt die Vertrauensfrage beim Öffnen eines Ordners mit Erweiterungen und erneut nach einer Änderung (Q7).
- [ ] Zeigt die leise Meldung nach dem Abschalten einer abgestürzten Erweiterung und den Einstieg in den abgesicherten Start (Q23).
- [ ] Vom Product Owner abgenommen; Texte de/en festgelegt.

## Comments

Minimap hat noch keine app-weite Einstellungsseite; sie entsteht hier und in 07.
