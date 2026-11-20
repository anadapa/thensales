import { createContext, useContext } from 'react'
import type { Command } from './domain'
import type { Stage, State, UserId } from './model'
export type Modal =
  | { type: 'company'; id?: string }
  | { type: 'contact'; companyId: string; id?: string }
  | { type: 'activity'; companyId?: string; taskId?: string }
  | { type: 'qualify' | 'discard'; companyId: string }
  | { type: 'opportunity'; companyId: string; id?: string; stage?: Stage }
  | { type: 'service'; id?: string }
  | { type: 'task-owner'; id: string }
  | { type: 'task' | 'activity-edit'; id: string }
  | { type: 'confirm'; title: string; description: string; action: () => void }
export type CRM = {
  state: State
  user: UserId
  send: (command: Command) => State | undefined
  open: (modal: Modal) => void
  navigate: (path: string) => void
}
export const CRMContext = createContext<CRM | null>(null)
export function useCRM() {
  const context = useContext(CRMContext)
  if (!context) throw new Error('Falta el contexto CRM.')
  return context
}
