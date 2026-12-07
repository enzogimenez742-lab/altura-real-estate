import { useEffect, useMemo, useState, ReactNode } from 'react'
import { useDB, log } from './store'
import Nav from './Nav'
import { AMENITIES } from './data'
import { money, OPS, defaultFilters, match, sorters, nav } from './lib'
import type { Property, Filters, Op, PType, Status, Inquiry } from './types'

const btn = 'bg-forest text-white px-5 py-3 md:py-2.5 min-h-[44px] text-sm font-medium hover:bg-black transition-colors disabled:opacity-40'
const btn2 = 'border border-neutral-900 px-5 py-3 md:py-2.5 min-h-[44px] text-sm font-medium hover:bg-neutral-900 hover:text-white transition-colors'
const inp = 'border border-neutral-300 px-3 py-2.5 w-full bg-white text-base md:text-sm'
const TYPES: PType[] = ['Casa', 'Departamento', 'Terreno', 'Local', 'Oficina', 'PH']
const Field = ({ label, children }: { label: string; children: ReactNode }) => <label className="block text-sm"><span className="text-neutral-600">{label}</span><div className="mt-1">{children}</div></label>
const Badge = ({ s }: { s: Status }) => <span className={`text-xs px-2 py-0.5 ${s === 'approved' ? 'bg-forest-100 text-forest' : s === 'pending' ? 'bg-neutral-200' : s === 'rejected' ? 'bg-black text-white' : 'border'}`}>{{ approved: 'Publicada', pending: 'Pendiente', rejected: 'Rechazada', draft: 'Borrador' }[s]}</span>

