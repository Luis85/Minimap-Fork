---
stage: build
---

# 02: Komponenten und Systeme registrieren

**What to build:** Ein gemeinsames Register nimmt versionierte Definitionen aus Kern, Studio und Nutzererweiterungen auf. Jede Definition nennt Eigentümer, Schema, Ein- und Ausgänge sowie benötigte Fähigkeiten.

**Type:** task

**Plan:** [Entscheidungen D3, D6, D10](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 01

**Status:** ready-for-agent

## Umsetzungsschnitt

Unter src/shared/studio Kennungen aus Anbieter und lokalem Namen, Schemaversion und Eigentümer prüfen. Registeränderungen vor dem Einsetzen komplett validieren. Die Tests verwenden zwei statische Anbieter. Die echte Host-Anbindung gehört zu 34.

## Abnahmekriterien

- [ ] Zwei Anbieter verwenden denselben Kurznamen in getrennten Namensräumen. Eine doppelte vollständige Kennung wird mit festem Grund abgewiesen.
  - Prüfung: critical · Beide Anbieter sind getrennt auffindbar · manual
- [ ] Ungültige Schemata und unbekannte Hauptversionen bleiben inaktiv. Unbekannte Nutzdaten überstehen den nächsten Speichervorgang bytegetreu.
  - Prüfung: critical · Unbekannte Felder bleiben nach erneutem Lesen identisch · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Vertragstest mit Kernanbieter, Erweiterung, Namenskollision und Versionssprung · manual

## Comments

21.12.2026 · Register und Vertragstests in 7c62a6bbd. Alle 19 Fälle und die gezielte Qualitätsprüfung bestanden. Unbekannte Nutzdaten werden als unveränderter Originaltext zurückgegeben. Die Prüfung umfasst keine Dateischreiboperation und keine Aktivierung einer fremden Erweiterung.

21.12.2026 · Manuell begonnene Folgearbeit auf 9567906cf in #292. Die Identitätsregeln aus 01 liegen auf diesem Stand vor. Die separate Abnahme von 01 bleibt bestehen.

21.12.2026 · Übergabe an den Autopilot. Vertrag und negative Fälle mit zwei Anbietern.
