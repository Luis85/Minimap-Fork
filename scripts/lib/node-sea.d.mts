// Typen zu node-sea.mjs.
import type { Plugin } from 'rolldown'

export function bundleProgram(input: string, output: string, plugins?: Plugin[]): Promise<void>
export function buildSea(options: { staging: string; main: string; program: string }): Promise<string>