function useRoute() {
  const [h, setH] = useState(location.hash.slice(2))
  useEffect(() => { const f = () => { setH(location.hash.slice(2)); scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const [path, qs = ''] = h.split('?')
  return { parts: path.split('/'), qs: new URLSearchParams(qs), key: h }
}

export default function App() {
  const { db, me, up } = useDB(), { parts, qs, key } = useRoute()
  const page = (() => {
    switch (parts[0]) {
      case 'explorar': return <Explorer key={key} qs={qs} />
      case 'propiedad': return <Detail id={parts[1]} />
      case 'ingresar': return <Auth />
      case 'cuenta': return me ? <Account /> : <Auth />
      case 'agente': return me && me.role !== 'user' ? <AgentPanel /> : <Denied />
      case 'admin': return me?.role === 'admin' ? <Admin /> : <Denied />
      case 'comparar': return <Compare />
      default: return <Home />
    }
  })()
  const link = 'px-3 py-2 text-sm hover:text-forest'
  return <div className="min-h-screen flex flex-col">
    <a href="#main" className="sr-only focus:not-sr-only">Saltar al contenido</a>
    <Nav routeKey={key} />
    <main id="main" className="flex-1">{page}</main>
    <footer className="bg-forest text-white mt-20"><div className="max-w-7xl mx-auto px-4 py-10 flex flex-wrap justify-between gap-4 text-sm"><span className="font-serif text-2xl">ALTURA</span><span className="opacity-70">Demo con datos ficticios · Resistencia, Chaco</span></div></footer>
  </div>
}
const Denied = () => <div className="max-w-xl mx-auto py-24 px-4"><h1 className="font-serif text-4xl">Acceso restringido</h1><p className="mt-3 text-neutral-600">Necesitás una cuenta de agente o administrador. <a className="underline" href="#/ingresar">Iniciar sesión</a></p></div>

/* ---------- Tarjeta ---------- */
function Card({ p }: { p: Property }) {
  const { db, me, up } = useDB(), fav = me && db.favs[me.id]?.includes(p.id), cmp = db.compare.includes(p.id)
  return <article className="group border border-neutral-200 bg-white">
    <a href={`#/propiedad/${p.id}`} className="block overflow-hidden aspect-[4/3] bg-neutral-100"><img loading="lazy" src={p.images[0]} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" /></a>
    <div className="p-4"><div className="flex justify-between items-start gap-2"><h3 className="font-serif text-xl leading-tight"><a href={`#/propiedad/${p.id}`}>{p.title}</a></h3>
      <button aria-label={fav ? 'Quitar de favoritos' : 'Guardar en favoritos'} aria-pressed={!!fav} className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center text-2xl" onClick={() => me ? up(d => { const l = d.favs[me.id] ||= []; d.favs[me.id] = l.includes(p.id) ? l.filter(x => x !== p.id) : [...l, p.id] }) : nav('ingresar')}>{fav ? '♥' : '♡'}</button></div>
      <p className="mt-1 font-semibold text-forest">{money(p.price, p.op)}</p>
      <p className="text-sm text-neutral-600 mt-1">{p.area} m² · {p.beds ? `${p.beds} hab · ` : ''}{p.type}</p>
      <label className="mt-1 flex min-h-[44px] items-center gap-2 text-sm text-neutral-600"><input type="checkbox" checked={cmp} disabled={!cmp && db.compare.length >= 3} onChange={() => up(d => { d.compare = cmp ? d.compare.filter(x => x !== p.id) : [...d.compare, p.id] })} />Comparar</label></div></article>
}

/* ---------- Home ---------- */
function Home() {
  const { db } = useDB(), [op, setOp] = useState<Op>('sale'), [q, setQ] = useState(''), [type, setType] = useState('')
  const ok = db.properties.filter(p => p.status === 'approved'), feat = ok.filter(p => p.featured).slice(0, 3)
  const agents = db.users.filter(u => u.role === 'agent').slice(0, 4)
  return <>
    <section className="relative bg-black text-white"><img src="https://picsum.photos/seed/altura-hero/1800/900" alt="" className="absolute inset-0 w-full h-full object-cover opacity-45" />
      <div className="relative max-w-7xl mx-auto px-4 py-24 md:py-36 hero-in"><h1 className="font-serif text-4xl sm:text-5xl md:text-7xl max-w-3xl leading-[1.05]">Un lugar a la altura de lo que buscás.</h1>
        <form role="search" className="mt-10 bg-white text-black p-3 max-w-4xl" onSubmit={e => { e.preventDefault(); nav(`explorar?op=${op}&q=${encodeURIComponent(q)}&type=${type}`) }}>
          <div role="tablist" className="flex gap-1 mb-3">{(Object.keys(OPS) as Op[]).map(o => <button type="button" role="tab" aria-selected={op === o} key={o} onClick={() => setOp(o)} className={`min-h-[44px] px-4 py-1.5 text-sm ${op === o ? 'bg-forest text-white' : 'hover:bg-neutral-100'}`}>{OPS[o]}</button>)}</div>
          <div className="grid md:grid-cols-[1fr_200px_auto] gap-2"><input aria-label="Ubicación" className={inp} placeholder="Ciudad o barrio" value={q} onChange={e => setQ(e.target.value)} />
            <select aria-label="Tipo" className={inp} value={type} onChange={e => setType(e.target.value)}><option value="">Todos los tipos</option>{TYPES.map(t => <option key={t}>{t}</option>)}</select><button className={btn}>Buscar</button></div></form></div></section>
    <section className="max-w-7xl mx-auto px-4 py-16"><h2 className="font-serif text-4xl mb-8">Propiedades destacadas</h2><div className="grid md:grid-cols-3 gap-6">{feat.map(p => <Card key={p.id} p={p} />)}</div></section>
    <section className="bg-neutral-100 py-14"><div className="max-w-7xl mx-auto px-4"><h2 className="font-serif text-4xl mb-6">Explorá por categoría</h2>
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">{TYPES.map(t => <a key={t} href={`#/explorar?op=sale&type=${t}`} className="bg-white p-5 hover:bg-forest hover:text-white transition-colors"><div className="font-serif text-xl">{t}</div><div className="text-sm opacity-70">{ok.filter(p => p.type === t).length} propiedades</div></a>)}</div></div></section>
    <section className="max-w-7xl mx-auto px-4 py-16"><h2 className="font-serif text-4xl mb-8">Agentes destacados</h2><div className="grid grid-cols-2 md:grid-cols-4 gap-6">{agents.map(a => <div key={a.id}><img src={a.photo} alt={a.name} className="w-full aspect-square object-cover grayscale" /><h3 className="font-serif text-xl mt-3">{a.name}</h3><p className="text-sm text-neutral-600">{ok.filter(p => p.agentId === a.id).length} propiedades activas</p></div>)}</div></section>
    <section className="bg-forest text-white py-14"><dl className="max-w-7xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-8">{([[ok.length, 'propiedades publicadas'], [db.users.filter(u => u.role === 'agent').length, 'agentes'], [new Set(ok.map(p => p.city)).size, 'ciudades'], [db.inquiries.length, 'consultas recibidas']] as [number, string][]).map(([n, l]) => <div key={l}><dt className="font-serif text-5xl">{n}</dt><dd className="opacity-70 text-sm mt-1">{l}</dd></div>)}</dl></section></>
}

/* ---------- Explorador ---------- */
function Explorer({ qs }: { qs: URLSearchParams }) {
  const { db, me, up } = useDB()
  const [f, setF] = useState<Filters>({ ...defaultFilters((qs.get('op') as Op) || 'sale'), q: qs.get('q') || '', type: qs.get('type') || '' })
  const [page, setPage] = useState(1), [sel, setSel] = useState<string>(), [fo, setFo] = useState(false), set = <K extends keyof Filters>(k: K, v: Filters[K]) => { setF(x => ({ ...x, [k]: v })); setPage(1) }
  const res = useMemo(() => db.properties.filter(p => match(p, f)).sort(sorters[f.sort]), [db.properties, f]), PER = 6, pages = Math.max(1, Math.ceil(res.length / PER)), shown = res.slice((page - 1) * PER, page * PER)
  const lat = res.map(p => p.lat), lng = res.map(p => p.lng), pos = (p: Property) => ({ top: `${8 + 84 * (1 - (p.lat - Math.min(...lat)) / ((Math.max(...lat) - Math.min(...lat)) || 1))}%`, left: `${6 + 88 * (p.lng - Math.min(...lng)) / ((Math.max(...lng) - Math.min(...lng)) || 1)}%` })
  const cities = [...new Set(db.properties.map(p => p.city))]
  const nAct = [f.q, f.type, f.min, f.max, f.area, f.age].filter(Boolean).length + (f.beds ? 1 : 0) + f.am.length
  useEffect(() => { document.body.style.overflow = fo ? 'hidden' : ''; return () => { document.body.style.overflow = '' } }, [fo])
  return <div className="max-w-7xl mx-auto px-4 py-8 grid lg:grid-cols-[280px_1fr] gap-8">
    <aside aria-label="Filtros" className={`space-y-4 text-sm ${fo ? 'fixed inset-0 z-50 overflow-y-auto bg-white p-4 pb-28' : 'hidden'} lg:static lg:z-auto lg:block lg:overflow-visible lg:p-0 lg:pb-0`}>
      <div className="flex items-center justify-between lg:hidden"><h2 className="font-serif text-3xl">Filtros</h2><button className="min-h-[44px] px-3 underline" onClick={() => setFo(false)}>Cerrar</button></div>
      <div role="tablist" className="flex">{(Object.keys(OPS) as Op[]).map(o => <button role="tab" aria-selected={f.op === o} key={o} onClick={() => set('op', o)} className={`min-h-[44px] flex-1 py-2 border ${f.op === o ? 'bg-forest text-white border-forest' : ''}`}>{OPS[o]}</button>)}</div>
      <Field label="Ubicación"><input className={inp} list="cities" value={f.q} onChange={e => set('q', e.target.value)} placeholder="Ciudad o barrio" /><datalist id="cities">{cities.map(c => <option key={c} value={c} />)}</datalist></Field>
      <Field label="Tipo"><select className={inp} value={f.type} onChange={e => set('type', e.target.value)}><option value="">Todos</option>{TYPES.map(t => <option key={t}>{t}</option>)}</select></Field>
      <div className="grid grid-cols-2 gap-2"><Field label="Precio mín."><input type="number" min={0} className={inp} value={f.min} onChange={e => set('min', e.target.value)} /></Field><Field label="Precio máx."><input type="number" min={0} className={inp} value={f.max} onChange={e => set('max', e.target.value)} /></Field></div>
      <Field label="Habitaciones (mín.)"><select className={inp} value={f.beds} onChange={e => set('beds', +e.target.value)}>{[0, 1, 2, 3, 4].map(n => <option key={n} value={n}>{n ? `${n}+` : 'Cualquiera'}</option>)}</select></Field>
      <div className="grid grid-cols-2 gap-2"><Field label="Superficie mín. (m²)"><input type="number" min={0} className={inp} value={f.area} onChange={e => set('area', e.target.value)} /></Field><Field label="Antigüedad máx. (años)"><input type="number" min={0} className={inp} value={f.age} onChange={e => set('age', e.target.value)} /></Field></div>
      <fieldset><legend className="text-neutral-600">Amenities</legend>{AMENITIES.map(a => <label key={a} className="flex gap-2 py-0.5"><input type="checkbox" checked={f.am.includes(a)} onChange={() => set('am', f.am.includes(a) ? f.am.filter(x => x !== a) : [...f.am, a])} />{a}</label>)}</fieldset>
      <button className={btn2 + ' w-full'} onClick={() => { setF(defaultFilters(f.op)); setPage(1) }}>Limpiar filtros</button>
      <button className={btn + ' w-full'} onClick={() => { if (!me) return nav('ingresar'); const name = prompt('Nombre de la búsqueda', `${OPS[f.op]} ${f.type || 'propiedades'} ${f.q}`.trim()); if (name) up(d => { d.saved.push({ id: crypto.randomUUID(), userId: me.id, name, f, alert: true, at: Date.now() }); log(d, me.id, `Guardó la búsqueda "${name}"`) }) }}>Guardar búsqueda con alerta</button>
      <div className="fixed inset-x-0 bottom-0 z-10 border-t bg-white p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] lg:hidden"><button className={btn + ' w-full'} onClick={() => setFo(false)}>Ver {res.length} resultados</button></div>
    </aside>
    <section><div className="flex flex-wrap justify-between items-center gap-3 mb-5"><div className="flex items-center gap-3"><button className={btn2 + ' lg:hidden'} onClick={() => setFo(true)}>Filtros{nAct ? ` (${nAct})` : ''}</button><p aria-live="polite"><b>{res.length}</b> resultados</p></div>
      <div className="flex flex-wrap gap-2"><select aria-label="Ordenar" className={inp + ' !w-auto'} value={f.sort} onChange={e => set('sort', e.target.value)}><option value="recent">Más recientes</option><option value="priceAsc">Menor precio</option><option value="priceDesc">Mayor precio</option><option value="area">Mayor superficie</option></select>
        {(['list', 'map'] as const).map(v => <button key={v} onClick={() => set('view', v)} aria-pressed={f.view === v} className={f.view === v ? btn : btn2}>{v === 'list' ? 'Lista' : 'Mapa'}</button>)}</div></div>
      {res.length === 0 ? <p className="py-16 text-neutral-600">No hay propiedades con esos filtros. Probá ampliar el precio o quitar amenities.</p> : f.view === 'map' ?
        <div className="grid md:grid-cols-[1fr_260px] gap-4"><div className="relative bg-forest-100 aspect-[4/3] border" role="group" aria-label="Mapa de resultados">{res.map(p => <button key={p.id} style={pos(p)} onClick={() => setSel(p.id)} aria-label={p.title} className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 text-xs text-white ${sel === p.id ? 'bg-black scale-125' : 'bg-forest'} transition-transform`}>{p.op === 'sale' ? `${Math.round(p.price / 1000)}k` : p.price}</button>)}</div>
          <div>{(() => { const p = res.find(x => x.id === sel) || res[0]; return <><Card p={p} /><a className="text-sm underline mt-2 inline-block" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=15/${p.lat}/${p.lng}`}>Ver en OpenStreetMap</a></> })()}</div></div>
        : <><div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">{shown.map(p => <Card key={p.id} p={p} />)}</div>
          <nav aria-label="Paginación" className="mt-8 flex flex-wrap gap-1">{Array.from({ length: pages }, (_, i) => <button key={i} aria-current={page === i + 1} onClick={() => setPage(i + 1)} className={`h-11 w-11 border md:h-9 md:w-9 ${page === i + 1 ? 'bg-forest text-white' : ''}`}>{i + 1}</button>)}</nav></>}
    </section></div>
}

/* ---------- Detalle ---------- */
function Detail({ id }: { id: string }) {
  const { db, me, up } = useDB(), p = db.properties.find(x => x.id === id), [i, setI] = useState(0)
  const [form, setForm] = useState({ name: me?.name || '', email: me?.email || '', message: '' }), [err, setErr] = useState<Record<string, string>>({}), [sent, setSent] = useState(false)
  const [down, setDown] = useState(30), [yrs, setYrs] = useState(20), [rate, setRate] = useState(9)
  useEffect(() => { if (p?.status === 'approved') up(d => { d.properties.find(x => x.id === id)!.views++ }) }, [id])
  useEffect(() => { // SEO por propiedad: title, description y JSON-LD
    if (!p) return; document.title = `${p.title} · ${money(p.price, p.op)} | ALTURA`
    let m = document.querySelector('meta[name=description]'); if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'description'); document.head.appendChild(m) }
    m.setAttribute('content', p.desc.slice(0, 155))
    const s = document.createElement('script'); s.type = 'application/ld+json'; s.text = JSON.stringify({ '@context': 'https://schema.org', '@type': 'RealEstateListing', name: p.title, description: p.desc, image: p.images[0], offers: { '@type': 'Offer', price: p.price, priceCurrency: 'USD' }, address: { '@type': 'PostalAddress', addressLocality: p.city } })
    document.head.appendChild(s); return () => { s.remove(); document.title = 'ALTURA · Propiedades' }
  }, [p?.id])
  if (!p || (p.status !== 'approved' && me?.role !== 'admin' && me?.id !== p.agentId)) return <Denied />
  const agent = db.users.find(u => u.id === p.agentId)!, fav = me && db.favs[me.id]?.includes(p.id)
  const sim = db.properties.filter(x => x.id !== p.id && x.status === 'approved' && x.op === p.op && (x.type === p.type || x.city === p.city)).slice(0, 3)
  const loan = p.price * (1 - down / 100), r = rate / 1200, n = yrs * 12, monthly = r ? loan * r / (1 - Math.pow(1 + r, -n)) : loan / n
  const send = (e: React.FormEvent) => { e.preventDefault(); const er: Record<string, string> = {}
    if (form.name.trim().length < 2) er.name = 'Ingresá tu nombre'; if (!/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Email inválido'; if (form.message.trim().length < 10) er.message = 'Escribí al menos 10 caracteres'
    setErr(er); if (Object.keys(er).length) return
    up(d => { d.inquiries.push({ id: crypto.randomUUID(), propertyId: p.id, userId: me?.id, ...form, status: 'new', at: Date.now() }); if (me) log(d, me.id, `Consultó por "${p.title}"`) }); setSent(true) }
  return <div className="mx-auto max-w-7xl px-4 pb-28 pt-8 lg:pb-8">
    {p.status !== 'approved' && <p className="bg-neutral-900 text-white px-4 py-2 mb-4 text-sm">Vista previa · estado: <Badge s={p.status} /></p>}
    <div className="relative bg-neutral-100 aspect-[4/3] md:aspect-[16/8]"><img src={p.images[i]} alt={`${p.title}, foto ${i + 1}`} className="w-full h-full object-cover" />
      <button aria-label="Foto anterior" className="absolute left-3 top-1/2 h-11 w-11 -translate-y-1/2 bg-white" onClick={() => setI((i + p.images.length - 1) % p.images.length)}>‹</button>
      <button aria-label="Foto siguiente" className="absolute right-3 top-1/2 h-11 w-11 -translate-y-1/2 bg-white" onClick={() => setI((i + 1) % p.images.length)}>›</button></div>
    <div className="mt-2 flex gap-2 overflow-x-auto pb-1">{p.images.map((s, k) => <button key={k} aria-label={`Ver foto ${k + 1}`} onClick={() => setI(k)} className={`aspect-[4/3] w-24 shrink-0 ${k === i ? 'ring-2 ring-forest' : 'opacity-60'}`}><img src={s} alt="" className="w-full h-full object-cover" /></button>)}</div>
    <div className="grid lg:grid-cols-[1fr_360px] gap-10 mt-8"><div>
      <div className="flex flex-wrap justify-between gap-4"><div><h1 className="font-serif text-3xl md:text-5xl">{p.title}</h1><p className="text-neutral-600 mt-1">{p.hood}, {p.city}</p></div>
        <button className={btn2 + ' h-fit'} aria-pressed={!!fav} onClick={() => me ? up(d => { const l = d.favs[me.id] ||= []; d.favs[me.id] = l.includes(p.id) ? l.filter(x => x !== p.id) : [...l, p.id] }) : nav('ingresar')}>{fav ? '♥ Guardada' : '♡ Guardar'}</button></div>
      <p className="font-serif text-4xl text-forest mt-4">{money(p.price, p.op)}</p>
      <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 my-8 border-y py-5">{([['Superficie', `${p.area} m²`], ['Habitaciones', p.beds || '—'], ['Baños', p.baths], ['Antigüedad', p.age ? `${p.age} años` : 'A estrenar']] as [string, string | number][]).map(([a, b]) => <div key={a}><dt className="text-xs text-neutral-500">{a}</dt><dd className="font-semibold">{b}</dd></div>)}</dl>
      <h2 className="font-serif text-2xl">Descripción</h2><p className="mt-2 max-w-prose leading-relaxed text-neutral-700">{p.desc}</p>
      <h2 className="font-serif text-2xl mt-8">Características</h2><ul className="mt-2 flex flex-wrap gap-2">{p.amenities.length ? p.amenities.map(a => <li key={a} className="bg-forest-100 text-forest px-3 py-1 text-sm">{a}</li>) : <li className="text-neutral-500">Sin amenities declarados</li>}</ul>
      <h2 className="font-serif text-2xl mt-8">Ubicación</h2><iframe title="Mapa" loading="lazy" className="w-full h-72 mt-2 border" src={`https://www.openstreetmap.org/export/embed.html?bbox=${p.lng - 0.01},${p.lat - 0.01},${p.lng + 0.01},${p.lat + 0.01}&marker=${p.lat},${p.lng}`} />
      {p.op === 'sale' && <div className="mt-8 border p-5"><h2 className="font-serif text-2xl">Calculadora de financiación</h2><div className="grid sm:grid-cols-3 gap-3 mt-3">
        <Field label={`Anticipo: ${down}%`}><input type="range" min={10} max={80} value={down} onChange={e => setDown(+e.target.value)} className="w-full" /></Field>
        <Field label={`Plazo: ${yrs} años`}><input type="range" min={5} max={30} value={yrs} onChange={e => setYrs(+e.target.value)} className="w-full" /></Field>
        <Field label="Tasa anual (%)"><input type="number" min={0} max={60} step={0.5} className={inp} value={rate} onChange={e => setRate(+e.target.value)} /></Field></div>
        <p className="mt-4">Cuota estimada: <b className="text-2xl text-forest">US$ {Math.round(monthly).toLocaleString('es-AR')}</b>/mes sobre US$ {Math.round(loan).toLocaleString('es-AR')}</p></div>}
    </div>
    <aside className="space-y-4"><div id="consulta" className="scroll-mt-20 border p-5 lg:sticky lg:top-20"><div className="flex gap-3 items-center"><img src={agent.photo} alt="" className="w-14 h-14 rounded-full object-cover" /><div><b>{agent.name}</b><p className="text-sm text-neutral-600">{agent.phone}</p></div></div>
      <a className={btn + ' block text-center mt-4'} target="_blank" rel="noreferrer" href={`https://wa.me/${agent.phone}?text=${encodeURIComponent(`Hola, me interesa "${p.title}" (${money(p.price, p.op)})`)}`}>Escribir por WhatsApp</a>
      {sent ? <p role="status" className="mt-4 bg-forest-100 p-3 text-sm">Consulta enviada. {agent.name.split(' ')[0]} te responderá pronto.</p> :
        <form onSubmit={send} noValidate className="mt-4 space-y-3"><h2 className="font-serif text-xl">Consultar</h2>
          {(['name', 'email'] as const).map(k => <Field key={k} label={k === 'name' ? 'Nombre' : 'Email'}><input className={inp} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} aria-invalid={!!err[k]} />{err[k] && <span role="alert" className="text-red-700 text-xs">{err[k]}</span>}</Field>)}
          <Field label="Mensaje"><textarea rows={4} className={inp} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} aria-invalid={!!err.message} />{err.message && <span role="alert" className="text-red-700 text-xs">{err.message}</span>}</Field><button className={btn + ' w-full'}>Enviar consulta</button></form>}</div></aside></div>
    <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t bg-white p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] lg:hidden"><a className={btn + ' flex-1 text-center'} target="_blank" rel="noreferrer" href={`https://wa.me/${agent.phone}?text=${encodeURIComponent(`Hola, me interesa "${p.title}"`)}`}>WhatsApp</a><a className={btn2 + ' flex-1 text-center'} href="#consulta" onClick={e => { e.preventDefault(); document.getElementById('consulta')?.scrollIntoView({ behavior: 'smooth' }) }}>Consultar</a></div>
    <h2 className="font-serif text-3xl mt-16 mb-6">Propiedades similares</h2><div className="grid md:grid-cols-3 gap-6">{sim.map(s => <Card key={s.id} p={s} />)}</div></div>
}

