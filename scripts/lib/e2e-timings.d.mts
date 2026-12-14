export declare function testsOf(report: unknown): { file: string; title: string; ms: number }[]
export declare function fileTimings(report: unknown): { file: string; ms: number; tests: number }[]
export declare function slowestTests(report: unknown, count: number): { file: string; title: string; ms: number }[]
