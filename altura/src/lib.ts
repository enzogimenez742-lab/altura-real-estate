import { createClient } from '@supabase/supabase-js'
import type { Filters, Op, Property } from './types'
const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY
/** Cliente Supabase (null si no hay variables de entorno → modo demo local). */
export const supabase = url && key ? createClient(url, key) : null
export const money = (n: number, op: Op) => 'US$ ' + n.toLocaleString('es-AR') + (op === 'rent' ? '/mes' : op === 'temp' ? '/noche' : '')
export const OPS: Record<Op, string> = { sale: 'Comprar', rent: 'Alquilar', temp: 'Temporal' }
export const defaultFilters = (op: Op = 'sale'): Filters => ({ op, q: '', type: '', min: '', max: '', beds: 0, area: '', age: '', am: [], sort: 'recent', view: 'list' })
/** Filtros combinados: todos se aplican a la vez (AND). */
export const match = (p: Property, f: Filters) => p.status === 'approved' && p.op === f.op
  && (!f.q || `${p.city} ${p.hood} ${p.title}`.toLowerCase().includes(f.q.toLowerCase())) && (!f.type || p.type === f.type)
  && (!f.min || p.price >= +f.min) && (!f.max || p.price <= +f.max) && p.beds >= f.beds && (!f.area || p.area >= +f.area)
  && (!f.age || p.age <= +f.age) && f.am.every(a => p.amenities.includes(a))
export const sorters: Record<string, (a: Property, b: Property) => number> = {
  recent: (a, b) => b.createdAt - a.createdAt, priceAsc: (a, b) => a.price - b.price, priceDesc: (a, b) => b.price - a.price, area: (a, b) => b.area - a.area }
export const nav = (h: string) => { location.hash = '/' + h }