/* ---------- Comparador ---------- */
function Compare() {
  const { db, up } = useDB(), ps = db.compare.map(id => db.properties.find(p => p.id === id)!).filter(Boolean)
  const rows: [string, (p: Property) => string | number][] = [['Precio', p => money(p.price, p.op)], ['Tipo', p => p.type], ['Ciudad', p => p.city], ['Superficie', p => `${p.area} m²`], ['Habitaciones', p => p.beds], ['Baños', p => p.baths], ['Antigüedad', p => `${p.age} años`], ['Amenities', p => p.amenities.join(', ') || '—']]
  return <div className="max-w-7xl mx-auto px-4 py-10"><h1 className="font-serif text-4xl mb-6">Comparar propiedades</h1>{ps.length < 2 ? <p>Elegí al menos 2 propiedades con “Comparar” en las tarjetas.</p> :
    <div className="overflow-x-auto"><table className="w-full text-sm border"><thead><tr><th />{ps.map(p => <th key={p.id} className="p-3 text-left font-serif text-lg"><a href={`#/propiedad/${p.id}`}>{p.title}</a><br /><button className="text-xs underline font-sans font-normal" onClick={() => up(d => { d.compare = d.compare.filter(x => x !== p.id) })}>Quitar</button></th>)}</tr></thead>
      <tbody>{rows.map(([l, fn]) => <tr key={l} className="border-t"><th scope="row" className="p-3 text-left text-neutral-600 font-normal">{l}</th>{ps.map(p => <td key={p.id} className="p-3">{fn(p)}</td>)}</tr>)}</tbody></table></div>}</div>
}

