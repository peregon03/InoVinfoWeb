import { useState, useEffect } from 'react'
import { api, ApiError } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import type { Sede, Base, Unidad, Suministro, TipoNovedad } from '../../types'

type Tab = 'sedes' | 'bases' | 'unidades' | 'suministros' | 'tipos-novedad'

export default function AdminCatalogos() {
  const { isCoordinadora, tienePermiso } = useAuth()
  const canEdit = isCoordinadora || tienePermiso('EDITAR_CATALOGOS')
  const [tab, setTab] = useState<Tab>(isCoordinadora ? 'sedes' : 'suministros')

  const tabs: { key: Tab; label: string; coord: boolean }[] = [
    { key: 'sedes', label: 'Sedes', coord: true },
    { key: 'bases', label: 'Bases', coord: true },
    { key: 'unidades', label: 'Unidades', coord: true },
    { key: 'suministros', label: 'Suministros', coord: false },
    { key: 'tipos-novedad', label: 'Tipos novedad', coord: false },
  ]

  const visibleTabs = tabs.filter((t) => isCoordinadora || !t.coord)

  return (
    <div>
      <div className="admin-tabs" style={{ marginBottom: 12 }}>
        {visibleTabs.map((t) => (
          <button key={t.key} className={`admin-tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'sedes' && <SedesPanel canEdit={canEdit} />}
      {tab === 'bases' && <BasesPanel canEdit={canEdit} />}
      {tab === 'unidades' && <UnidadesPanel canEdit={canEdit} />}
      {tab === 'suministros' && <SuministrosPanel canEdit={canEdit} />}
      {tab === 'tipos-novedad' && <TiposNovedadPanel canEdit={canEdit} />}
    </div>
  )
}

function SedesPanel({ canEdit }: { canEdit: boolean }) {
  const [items, setItems] = useState<Sede[]>([])
  const [loading, setLoading] = useState(true)
  const [nombre, setNombre] = useState('')

  useEffect(() => {
    api.get<Sede[]>('/catalogos/sedes').then(setItems).finally(() => setLoading(false))
  }, [])

  async function crear() {
    if (!nombre.trim()) return
    try {
      const s = await api.post<Sede>('/catalogos/sedes', { nombre: nombre.trim() })
      setItems((p) => [...p, s])
      setNombre('')
    } catch (e) { alert(e instanceof ApiError ? e.message : 'Error') }
  }

  async function toggle(s: Sede) {
    try {
      await api.put(`/catalogos/sedes/${s.id}`, { nombre: s.nombre, activa: !s.activa })
      setItems((p) => p.map((x) => x.id === s.id ? { ...x, activa: !x.activa } : x))
    } catch (e) { alert(e instanceof ApiError ? e.message : 'Error') }
  }

  if (loading) return <div style={{ padding: 20, textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>

  return (
    <div>
      {canEdit && (
        <div className="admin-inline-form">
          <input placeholder="Nueva sede..." value={nombre} onChange={(e) => setNombre(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && crear()} />
          <button className="btn btn-primary" onClick={crear}>Agregar</button>
        </div>
      )}
      <div className="admin-list">
        {items.map((s) => (
          <div key={s.id} className="card admin-list-item">
            <span className="item-name" style={{ opacity: s.activa ? 1 : 0.5 }}>{s.nombre}</span>
            {canEdit && (
              <button className={`btn ${s.activa ? 'btn-outline' : 'btn-secondary'}`} style={{ minHeight: 36, fontSize: '0.8rem' }} onClick={() => toggle(s)}>
                {s.activa ? 'Desactivar' : 'Activar'}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function BasesPanel({ canEdit }: { canEdit: boolean }) {
  const [items, setItems] = useState<Base[]>([])
  const [loading, setLoading] = useState(true)
  const [nombre, setNombre] = useState('')

  useEffect(() => {
    api.get<Base[]>('/catalogos/bases').then(setItems).finally(() => setLoading(false))
  }, [])

  async function crear() {
    if (!nombre.trim()) return
    try {
      const b = await api.post<Base>('/catalogos/bases', { nombre: nombre.trim() })
      setItems((p) => [...p, b])
      setNombre('')
    } catch (e) { alert(e instanceof ApiError ? e.message : 'Error') }
  }

  async function toggle(b: Base) {
    try {
      await api.put(`/catalogos/bases/${b.id}`, { nombre: b.nombre, activa: !b.activa })
      setItems((p) => p.map((x) => x.id === b.id ? { ...x, activa: !x.activa } : x))
    } catch (e) { alert(e instanceof ApiError ? e.message : 'Error') }
  }

  if (loading) return <div style={{ padding: 20, textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>

  return (
    <div>
      {canEdit && (
        <div className="admin-inline-form">
          <input placeholder="Nueva base..." value={nombre} onChange={(e) => setNombre(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && crear()} />
          <button className="btn btn-primary" onClick={crear}>Agregar</button>
        </div>
      )}
      <div className="admin-list">
        {items.map((b) => (
          <div key={b.id} className="card admin-list-item">
            <span className="item-name" style={{ opacity: b.activa ? 1 : 0.5 }}>{b.nombre}</span>
            {canEdit && (
              <button className={`btn ${b.activa ? 'btn-outline' : 'btn-secondary'}`} style={{ minHeight: 36, fontSize: '0.8rem' }} onClick={() => toggle(b)}>
                {b.activa ? 'Desactivar' : 'Activar'}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function UnidadesPanel({ canEdit }: { canEdit: boolean }) {
  const [items, setItems] = useState<Unidad[]>([])
  const [sedes, setSedes] = useState<Sede[]>([])
  const [loading, setLoading] = useState(true)
  const [numero, setNumero] = useState('')
  const [sedeId, setSedeId] = useState<string>('')
  const [busqueda, setBusqueda] = useState('')
  const [filtroSede, setFiltroSede] = useState<string>('')

  useEffect(() => {
    Promise.all([
      api.get<Unidad[]>('/catalogos/unidades'),
      api.get<Sede[]>('/catalogos/sedes'),
    ]).then(([u, s]) => { setItems(u); setSedes(s) }).finally(() => setLoading(false))
  }, [])

  const filtradas = items.filter((u) => {
    if (filtroSede && String(u.sede_id) !== filtroSede) return false
    if (busqueda.trim()) {
      const q = busqueda.toLowerCase()
      return u.numero.toLowerCase().includes(q)
        || (u.placa && u.placa.toLowerCase().includes(q))
        || (u.sede_nombre && u.sede_nombre.toLowerCase().includes(q))
    }
    return true
  })

  async function crear() {
    if (!numero.trim()) return
    try {
      const u = await api.post<Unidad>('/catalogos/unidades', { numero: numero.trim(), sede_id: sedeId ? Number(sedeId) : undefined })
      setItems((p) => [...p, u])
      setNumero(''); setSedeId('')
    } catch (e) { alert(e instanceof ApiError ? e.message : 'Error') }
  }

  async function toggle(u: Unidad) {
    try {
      await api.put(`/catalogos/unidades/${u.id}`, { numero: u.numero, sede_id: u.sede_id, activa: !u.activa })
      setItems((p) => p.map((x) => x.id === u.id ? { ...x, activa: !x.activa } : x))
    } catch (e) { alert(e instanceof ApiError ? e.message : 'Error') }
  }

  if (loading) return <div style={{ padding: 20, textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>

  return (
    <div>
      {canEdit && (
        <div className="admin-inline-form" style={{ flexWrap: 'wrap', gap: 8 }}>
          <input placeholder="Número..." value={numero} onChange={(e) => setNumero(e.target.value)} style={{ flex: '1 1 200px', minWidth: 0 }} />
          <select value={sedeId} onChange={(e) => setSedeId(e.target.value)} style={{ flex: '1 1 200px', minWidth: 0 }}>
            <option value="">Sede...</option>
            {sedes.filter((s) => s.activa).map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
          </select>
          <button className="btn btn-primary" style={{ flexShrink: 0 }} onClick={crear}>Agregar</button>
        </div>
      )}
      <div className="card" style={{ display: 'flex', gap: 8, marginBottom: 12, padding: '12px 16px', flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          placeholder="Buscar por número o placa..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          style={{ flex: '1 1 300px', minWidth: 0, minHeight: 42, fontSize: '1rem' }}
        />
        <select value={filtroSede} onChange={(e) => setFiltroSede(e.target.value)} style={{ flex: '0 1 220px', minHeight: 42, fontSize: '1rem' }}>
          <option value="">Todas las sedes</option>
          {sedes.filter((s) => s.activa).map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
        </select>
      </div>
      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
        {busqueda ? `${filtradas.length} de ${items.length}` : `${items.length}`} unidades
      </p>
      <div className="admin-list">
        {filtradas.map((u) => (
          <div key={u.id} className="card admin-list-item">
            <div>
              <span className="item-name" style={{ opacity: u.activa ? 1 : 0.5 }}>{u.numero}</span>
              {u.placa && <span className="item-meta" style={{ marginLeft: 8 }}>{u.placa}</span>}
              {u.sede_nombre && <span className="item-meta" style={{ marginLeft: 8 }}>{u.sede_nombre}</span>}
            </div>
            {canEdit && (
              <button className={`btn ${u.activa ? 'btn-outline' : 'btn-secondary'}`} style={{ minHeight: 36, fontSize: '0.8rem' }} onClick={() => toggle(u)}>
                {u.activa ? 'Desactivar' : 'Activar'}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function SuministrosPanel({ canEdit }: { canEdit: boolean }) {
  const [items, setItems] = useState<Suministro[]>([])
  const [loading, setLoading] = useState(true)
  const [nombre, setNombre] = useState('')
  const [editando, setEditando] = useState<number | null>(null)
  const [textoInforme, setTextoInforme] = useState('')

  useEffect(() => {
    api.get<Suministro[]>('/catalogos/suministros').then(setItems).finally(() => setLoading(false))
  }, [])

  async function crear() {
    if (!nombre.trim()) return
    try {
      const s = await api.post<Suministro>('/catalogos/suministros', { nombre: nombre.trim() })
      setItems((p) => [...p, s])
      setNombre('')
    } catch (e) { alert(e instanceof ApiError ? e.message : 'Error') }
  }

  async function toggle(s: Suministro) {
    try {
      await api.put(`/catalogos/suministros/${s.id}`, { nombre: s.nombre, activo: !s.activo })
      setItems((p) => p.map((x) => x.id === s.id ? { ...x, activo: !x.activo } : x))
    } catch (e) { alert(e instanceof ApiError ? e.message : 'Error') }
  }

  async function eliminar(s: Suministro) {
    if (!confirm(`¿Eliminar "${s.nombre}"? Esta acción no se puede deshacer.`)) return
    try {
      await api.delete(`/catalogos/suministros/${s.id}`)
      setItems((p) => p.filter((x) => x.id !== s.id))
    } catch (e) { alert(e instanceof ApiError ? e.message : 'Error al eliminar') }
  }

  function abrirEdicion(s: Suministro) {
    setEditando(s.id)
    setTextoInforme(s.texto_informe || '')
  }

  async function guardarTextoInforme(s: Suministro) {
    try {
      await api.put(`/catalogos/suministros/${s.id}`, { texto_informe: textoInforme.trim() })
      setItems((p) => p.map((x) => x.id === s.id ? { ...x, texto_informe: textoInforme.trim() || null } : x))
      setEditando(null)
    } catch (e) { alert(e instanceof ApiError ? e.message : 'Error') }
  }

  if (loading) return <div style={{ padding: 20, textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>

  return (
    <div>
      {canEdit && (
        <div className="admin-inline-form">
          <input placeholder="Nuevo suministro..." value={nombre} onChange={(e) => setNombre(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && crear()} />
          <button className="btn btn-primary" onClick={crear}>Agregar</button>
        </div>
      )}
      <div className="admin-list">
        {items.map((s) => (
          <div key={s.id} className="card admin-list-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span className="item-name" style={{ opacity: s.activo ? 1 : 0.5 }}>{s.nombre}</span>
                {s.categoria && <span className="item-meta" style={{ marginLeft: 8 }}>{s.categoria}</span>}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {canEdit && (
                  <>
                    <button className="btn btn-outline" style={{ minHeight: 36, fontSize: '0.8rem' }} onClick={() => editando === s.id ? setEditando(null) : abrirEdicion(s)}>
                      {editando === s.id ? 'Cerrar' : 'Texto informe'}
                    </button>
                    <button className={`btn ${s.activo ? 'btn-outline' : 'btn-secondary'}`} style={{ minHeight: 36, fontSize: '0.8rem' }} onClick={() => toggle(s)}>
                      {s.activo ? 'Desactivar' : 'Activar'}
                    </button>
                    <button className="btn btn-danger" style={{ minHeight: 36, fontSize: '0.8rem' }} onClick={() => eliminar(s)}>
                      Eliminar
                    </button>
                  </>
                )}
              </div>
            </div>
            {s.texto_informe && editando !== s.id && (
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', paddingLeft: 4 }}>
                Informe: {s.texto_informe}
              </div>
            )}
            {editando === s.id && (
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  value={textoInforme}
                  onChange={(e) => setTextoInforme(e.target.value)}
                  placeholder={`Sum ${s.nombre}`}
                  style={{ flex: 1, fontSize: '0.85rem' }}
                  onKeyDown={(e) => e.key === 'Enter' && guardarTextoInforme(s)}
                />
                <button className="btn btn-primary" style={{ minHeight: 36, fontSize: '0.8rem' }} onClick={() => guardarTextoInforme(s)}>
                  Guardar
                </button>
              </div>
            )}
            {editando === s.id && (
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                Vista previa: {textoInforme.trim() || `Sum ${s.nombre}`}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function TiposNovedadPanel({ canEdit }: { canEdit: boolean }) {
  const [items, setItems] = useState<TipoNovedad[]>([])
  const [loading, setLoading] = useState(true)
  const [nombre, setNombre] = useState('')

  useEffect(() => {
    api.get<TipoNovedad[]>('/catalogos/tipos-novedad').then(setItems).finally(() => setLoading(false))
  }, [])

  async function crear() {
    if (!nombre.trim()) return
    try {
      const t = await api.post<TipoNovedad>('/catalogos/tipos-novedad', { nombre: nombre.trim() })
      setItems((p) => [...p, t])
      setNombre('')
    } catch (e) { alert(e instanceof ApiError ? e.message : 'Error') }
  }

  if (loading) return <div style={{ padding: 20, textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>

  return (
    <div>
      {canEdit && (
        <div className="admin-inline-form">
          <input placeholder="Nuevo tipo..." value={nombre} onChange={(e) => setNombre(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && crear()} />
          <button className="btn btn-primary" onClick={crear}>Agregar</button>
        </div>
      )}
      <div className="admin-list">
        {items.map((t) => (
          <div key={t.id} className="card admin-list-item">
            <span className="item-name" style={{ opacity: t.activo ? 1 : 0.5 }}>{t.nombre}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
