/**
 * Zeichnet nach, was von einem Element im Bild ist (Probe zu remote-control/292). Kein Foto: Statusleiste, Tastatur, Bilder
 * und Unschärfe fehlen. Es entsteht am Gerät; geladen wird nur die eigene Schrift.
 */
const readUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('nicht lesbar'))
    reader.readAsDataURL(blob)
  })

/** Die Schriften der Seite, eingebettet: Eine Zeichnung lädt nichts nach. */
async function fontRules(): Promise<string> {
  const rules = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules])
  const faces = rules.filter((rule) => rule instanceof CSSFontFaceRule)
  const texts = faces.map(async ({ cssText, parentStyleSheet }) => {
    const [found, path] = /url\("?([^")]+)"?\)/.exec(cssText) ?? []
    if (!found || !path) return ''
    const answer = await fetch(new URL(path, parentStyleSheet?.href ?? location.href))
    return cssText.replace(found, `url("${await readUrl(await answer.blob())}")`)
  })
  return (await Promise.all(texts)).join('\n')
}

function copy(element: Element, height: number): Element {
  const twin = element.cloneNode(false) as Element
  const box = element.getBoundingClientRect()
  const look = getComputedStyle(element)
  if (twin instanceof HTMLElement || twin instanceof SVGElement)
    for (const name of look) twin.style.setProperty(name, look.getPropertyValue(name))
  // Außerhalb des Bildes genügt der Platz.
  if (box.bottom < 0 || box.top > height) return twin
  const inside = [...element.childNodes].map((child) =>
    child instanceof Element ? copy(child, height) : child.cloneNode()
  )
  if (!element.scrollTop) twin.append(...inside)
  else {
    const moved = document.createElement('div')
    moved.style.transform = `translateY(${-element.scrollTop}px)`
    moved.append(...inside)
    twin.append(moved)
  }
  return twin
}

export interface Drawing {
  image: string
  ms: number
  /** Der Browser gibt sie nicht als Bild heraus. */
  locked: boolean
}

export async function drawPage(root: HTMLElement): Promise<Drawing> {
  const began = performance.now()
  const { width, height } = root.getBoundingClientRect()
  const style = document.createElement('style')
  style.textContent = await fontRules()
  const body = document.createElement('div')
  body.append(style, copy(root, height))
  const drawn = new XMLSerializer().serializeToString(body)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject width="100%" height="100%">${drawn}</foreignObject></svg>`
  const picture = new Image()
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await picture.decode()
  const canvas = document.createElement('canvas')
  canvas.width = width * devicePixelRatio
  canvas.height = height * devicePixelRatio
  canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height)
  const ms = () => Math.round(performance.now() - began)
  try {
    return { image: canvas.toDataURL('image/png'), ms: ms(), locked: false }
  } catch {
    return { image: picture.src, ms: ms(), locked: true }
  }
}

export const readImage = (file: File): Promise<string> => readUrl(file)