/* ---------- Auth ---------- */
function Auth() {
  const { db, up } = useDB(), [reg, setReg] = useState(false), [f, setF] = useState({ name: '', email: '', password: '', phone: '' }), [err, setErr] = useState('')
  const go = (e: React.FormEvent) => { e.preventDefault(); const email = f.email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Email inválido'); if (f.password.length < 6) return setErr('La contraseña debe tener al menos 6 caracteres')
    if (reg) { if (f.name.trim().length < 2) return setErr('Ingresá tu nombre'); if (db.users.some(u => u.email === email)) return setErr('Ese email ya está registrado')
      const id = crypto.randomUUID(); up(d => { d.users.push({ id, name: f.name, email, password: f.password, phone: f.phone, role: 'user' }); d.session = id; log(d, id, 'Se registró') }); nav('cuenta') }
    else { const u = db.users.find(x => x.email === email && x.password === f.password); if (!u) return setErr('Email o contraseña incorrectos'); up(d => { d.session = u.id; log(d, u.id, 'Inició sesión') }); nav(u.role === 'user' ? 'cuenta' : u.role === 'admin' ? 'admin' : 'agente') } }
  return <div className="max-w-md mx-auto px-4 py-16"><h1 className="font-serif text-4xl">{reg ? 'Crear cuenta' : 'Iniciar sesión'}</h1>
    <form onSubmit={go} noValidate className="mt-6 space-y-4">{reg && <><Field label="Nombre"><input className={inp} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field><Field label="Teléfono"><input className={inp} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></Field></>}
      <Field label="Email"><input type="email" className={inp} value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field><Field label="Contraseña"><input type="password" className={inp} value={f.password} onChange={e => setF({ ...f, password: e.target.value })} /></Field>
      {err && <p role="alert" className="text-red-700 text-sm">{err}</p>}<button className={btn + ' w-full'}>{reg ? 'Crear cuenta' : 'Entrar'}</button></form>
    <button className="underline text-sm mt-4" onClick={() => { setReg(!reg); setErr('') }}>{reg ? 'Ya tengo cuenta' : 'No tengo cuenta'}</button>
    {!reg && <p className="text-xs text-neutral-500 mt-8">Demo: admin@altura.com / admin123 · ana@altura.com / agent123 · user@altura.com / user123</p>}</div>
}

