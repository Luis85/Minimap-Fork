import type { remoteProbe as german } from '../de/remote-probe'

export const remoteProbe: typeof german = {
  title: 'Trials',
  link: 'Web link',
  wayA: 'example.com, way A',
  wayB: 'example.com, way B',
  loaded: (time) => `Page loaded at ${time}`,
  returned: (count) => (count === 1 ? 'Returned once' : `Returned ${count} times`),
  shot: 'Screenshot',
  capture: 'Real capture',
  possible: 'possible',
  missing: 'missing',
  failed: 'did not work',
  take: 'Capture',
  draw: 'Redraw the page',
  compare: 'Add the real screenshot',
  drawn: 'Redrawn',
  real: 'Real',
  took: (ms) => `${ms} ms`,
  locked: 'drawing only, cannot be saved as an image',
  swipe: 'Swipe',
  swipeOpen: 'Long chat, 500 messages',
  duration: 'Duration',
  threshold: 'Threshold',
  frames: (count, slowest, late) => `${count} frames · slowest ${slowest} ms · ${late} over 20 ms`
}
