import { expect, it } from 'vitest'
import { leastTop } from '@src/renderer/src/phone/status-bar'

it.each([
  ['iPhone, die Seite liegt unter der Statusleiste', { width: 402, height: 874, screen: 874 }, 62],
  ['iPhone, die Seite beginnt darunter: nur der Verlauf', { width: 402, height: 812, screen: 874 }, 32],
  ['iPhone mit Home-Taste', { width: 375, height: 667, screen: 667 }, 32],
  ['iPhone quer', { width: 874, height: 402, screen: 874 }, 0],
  ['iPad quer', { width: 1180, height: 820, screen: 1180 }, 32]
])('%s', (_name, page, least) => expect(leastTop(page)).toBe(least))
