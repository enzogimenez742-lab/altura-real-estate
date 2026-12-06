export type Op = 'sale' | 'rent' | 'temp'
export type PType = 'Casa' | 'Departamento' | 'Terreno' | 'Local' | 'Oficina' | 'PH'
export type Status = 'draft' | 'pending' | 'approved' | 'rejected'
export type Role = 'user' | 'agent' | 'admin'
export interface User { id: string; name: string; email: string; password: string; phone: string; role: Role; bio?: string; photo?: string }
export interface Property { id: string; title: string; op: Op; type: PType; price: number; city: string; hood: string; lat: number; lng: number
  beds: number; baths: number; area: number; age: number; amenities: string[]; images: string[]; desc: string; agentId: string
  status: Status; views: number; featured: boolean; createdAt: number }
export interface Inquiry { id: string; propertyId: string; userId?: string; name: string; email: string; message: string; status: 'new' | 'contacted' | 'closed'; at: number }
export interface Filters { op: Op; q: string; type: string; min: string; max: string; beds: number; area: string; age: string; am: string[]; sort: string; view: 'list' | 'map' }
export interface Saved { id: string; userId: string; name: string; f: Filters; alert: boolean; at: number }
export interface DB { users: User[]; properties: Property[]; inquiries: Inquiry[]; favs: Record<string, string[]>; saved: Saved[]
  log: { at: number; uid: string; text: string }[]; session?: string; compare: string[] }
