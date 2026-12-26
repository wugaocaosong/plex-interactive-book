/** A laboratory makes moves. The reader owns replay, learner isolation and persistence. */
export interface StageProps {
  chapter: number
  state: any
  seed: number
  challenge: boolean
  paused?: boolean
}
export interface StageStep {
  state: any
  text: string
  code: string
  hints: [string, string, string]
  outcome?: 'success' | 'mistake' | 'progress'
  reason?: string
}
