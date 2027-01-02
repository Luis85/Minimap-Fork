import type { Language } from './language'
const de = {
  label: 'Profilbild',
  initial: 'Initialen',
  choose: 'Bild auswählen',
  busy: 'Bild wird verkleinert …',
  hint: 'JPG, PNG oder WebP bis 10 MB. Das Bild wird quadratisch zugeschnitten und im Projekt gespeichert.',
  failed: 'Bild konnte nicht geladen werden. Prüfe Dateityp und Größe.'
}
const en: typeof de = {
  label: 'Profile picture',
  initial: 'Initials',
  choose: 'Choose image',
  busy: 'Resizing image…',
  hint: 'JPG, PNG or WebP up to 10 MB. The image is cropped to a square and saved in the project.',
  failed: 'Could not load the image. Check the file type and size.'
}
export const avatarLabels: Record<Language, typeof de> = { de, en }
