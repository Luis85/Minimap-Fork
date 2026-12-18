export interface Finding {
  key: string
  label: string
  short: string
  workflow: string
  system: string
  detail: string
  message: string
}
export interface RunInfo {
  id: string
  attempt: string
  url: string
  workflow: string
  date: string
}
export interface OpenIssue {
  number: number
  body: string
  comments: readonly { body: string }[]
}
export type IssueAction =
  | { action: 'create'; key: string; title: string; body: string }
  | { action: 'comment'; key: string; number: number; body: string }
export interface Job {
  name: string
  conclusion: string | null
  steps?: readonly { name: string; conclusion: string | null }[]
}
export declare const LABEL: string
export declare function caseKey(file: string, title: string): string
export declare function systemOf(name: string): string
export declare function stageOf(name: string): string
export declare function findingsFromE2E(
  reports: { result?: unknown; verdict?: unknown },
  meta: { workflow: string; system: string; stage: string }
): Finding[]
export declare function findingsFromFlakes(list: unknown, workflow: string): Finding[]
export declare function findingsFromJobs(
  jobs: readonly Job[],
  workflow: string,
  covered: ReadonlySet<string>
): Finding[]
export declare function runLine(finding: Finding, run: RunInfo): string
export declare function issueTitle(finding: Finding): string
export declare function whatHappens(findings: readonly Finding[]): string
export declare function issueBody(findings: readonly Finding[], run: RunInfo): string
export declare function commentBody(findings: readonly Finding[], run: RunInfo): string
export declare function issueKey(body: string): string | undefined
export declare function groupFindings(findings: readonly Finding[]): Map<string, Finding[]>
export declare function planIssues(
  findings: readonly Finding[],
  open: readonly OpenIssue[],
  run: RunInfo
): IssueAction[]
