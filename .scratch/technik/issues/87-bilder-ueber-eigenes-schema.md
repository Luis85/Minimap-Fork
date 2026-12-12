---
stage: build
---

# 87: Bilder über ein eigenes Schema statt als Bytes über IPC

**What to build:** Bilder gehen heute als `Uint8Array` über IPC: Vorschau (bis 20 MB), Canvas (bis zu 50 Vorschauen in einem Ereignis), Ticket-Bilder (bis 10 MB) und das Anlegen eines Tickets (bis 5 × 10 MB). Sie werden über ein eigenes Schema ausgeliefert, das nur innerhalb der Umgebung auflöst.

**Type:** task

**Blocked by:** 71, dateien/15

**Status:** ready-for-agent

Bezug: [Review](../../../docs/review/tauri-readiness.md), Abschnitt E1. Plan: [Tauri-Bereitschaft](../specs/tauri-readiness.md).

## Entwurf

- `protocol.handle` für ein Schema, das über `resolveEntry` (Ticket 71) auflöst, mit `O_NOFOLLOW`, erkanntem Inhaltstyp und einem Sandbox-Header für SVG.
- Gemeinsam mit dem Schema `minimap-preview:` aus `dateien/15` an einer Stelle registrieren; CSP in `src/renderer/index.html:7` anpassen.
- In drei Schritten: Schema und Vorschaubild; Canvas-Dateien (`contract/canvas.ts:11-17,45`, `explorer/canvas-watch.ts:207`); Ticket-Bilder (`workflow/images.ts`, `workflow.ticketImage`).
- Das Hochladen beim Anlegen eines Tickets bleibt eine Anfrage mit Bytes.

## Dateien

- siehe Review, Abschnitt E

## Abnahmekriterien

- [ ] Kein Ereignis des Vertrags trägt mehr Bildbytes.
- [ ] Test: Das Schema liefert nichts außerhalb der Umgebung, auch nicht über Links.
- [ ] SVG wird mit Sandbox-Header ausgeliefert, mit Test.
- [ ] `npm run check` grün.

## Comments

- 2026-12-12, Welle 0, Basis `47ca5910c`. 1. Bilder beim Lesen über fenstergebundene Ressourcen mit geprüften Pfaden, Typen und Größen bereitstellen. 2. Keine weiteren Rechte beim Wechsel von Umgebung oder Worktree. Uploads bleiben Byte-Anfragen. 3. Abhängigkeiten technik/71 und dateien/15 sind auf der Basis implementiert und werden mitgeprüft.

- 2026-12-12, Gebaut in Welle 2, Prüfung am Ende. `de096a68a`, `459c481c6`, `35ac03887`, `11a823e2f`. Vorschau, Canvas und Ticketbilder erhalten widerrufbare Ressourcenadressen. Die Zuordnung gilt im ausstellenden Fenster-Bereich und wird beim Abruf erneut geprüft. Der Handler kennt nur die geheime URL, keine unabhängig bestätigte Absender-ID. Uploads bleiben Byte-Anfragen. Tests für die Zuordnung, Typen, SVG, Inhaltsgrenzen und Widerruf sowie ein Verzeichnislink unter Windows bestanden.
