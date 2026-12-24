# 57: Host-Dienste bauen

**What to build:** Die technischen Dienste aus dem Entwurf als typisierter Satz, den der Host einem Plugin nach dessen Manifest gewährt.

**Type:** task

**Blocked by:** 56, workflow-board/68

**Status:** needs-info — wartet auf den Entwurf der Host-Dienste

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 97

**Anforderungen:** A10

## Abnahmekriterien

- [ ] Ein Kern-Plugin und ein Nutzer-Plugin fordern denselben Dienst auf dieselbe Weise an; ein nicht angeforderter Dienst ist nicht erreichbar.
  - Prüfung: critical · Test mit beiden Arten von Plugin · manual
- [ ] Ein Nutzer-Plugin bekommt einen Dienst erst nach der Freigabe des Nutzers.
  - Prüfung: critical · Test ohne und mit Freigabe · manual
- [ ] Die generierten Typen von `packages/extension-api` und `docs/erweiterungs-api.md` sind nachgezogen.
  - Prüfung: standard · Regeltest der generierten Typen · manual

## Comments