/* ---------- Cuenta ---------- */
function Account() {
  const { db, me, up } = useDB(), u = me!, [n, setN] = useState(u.name), [ph, setPh] = useState(u.phone), [ok, setOk] = useState(false)
  const favs = (db.favs[u.id] || []).map(id => db.properties.find(p => p.id === id)).filter(Boolean) as Property[]
  const mine = db.inquiries.filter(q => q.userId === u.id || q.email === u.email), mySaved = db.saved.filter(s => s.userId === u.id)
  return <div className="max-w-5xl mx-auto px-4 py-10 space-y-12"><h1 className="font-serif text-4xl">Mi cuenta</h1>
    <form className="grid sm:grid-cols-3 gap-3 items-end" onSubmit={e => { e.preventDefault(); if (n.trim().length < 2) return; up(d => { const x = d.users.find(v => v.id === u.id)!; x.name = n; x.phone = ph; log(d, u.id, 'Actualizó su perfil') }); setOk(true) }}>
      <Field label="Nombre"><input className={inp} value={n} onChange={e => { setN(e.target.value); setOk(false) }} /></Field><Field label="Teléfono"><input className={inp} value={ph} onChange={e => setPh(e.target.value)} /></Field><button className={btn}>{ok ? 'Guardado' : 'Guardar cambios'}</button></form>
    <section><h2 className="font-serif text-2xl mb-4">Favoritas</h2>{favs.length ? <div className="grid sm:grid-cols-3 gap-5">{favs.map(p => <Card key={p.id} p={p} />)}</div> : <p className="text-neutral-600">Todavía no guardaste propiedades.</p>}</section>
    <section><h2 className="font-serif text-2xl mb-4">Búsquedas guardadas</h2>{mySaved.length ? <ul className="divide-y border">{mySaved.map(s => { const fresh = db.properties.filter(p => p.createdAt > s.at && match(p, s.f)).length
      return <li key={s.id} className="p-3 flex flex-wrap gap-3 items-center"><a className="font-medium underline" href={`#/explorar?op=${s.f.op}&q=${s.f.q}&type=${s.f.type}`}>{s.name}</a>{s.alert && fresh > 0 && <span className="bg-forest text-white text-xs px-2 py-0.5">{fresh} nueva(s)</span>}<span className="flex-1" />
        <label className="text-sm flex gap-1"><input type="checkbox" checked={s.alert} onChange={() => up(d => { const x = d.saved.find(v => v.id === s.id)!; x.alert = !x.alert })} />Alertas</label><button className="text-sm underline" onClick={() => up(d => { d.saved = d.saved.filter(v => v.id !== s.id) })}>Eliminar</button></li> })}</ul> : <p className="text-neutral-600">Guardá una búsqueda desde el explorador para recibir alertas.</p>}</section>
    <section><h2 className="font-serif text-2xl mb-4">Consultas realizadas</h2><ul className="divide-y border">{mine.map(q => <li key={q.id} className="p-3 text-sm"><a className="underline" href={`#/propiedad/${q.propertyId}`}>{db.properties.find(p => p.id === q.propertyId)?.title}</a> · {q.status === 'new' ? 'Enviada' : q.status === 'contacted' ? 'Contactado' : 'Cerrada'}<p className="text-neutral-600">{q.message}</p></li>)}{!mine.length && <li className="p-3 text-neutral-600">Sin consultas.</li>}</ul></section>
    <section><h2 className="font-serif text-2xl mb-4">Historial de actividad</h2><ul className="text-sm space-y-1">{db.log.filter(l => l.uid === u.id).slice(0, 15).map((l, i) => <li key={i}><span className="text-neutral-500">{new Date(l.at).toLocaleString('es-AR')}</span> — {l.text}</li>)}</ul></section></div>
}

