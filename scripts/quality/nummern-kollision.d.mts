export interface Files {
  base: string[];
  head: string[];
}
export interface Collision {
  key: string;
  file: string;
  other: string;
  where: string;
  blocks: boolean;
}
export function numberKey(path: string): string | undefined;
export function addedFiles(base: string[], head: string[]): string[];
export function findCollisions(input: {
  own: Files & { number?: number };
  main: string[];
  others: (Files & { number?: number; branch?: string })[];
}): Collision[];
export function report(collisions: Collision[], notes: string[]): string;
