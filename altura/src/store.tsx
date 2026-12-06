import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { seed } from './data'
import type { DB } from './types'
const KEY = 'altura-db-v1'
const load = (): DB => { try { const r = localStorage.getItem(KEY); if (r) return JSON.parse(r) } catch { /* ignore */ } return seed() }
const Ctx = createContext<{ db: DB; up: (fn: (d: DB) => void) => void; reset: () => void }>(null!)
export const Provider = ({ children }: { children: ReactNode }) => {
  const [db, setDb] = useState<DB>(load)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* ignore */ } }, [db])
  const up = (fn: (d: DB) => void) => setDb(prev => { const d = structuredClone(prev); fn(d); return d })
  return <Ctx.Provider value={{ db, up, reset: () => setDb(seed()) }}>{children}</Ctx.Provider>
}
export const useDB = () => {
  const c = useContext(Ctx)
  return { ...c, me: c.db.users.find(u => u.id === c.db.session) }
}
export const log = (d: DB, uid: string, text: string) => { d.log.unshift({ at: Date.now(), uid, text }); d.log.length = Math.min(d.log.length, 200) }
