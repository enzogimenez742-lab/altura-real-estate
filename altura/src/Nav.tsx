
import { useEffect, useRef, useState } from 'react'
import { useDB } from './store'

const Burger = ({ open }: { open: boolean }) => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path
      d={
        open
          ? 'M6 6l12 12M18 6L6 18'
          : 'M4 7h16M4 12h16M4 17h16'
      }
    />
  </svg>
)

/** Navbar responsive: barra completa en pantallas grandes, panel lateral accesible en móvil/tablet. */
export default function Nav({ routeKey }: { routeKey: string }) {
  const { db, me, up } = useDB()
  const [open, setOpen] = useState(false)

  const btn = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)

  const op = new URLSearchParams(
    routeKey.split('?')[1] || ''
  ).get('op')

  const root = routeKey.split('?')[0].split('/')[0]

  // Cerrar menú al navegar
  useEffect(() => {
    setOpen(false)
  }, [routeKey])

  // Gestión de accesibilidad y menú móvil
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''

    if (!open) return

    panel.current
      ?.querySelector<HTMLElement>('button,a')
      ?.focus()

    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        btn.current?.focus()
      }

      if (e.key === 'Tab' && panel.current) {
        const f = Array.from(
          panel.current.querySelectorAll<HTMLElement>(
            'a[href],button:not([disabled])'
          )
        )

        const first = f[0]
        const last = f[f.length - 1]

        if (!first || !last) return

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (
          !e.shiftKey &&
          document.activeElement === last
        ) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    const mq = window.matchMedia('(min-width:1024px)')

    const onMq = () => {
      if (mq.matches) setOpen(false)
    }

    window.addEventListener('keydown', key)
    mq.addEventListener('change', onMq)

    return () => {
      window.removeEventListener('keydown', key)
      mq.removeEventListener('change', onMq)
      document.body.style.overflow = ''
    }
  }, [open])

  const links: {
    href: string
    label: string
    on: boolean
    badge?: number
  }[] = [
    {
      href: '#/explorar?op=sale',
      label: 'Comprar',
      on: root === 'explorar' && op === 'sale',
    },
    {
      href: '#/explorar?op=rent',
      label: 'Alquilar',
      on: root === 'explorar' && op === 'rent',
    },
    {
      href: '#/explorar?op=temp',
      label: 'Temporal',
      on: root === 'explorar' && op === 'temp',
    },
    ...(db.compare.length
      ? [
          {
            href: '#/comparar',
            label: 'Comparar',
            on: root === 'comparar',
            badge: db.compare.length,
          },
        ]
      : []),
    ...(me && me.role !== 'user'
      ? [
          {
            href: '#/agente',
            label: 'Panel',
            on: root === 'agente',
          },
        ]
      : []),
    ...(me?.role === 'admin'
      ? [
          {
            href: '#/admin',
            label: 'Admin',
            on: root === 'admin',
          },
        ]
      : []),
    ...(me
      ? [
          {
            href: '#/cuenta',
            label: 'Mi cuenta',
            on: root === 'cuenta',
          },
        ]
      : []),
  ]

  const logout = () => {
    up((d) => {
      d.session = undefined
    })
  }

  const Badge = ({ n }: { n?: number }) =>
    n ? (
      <span className="ml-1.5 inline-grid h-5 min-w-5 place-items-center bg-forest px-1 text-xs text-white">
        {n}
      </span>
    ) : null

  return (
    <>
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur pt-[env(safe-area-inset-top)]">
        <nav
          aria-label="Principal"
          className="mx-auto flex h-16 max-w-7xl items-center gap-1 px-4"
        >
          <a
            href="#/"
            className="mr-4 font-serif text-3xl font-bold tracking-wide"
          >
            ALTURA
          </a>

          <ul className="hidden flex-1 items-center gap-1 lg:flex">
            {links.slice(0, 3).map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  aria-current={l.on ? 'page' : undefined}
                  className={`px-3 py-2 text-sm hover:text-forest ${
                    l.on
                      ? 'border-b-2 border-forest font-semibold'
                      : ''
                  }`}
                >
                  {l.label}
                </a>
              </li>
            ))}

            <li className="flex-1" />

            {links.slice(3).map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  aria-current={l.on ? 'page' : undefined}
                  className={`px-3 py-2 text-sm hover:text-forest ${
                    l.on
                      ? 'border-b-2 border-forest font-semibold'
                      : ''
                  }`}
                >
                  {l.label}
                  <Badge n={l.badge} />
                </a>
              </li>
            ))}

            <li>
              {me ? (
                <button
                  className="px-3 py-2 text-sm hover:text-forest"
                  onClick={logout}
                >
                  Salir
                </button>
              ) : (
                <a
                  href="#/ingresar"
                  className="ml-2 inline-block bg-forest px-5 py-2.5 text-sm font-medium text-white hover:bg-black"
                >
                  Ingresar
                </a>
              )}
            </li>
          </ul>

          <span className="flex-1 lg:hidden" />

          {db.compare.length > 0 && (
            <a
              href="#/comparar"
              className="relative grid h-11 min-w-11 place-items-center px-2 text-sm lg:hidden"
              aria-label={`Comparar ${db.compare.length} propiedades`}
            >
              Comparar
              <Badge n={db.compare.length} />
            </a>
          )}

          <button
            ref={btn}
            className="grid h-11 w-11 place-items-center lg:hidden"
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setOpen(!open)}
          >
            <Burger open={open} />
          </button>
        </nav>
      </header>

      {/* Fondo oscuro */}
      <div
        className={`fixed inset-0 z-[60] bg-black/50 transition-opacity duration-300 motion-reduce:transition-none lg:hidden ${
          open
            ? 'opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      {/* Menú lateral móvil */}
      <div
        id="menu-movil"
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Menú de navegación"
        aria-hidden={!open}
        className={`fixed inset-y-0 right-0 z-[70] flex w-[86%] max-w-sm flex-col bg-white shadow-2xl transition-all duration-300 motion-reduce:transition-none lg:hidden ${
          open
            ? 'visible translate-x-0'
            : 'invisible translate-x-full'
        }`}
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        <div className="flex h-16 items-center justify-between border-b px-4">
          <span className="font-serif text-2xl font-bold">
            ALTURA
          </span>

          <button
            className="grid h-11 w-11 place-items-center"
            aria-label="Cerrar menú"
            onClick={() => {
              setOpen(false)
              btn.current?.focus()
            }}
          >
            <Burger open />
          </button>
        </div>

        {me && (
          <div className="flex items-center gap-3 border-b bg-neutral-50 px-4 py-4">
            <span
              className="grid h-11 w-11 place-items-center bg-forest font-serif text-xl text-white"
              aria-hidden="true"
            >
              {me.name[0]}
            </span>

            <div className="min-w-0">
              <p className="truncate font-medium">{me.name}</p>

              <p className="text-xs text-neutral-500">
                {{
                  user: 'Usuario',
                  agent: 'Agente',
                  admin: 'Administrador',
                }[me.role]}
              </p>
            </div>
          </div>
        )}

        <ul className="flex-1 overflow-y-auto py-2">
          {links.map((l) => (
            <li key={l.label}>
              <a
                href={l.href}
                aria-current={l.on ? 'page' : undefined}
                className={`flex min-h-[52px] items-center border-l-4 px-5 font-serif text-2xl ${
                  l.on
                    ? 'border-forest bg-forest-100'
                    : 'border-transparent'
                }`}
              >
                {l.label}
                <Badge n={l.badge} />
              </a>
            </li>
          ))}
        </ul>

        <div className="border-t p-4">
          {me ? (
            <button
              className="min-h-[48px] w-full border border-neutral-900 font-medium"
              onClick={() => {
                logout()
                setOpen(false)
              }}
            >
              Cerrar sesión
            </button>
          ) : (
            <a
              href="#/ingresar"
              className="grid min-h-[48px] w-full place-items-center bg-forest font-medium text-white"
            >
              Ingresar o registrarme
            </a>
          )}
        </div>
      </div>
    </>
  )
}
