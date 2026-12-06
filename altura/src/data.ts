import type { DB, Property, User, Op, PType } from './types'
const cities: [string, number, number, number, string[]][] = [
 ['Resistencia', -27.46, -58.98, 900, ['Centro', 'Villa Libertad']], ['Corrientes', -27.47, -58.83, 950, ['Costanera', 'Camba Cuá']],
 ['Posadas', -27.37, -55.9, 1000, ['Villa Cabello', 'Bajada Vieja']], ['Buenos Aires', -34.6, -58.42, 2200, ['Palermo', 'Belgrano']],
 ['Córdoba', -31.42, -64.18, 1400, ['Nueva Córdoba', 'Cerro de las Rosas']], ['Rosario', -32.95, -60.65, 1500, ['Pichincha', 'Fisherton']]]
const types: PType[] = ['Casa', 'Departamento', 'Terreno', 'Local', 'Oficina', 'PH']
const range: Record<PType, [number, number]> = { Casa: [90, 300], Departamento: [40, 120], Terreno: [300, 1000], Local: [30, 150], Oficina: [35, 140], PH: [60, 140] }
export const AMENITIES = ['Pileta', 'Cochera', 'Parrilla', 'Balcón', 'Seguridad 24h', 'Gimnasio', 'Jardín', 'Aire acondicionado']
const R = (i: number, n: number) => ((i * 9301 + n * 49297 + 7) % 233280) / 233280
export const seed = (): DB => {
  const mk = (id: string, name: string, email: string, role: User['role'], pw: string, phone: string): User =>
    ({ id, name, email, role, password: pw, phone, bio: role === 'agent' ? 'Agente con más de 8 años de experiencia en el mercado regional.' : '', photo: `https://picsum.photos/seed/${id}/200/200` })
  const users = [mk('admin', 'Administración ALTURA', 'admin@altura.com', 'admin', 'admin123', '5493624000000'),
    mk('ag1', 'Ana Benítez', 'ana@altura.com', 'agent', 'agent123', '5493624111111'), mk('ag2', 'Martín Ríos', 'martin@altura.com', 'agent', 'agent123', '5493794222222'),
    mk('ag3', 'Lucía Ferreyra', 'lucia@altura.com', 'agent', 'agent123', '5491155333333'), mk('ag4', 'Tomás Aguirre', 'tomas@altura.com', 'agent', 'agent123', '5493514444444'),
    mk('u1', 'Carla Gómez', 'user@altura.com', 'user', 'user123', '5493624555555')]
  const ops: Op[] = ['sale', 'rent', 'temp']
  const properties: Property[] = Array.from({ length: 24 }, (_, i) => {
    const [city, lat, lng, ppm, hoods] = cities[i % 6], type = types[(i + Math.floor(i / 6)) % 6], op = ops[Math.floor(i / 2) % 3]
    const [a0, a1] = range[type], area = Math.round(a0 + R(i, 1) * (a1 - a0)), land = type === 'Terreno' || type === 'Local' || type === 'Oficina'
    const beds = land ? 0 : type === 'Casa' ? 2 + Math.floor(R(i, 2) * 4) : 1 + Math.floor(R(i, 2) * 3)
    const k = 0.8 + R(i, 3) * 0.5
    const price = op === 'sale' ? Math.round(area * ppm * (type === 'Terreno' ? 0.25 : 1) * k / 1000) * 1000 : op === 'rent' ? Math.round(area * ppm * 0.005 * k / 10) * 10 : Math.round(area * ppm * 0.0007 * k / 5) * 5
    const hood = hoods[i % 2], am = AMENITIES.filter((_, j) => R(i, 10 + j) > 0.55)
    return { id: `p${i + 1}`, title: `${type} en ${hood}, ${city}`, op, type, price, city, hood, lat: lat + (R(i, 4) - 0.5) * 0.05, lng: lng + (R(i, 5) - 0.5) * 0.05,
      beds, baths: land ? 1 : Math.max(1, Math.ceil(beds / 2)), area, age: type === 'Terreno' ? 0 : Math.floor(R(i, 6) * 40), amenities: am,
      images: [1, 2, 3, 4].map(n => `https://picsum.photos/seed/altura-${i}-${n}/1200/800`),
      desc: `${type} de ${area} m² en ${hood}, ${city}. Ambientes luminosos, buena conectividad y entorno consolidado. ${beds ? `Cuenta con ${beds} habitación(es). ` : ''}Ideal para ${op === 'sale' ? 'vivir o invertir' : op === 'rent' ? 'una renta estable' : 'estadías cortas'}.`,
      agentId: `ag${(i % 4) + 1}`, status: [5, 13, 21].includes(i) ? 'pending' : i === 10 ? 'rejected' : 'approved',
      views: 20 + Math.floor(R(i, 7) * 900), featured: i % 5 === 0 && ![5, 13, 21, 10].includes(i), createdAt: Date.now() - i * 864e5 }
  })
  return { users, properties, inquiries: [{ id: 'q1', propertyId: 'p1', userId: 'u1', name: 'Carla Gómez', email: 'user@altura.com', message: '¿Se puede visitar el sábado?', status: 'new', at: Date.now() - 36e5 }],
    favs: { u1: ['p1', 'p4'] }, saved: [], log: [], compare: [] }
}