/* ---------- Panel de agentes ---------- */
function AgentPanel() {
  const { db, me, up } = useDB(), u = me!, mine = db.properties.filter(p => u.role === 'admin' || p.agentId === u.id)
  const [ed, setEd] = useState<Partial<Property> | null>(null), [err, setErr] = useState('')
  const leads = db.inquiries.filter(q => mine.some(p => p.id === q.propertyId))
  const save = (e: React.FormEvent) => { e.preventDefault(); const p = ed!
    if (!p.title || (p.title?.length ?? 0) < 5) return setErr('El título necesita al menos 5 caracteres'); if (!p.price || p.price <= 0) return setErr('Ingresá un precio válido'); if (!p.area || p.area <= 0) return setErr('Ingresá la superficie'); if (!p.images?.length) return setErr('Agregá al menos una imagen (URL)')
    up(d => { if (p.id) { const x = d.properties.find(v => v.id === p.id)!; Object.assign(x, p, { status: u.role === 'admin' ? x.status : 'pending' }); log(d, u.id, `Editó "${p.title}"`) }
      else { d.properties.unshift({ id: 'p' + Date.now(), title: p.title!, op: p.op || 'sale', type: p.type || 'Casa', price: +p.price!, city: p.city || 'Resistencia', hood: p.hood || 'Centro', lat: -27.46, lng: -58.98, beds: p.beds || 0, baths: p.baths || 1, area: +p.area!, age: p.age || 0, amenities: p.amenities || [], images: p.images!, desc: p.desc || '', agentId: u.id, status: 'pending', views: 0, featured: false, createdAt: Date.now() }); log(d, u.id, `Creó "${p.title}" (pendiente de aprobación)`) } })
    setEd(null); setErr('') }
  const set = (k: keyof Property, v: unknown) => setEd(x => ({ ...x, [k]: v }))
  return <div className="max-w-7xl mx-auto px-4 py-10"><div className="flex justify-between items-center"><h1 className="font-serif text-4xl">Panel de agente</h1><button className={btn} onClick={() => setEd({ op: 'sale', type: 'Casa', city: 'Resistencia', images: [`https://picsum.photos/seed/new${Date.now()}/1200/800`] })}>Nueva publicación</button></div>
    <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 my-6">{([['Publicaciones', mine.length], ['Visitas totales', mine.reduce((s, p) => s + p.views, 0)], ['Consultas', leads.length], ['Pendientes', mine.filter(p => p.status === 'pending').length]] as [string, number][]).map(([l, n]) => <div key={l} className="bg-neutral-100 p-4"><dt className="text-sm text-neutral-600">{l}</dt><dd className="font-serif text-4xl">{n}</dd></div>)}</dl>
    {ed && <form onSubmit={save} className="border p-5 my-6 grid md:grid-cols-3 gap-3" noValidate><h2 className="md:col-span-3 font-serif text-2xl">{ed.id ? 'Editar' : 'Nueva'} propiedad</h2>
      <Field label="Título"><input className={inp} value={ed.title || ''} onChange={e => set('title', e.target.value)} /></Field>
      <Field label="Operación"><select className={inp} value={ed.op} onChange={e => set('op', e.target.value)}>{(Object.keys(OPS) as Op[]).map(o => <option key={o} value={o}>{OPS[o]}</option>)}</select></Field>
      <Field label="Tipo"><select className={inp} value={ed.type} onChange={e => set('type', e.target.value)}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></Field>
      <Field label="Precio (US$)"><input type="number" min={0} className={inp} value={ed.price || ''} onChange={e => set('price', +e.target.value)} /></Field>
      <Field label="Superficie m²"><input type="number" min={0} className={inp} value={ed.area || ''} onChange={e => set('area', +e.target.value)} /></Field>
      <Field label="Habitaciones"><input type="number" min={0} className={inp} value={ed.beds ?? ''} onChange={e => set('beds', +e.target.value)} /></Field>
      <Field label="Ciudad"><input className={inp} value={ed.city || ''} onChange={e => set('city', e.target.value)} /></Field><Field label="Barrio"><input className={inp} value={ed.hood || ''} onChange={e => set('hood', e.target.value)} /></Field>
      <Field label="Imágenes (URLs separadas por coma)"><input className={inp} value={(ed.images || []).join(',')} onChange={e => set('images', e.target.value.split(',').map(s => s.trim()).filter(Boolean))} /></Field>
      <div className="md:col-span-3"><Field label="Descripción"><textarea rows={3} className={inp} value={ed.desc || ''} onChange={e => set('desc', e.target.value)} /></Field></div>
      <fieldset className="md:col-span-3 flex flex-wrap gap-3 text-sm">{AMENITIES.map(a => <label key={a} className="flex gap-1"><input type="checkbox" checked={!!ed.amenities?.includes(a)} onChange={() => set('amenities', ed.amenities?.includes(a) ? ed.amenities.filter(x => x !== a) : [...(ed.amenities || []), a])} />{a}</label>)}</fieldset>
      {err && <p role="alert" className="md:col-span-3 text-red-700 text-sm">{err}</p>}<div className="md:col-span-3 flex gap-2"><button className={btn}>Enviar a revisión</button><button type="button" className={btn2} onClick={() => setEd(null)}>Cancelar</button></div></form>}
    <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-left border-b"><tr><th className="py-2">Propiedad</th><th>Estado</th><th>Visitas</th><th>Consultas</th><th /></tr></thead><tbody>{mine.map(p => <tr key={p.id} className="border-b"><td className="py-2 flex gap-2 items-center"><img src={p.images[0]} alt="" className="w-14 h-10 object-cover" />{p.title}</td><td><Badge s={p.status} /></td><td>{p.views}</td><td>{leads.filter(q => q.propertyId === p.id).length}</td>
      <td className="text-right space-x-3"><button className="underline" onClick={() => setEd(p)}>Editar</button><button className="underline" onClick={() => confirm('¿Eliminar publicación?') && up(d => { d.properties = d.properties.filter(x => x.id !== p.id); log(d, u.id, `Eliminó "${p.title}"`) })}>Eliminar</button></td></tr>)}</tbody></table></div>
    <h2 className="font-serif text-2xl mt-10 mb-3">Consultas y clientes potenciales</h2><ul className="divide-y border">{leads.map(q => <li key={q.id} className="p-3 text-sm flex flex-wrap gap-3 justify-between"><div><b>{q.name}</b> · {q.email}<br /><span className="text-neutral-600">{db.properties.find(p => p.id === q.propertyId)?.title}: {q.message}</span></div>
      <select aria-label="Estado de la consulta" className={inp + ' !w-auto h-fit'} value={q.status} onChange={e => up(d => { d.inquiries.find(x => x.id === q.id)!.status = e.target.value as Inquiry['status'] })}><option value="new">Nueva</option><option value="contacted">Contactado</option><option value="closed">Cerrada</option></select></li>)}{!leads.length && <li className="p-3">Sin consultas.</li>}</ul></div>
}

