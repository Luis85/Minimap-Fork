/**
 * Der neue Text einer `spec.md`: die Zeile `epic:` und die Markierungen „Autopilot“ und „Fastlane“. Getrennt von
 * `epics.ts` und `feature-marks.ts`, die auch die Oberfläche nutzt: Das Ändern des Kopfs braucht `yaml` (`head.ts`).
 */
import type { Language } from '../i18n'
import { removeField, setField } from './head'
import type { HeadEdit } from './head-lines'
import { featureInfo } from './markdown'
import type { Feature, FeatureMark } from './model'
import { featureMarkdown } from './new-markdown'
import { fileHeadings } from './prompt'

/**
 * Setzt `epic: "<id>"` in der Frontmatter von `spec.md` (immer in
 * Anführungszeichen, wie dokumentiert) oder entfernt die Zeile ohne `id`.
 * Nur diese Zeile ändert sich; der Rest der Datei bleibt. Die ID kommt aus
 * `newEpicId` oder aus `epics` und ist damit schon geprüft.
 */
export function setSpecEpic(markdown: HeadEdit, id: string | undefined): HeadEdit {
  if (!id) return removeField(markdown, 'epic')
  return setField(markdown, 'epic', id, { quoted: true })
}

/** Der Text einer neuen `spec.md` mit Titel, Beschreibung und, falls angegeben, Epic. */
export function featureSpecMarkdown(input: {
  title: string
  description: string
  epic?: string | undefined
  ticketsHeading: string
}): HeadEdit {
  const text = featureMarkdown(input.title, input.description, input.ticketsHeading)
  return input.epic ? setSpecEpic(text, input.epic) : text
}

/** Setzt etwa `autopilot: true` oder entfernt die Zeile; die übrigen Schlüssel und der Text bleiben, wie sie sind. */
export function setSpecMark(markdown: HeadEdit, mark: FeatureMark, on: boolean): HeadEdit {
  return on ? setField(markdown, mark, true) : removeField(markdown, mark)
}

/**
 * Die neue `spec.md` mit der Markierung an oder aus; `current`: der Text der
 * Datei, `undefined` ohne sie. Ohne Datei entsteht beim Einschalten eine mit
 * Titel, Beschreibung und Markierung; beim Ausschalten gibt es dort nichts zu
 * tun. `undefined`, wenn nichts zu schreiben ist (auch, wenn sie schon so steht).
 */
export function markedSpec(
  current: string | undefined,
  feature: Pick<Feature, 'title' | 'description'>,
  mark: FeatureMark,
  on: boolean,
  language: Language
): HeadEdit | undefined {
  if (current === undefined) {
    if (!on) return undefined
    const created = featureSpecMarkdown({
      title: feature.title,
      description: feature.description,
      ticketsHeading: fileHeadings[language].tickets
    })
    return setSpecMark(created, mark, true)
  }
  // Ein ungültiger Wert gilt als aus: Beim Ausschalten fällt auch er weg.
  if (on && featureInfo('', current)[mark]) return undefined
  const next = setSpecMark(current, mark, on)
  return next === current ? undefined : next
}