/* ---------- Admin ---------- */
function Admin() {
  const { db, up, reset } = useDB(), [tab, setTab] = useState('mod'), pend = db.properties.filter(p => p.status === 'pending')
  const setSt = (id: string, s: Status) => up(d => { const p = d.properties.find(x => x.id === id)!; p.status = s; log(d, d.session!, `${s === 'approved' ? 'Aprobó' : 'Rechazó'} "${p.title}"`) })
  const by = (k: 'status' | 'op' | 'city') => Object.entries(db.properties.reduce<Record<string, number>>((a, p) => (a[p[k]] = (a[p[k]] || 0) + 1, a), {}))
  return <div className="max-w-7xl mx-auto px-4 py-10"><h1 className="font-serif text-4xl">Administración</h1>
    <div role="tablist" className="my-6 flex gap-1 overflow-x-auto whitespace-nowrap border-b">{[['mod', `Moderación (${pend.length})`], ['users', 'Usuarios y agentes'], ['stats', 'Estadísticas'], ['log', 'Actividad']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`px-4 py-2 ${tab === k ? 'border-b-2 border-forest font-semibold' : ''}`}>{l}</button>)}</div>
    {tab === 'mod' && <ul className="divide-y border">{db.properties.filter(p => p.status !== 'draft').sort((a, b) => +(b.status === 'pending') - +(a.status === 'pending')).map(p => <li key={p.id} className="p-3 flex flex-wrap gap-3 items-center"><img src={p.images[0]} alt="" className="w-20 h-14 object-cover" /><div className="flex-1"><a className="underline" href={`#/propiedad/${p.id}`}>{p.title}</a><br /><span className="text-sm text-neutral-600">{db.users.find(u => u.id === p.agentId)?.name} · {money(p.price, p.op)}</span></div><Badge s={p.status} />
      {p.status !== 'approved' && <button className={btn} onClick={() => setSt(p.id, 'approved')}>Aprobar</button>}{p.status !== 'rejected' && <button className={btn2} onClick={() => setSt(p.id, 'rejected')}>Rechazar</button>}</li>)}</ul>}
    {tab === 'users' && <table className="w-full text-sm"><thead className="text-left border-b"><tr><th className="py-2">Nombre</th><th>Email</th><th>Rol</th><th /></tr></thead><tbody>{db.users.map(u => <tr key={u.id} className="border-b"><td className="py-2">{u.name}</td><td>{u.email}</td>
      <td><select aria-label={`Rol de ${u.name}`} className={inp + ' !w-auto'} value={u.role} disabled={u.id === db.session} onChange={e => up(d => { d.users.find(x => x.id === u.id)!.role = e.target.value as never; log(d, d.session!, `Cambió el rol de ${u.name}`) })}><option value="user">Usuario</option><option value="agent">Agente</option><option value="admin">Admin</option></select></td>
      <td>{u.id !== db.session && <button className="underline" onClick={() => confirm(`¿Eliminar a ${u.name}?`) && up(d => { d.users = d.users.filter(x => x.id !== u.id) })}>Eliminar</button>}</td></tr>)}</tbody></table>}
    {tab === 'stats' && <div className="grid md:grid-cols-3 gap-6">{([['Por estado', 'status'], ['Por operación', 'op'], ['Por ciudad', 'city']] as const).map(([t, k]) => <div key={k} className="border p-4"><h2 className="font-serif text-xl mb-2">{t}</h2>{by(k).map(([a, n]) => <div key={a} className="flex items-center gap-2 text-sm py-0.5"><span className="w-28">{a}</span><div className="h-3 bg-forest" style={{ width: `${n * 8}px` }} />{n}</div>)}</div>)}
      <div className="border p-4 md:col-span-3"><h2 className="font-serif text-xl mb-2">Más vistas</h2>{[...db.properties].sort((a, b) => b.views - a.views).slice(0, 5).map(p => <p key={p.id} className="text-sm">{p.title} — {p.views} visitas</p>)}<p className="text-sm mt-3 text-neutral-600">Usuarios: {db.users.length} · Consultas: {db.inquiries.length}</p><button className={btn2 + ' mt-3'} onClick={() => confirm('Se borrarán los cambios locales.') && reset()}>Restaurar datos de demo</button></div></div>}
    {tab === 'log' && <ul className="text-sm space-y-1">{db.log.slice(0, 50).map((l, i) => <li key={i}><span className="text-neutral-500">{new Date(l.at).toLocaleString('es-AR')}</span> · {db.users.find(u => u.id === l.uid)?.name || l.uid} — {l.text}</li>)}{!db.log.length && <li>Sin actividad registrada.</li>}</ul>}</div>
}
