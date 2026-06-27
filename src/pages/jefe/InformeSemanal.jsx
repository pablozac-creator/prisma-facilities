import { useEffect, useState } from 'react'
import {
  ClipboardList, Clock, CheckCircle, FileText, Map,
  LayoutDashboard, CalendarDays, Download, TrendingUp, BarChart2,
} from 'lucide-react'
import Layout from '../../components/Layout'
import Badge from '../../components/ui/Badge'
import KpiCard from '../../components/ui/KpiCard'
import { useInstalacion } from '../../context/InstalacionContext'
import { supabase } from '../../lib/supabase'

const MENU = [
  { path: '/jefe',                 label: 'Dashboard',       icon: ClipboardList },
  { path: '/jefe/ordenes',         label: 'Ordenes',         icon: FileText },
  { path: '/jefe/lookahead',       label: 'Lookahead 15d',   icon: CalendarDays },
  { path: '/jefe/jornadas',        label: 'Jornadas',        icon: Clock },
  { path: '/jefe/informe-semanal', label: 'Informes',        icon: BarChart2 },
  { path: '/jefe/certificaciones', label: 'Certificaciones', icon: CheckCircle },
  { path: '/jefe/plano',           label: 'Plano',           icon: Map },
]

/* ─── Helpers ────────────────────────────────────── */
function getLunes(semanaOffset = 0) {
  const now = new Date()
  const day = now.getDay() || 7
  const lunes = new Date(now)
  lunes.setDate(now.getDate() - day + 1 + semanaOffset * 7)
  lunes.setHours(0, 0, 0, 0)
  return lunes
}

function getPrimerDiaMes(mesOffset = 0) {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth() + mesOffset, 1, 0, 0, 0, 0)
}

function csvEscape(v) {
  if (v == null) return ''
  const s = String(v)
  return s.includes(',') || s.includes('"') || s.includes('\n')
    ? `"${s.replace(/"/g, '""')}"`
    : s
}

function downloadCSV(rows, filename) {
  const bom = '﻿'  // UTF-8 BOM para que Excel abra correctamente
  const content = bom + rows.map(r => r.map(csvEscape).join(',')).join('\n')
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/* ─── Component ──────────────────────────────────── */
export default function InformeSemanal() {
  const { instalacion } = useInstalacion()

  const [modo, setModo] = useState('semanal')   // 'semanal' | 'mensual'
  const [semanaOffset, setSemanaOffset] = useState(0)
  const [mesOffset, setMesOffset] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)

  /* Período activo */
  const lunes   = getLunes(semanaOffset)
  const domingo = new Date(lunes); domingo.setDate(lunes.getDate() + 6); domingo.setHours(23, 59, 59, 999)

  const primerDia = getPrimerDiaMes(mesOffset)
  const ultimoDia = new Date(primerDia.getFullYear(), primerDia.getMonth() + 1, 0, 23, 59, 59, 999)

  const desde  = modo === 'semanal' ? lunes.toISOString()   : primerDia.toISOString()
  const hasta  = modo === 'semanal' ? domingo.toISOString() : ultimoDia.toISOString()
  const desdeDate = desde.split('T')[0]
  const hastaDate = hasta.split('T')[0]

  const periodoLabel = modo === 'semanal'
    ? `${lunes.toLocaleDateString('es-AR', { day: '2-digit', month: 'long' })} al ${domingo.toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' })}`
    : primerDia.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }).replace(/^\w/, c => c.toUpperCase())

  useEffect(() => { if (instalacion?.id) fetchInforme() }, [instalacion?.id, semanaOffset, mesOffset, modo])

  async function fetchInforme() {
    setLoading(true)
    const [{ data: ots }, { data: jornadas }] = await Promise.all([
      supabase.from('ordenes_trabajo')
        .select('id,tipo,numero,titulo,estado,prioridad,created_at,fecha_cierre,sectores(nombre),profiles!ordenes_trabajo_asignado_a_fkey(nombre)')
        .eq('instalacion_id', instalacion.id),
      supabase.from('jornadas')
        .select('id,fecha,horas,tecnico_id,ot_id,profiles(nombre),ordenes_trabajo(tipo,numero,titulo)')
        .eq('instalacion_id', instalacion.id)
        .gte('fecha', desdeDate)
        .lte('fecha', hastaDate),
    ])

    const todasOts   = ots ?? []
    const jornadasPer = jornadas ?? []

    const otsAbiertas  = todasOts.filter(o => ['pendiente','asignada','en_progreso'].includes(o.estado))
    const otsEjecucion = todasOts.filter(o => o.estado === 'en_progreso')
    const cerradasPer  = todasOts.filter(o => o.fecha_cierre && o.fecha_cierre >= desde && o.fecha_cierre <= hasta)
    const nuevasPer    = todasOts.filter(o => o.created_at >= desde && o.created_at <= hasta)
    const totalHoras   = jornadasPer.reduce((acc, j) => acc + Number(j.horas), 0)

    // HH por técnico
    const hhPorTecnico = {}
    jornadasPer.forEach(j => {
      const nombre = j.profiles?.nombre ?? 'Sin asignar'
      hhPorTecnico[nombre] = (hhPorTecnico[nombre] ?? 0) + Number(j.horas)
    })

    // HH por OT
    const hhPorOT = {}
    jornadasPer.forEach(j => {
      hhPorOT[j.ot_id] = (hhPorOT[j.ot_id] ?? 0) + Number(j.horas)
    })

    // KPIs acumulados (todos los tiempos)
    const totalOts      = todasOts.length
    const totalCerradas = todasOts.filter(o => ['cerrada','certificada'].includes(o.estado)).length
    const totalUrgentes = todasOts.filter(o => o.prioridad === 'urgente').length

    setData({
      otsAbiertas, otsEjecucion, cerradasPer, nuevasPer,
      jornadasPer, totalHoras, todasOts, hhPorTecnico, hhPorOT,
      kpis: { totalOts, totalCerradas, totalUrgentes },
    })
    setLoading(false)
  }

  /* ─── Export CSV ─── */
  async function exportarCSV() {
    if (!instalacion?.id) return
    setExporting(true)

    const [{ data: ots }, { data: jornadas }] = await Promise.all([
      supabase.from('ordenes_trabajo')
        .select('id,tipo,numero,titulo,estado,prioridad,created_at,fecha_cierre,sectores(nombre),profiles!ordenes_trabajo_asignado_a_fkey(nombre)')
        .eq('instalacion_id', instalacion.id)
        .gte('created_at', desde)
        .lte('created_at', hasta)
        .order('created_at', { ascending: true }),
      supabase.from('jornadas')
        .select('ot_id,horas')
        .eq('instalacion_id', instalacion.id)
        .gte('fecha', desdeDate)
        .lte('fecha', hastaDate),
    ])

    const hhMap = {}
    ;(jornadas ?? []).forEach(j => { hhMap[j.ot_id] = (hhMap[j.ot_id] ?? 0) + Number(j.horas) })

    const cabecera = ['Nº','Tipo','Título','Sector','Estado','Prioridad','Técnico','Fecha Solicitud','Fecha Cierre','HH Trabajadas']
    const filas = (ots ?? []).map(o => [
      `${o.tipo}-${String(o.numero).padStart(4,'0')}`,
      o.tipo,
      o.titulo,
      o.sectores?.nombre ?? '',
      o.estado,
      o.prioridad,
      o.profiles?.nombre ?? '',
      o.created_at ? new Date(o.created_at).toLocaleDateString('es-AR') : '',
      o.fecha_cierre ? new Date(o.fecha_cierre).toLocaleDateString('es-AR') : '',
      hhMap[o.id] ?? 0,
    ])

    const fn = `PRISMA_OTs_${instalacion.nombre.replace(/\s+/g,'_')}_${desdeDate}_${hastaDate}.csv`
    downloadCSV([cabecera, ...filas], fn)
    setExporting(false)
  }

  /* ─── Export Jornadas CSV ─── */
  async function exportarJornadasCSV() {
    if (!instalacion?.id) return
    setExporting(true)

    const { data: jornadas } = await supabase
      .from('jornadas')
      .select('fecha,horas,descripcion,profiles(nombre),ordenes_trabajo(tipo,numero,titulo)')
      .eq('instalacion_id', instalacion.id)
      .gte('fecha', desdeDate)
      .lte('fecha', hastaDate)
      .order('fecha', { ascending: true })

    const cabecera = ['Fecha','Técnico','OT','Título OT','Horas','Descripción']
    const filas = (jornadas ?? []).map(j => [
      j.fecha,
      j.profiles?.nombre ?? '',
      j.ordenes_trabajo ? `${j.ordenes_trabajo.tipo}-${String(j.ordenes_trabajo.numero).padStart(4,'0')}` : '',
      j.ordenes_trabajo?.titulo ?? '',
      j.horas,
      j.descripcion ?? '',
    ])

    const fn = `PRISMA_HH_${instalacion.nombre.replace(/\s+/g,'_')}_${desdeDate}_${hastaDate}.csv`
    downloadCSV([cabecera, ...filas], fn)
    setExporting(false)
  }

  /* ─── Render ─── */
  return (
    <Layout menuItems={MENU}>
      <div style={{ padding: '2rem', maxWidth: 1000, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.5rem', gap: 12 }}>
          <div>
            <h1 style={{ fontFamily: 'Montserrat', fontSize: '1.2rem', fontWeight: 800, color: '#fff', marginBottom: 4 }}>
              Informes — {modo === 'semanal' ? 'Semanal' : 'Mensual'}
            </h1>
            <p style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-600)' }}>
              {instalacion?.nombre}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {/* Toggle modo */}
            {['semanal','mensual'].map(m => (
              <button key={m} onClick={() => setModo(m)} style={{
                padding: '0.35rem 0.875rem', borderRadius: 7, border: 'none', cursor: 'pointer',
                fontFamily: 'Inter', fontSize: '0.72rem', fontWeight: 600,
                background: modo === m ? 'var(--orange-500)' : 'rgba(255,255,255,0.06)',
                color: modo === m ? '#fff' : 'var(--gray-400)',
              }}>
                {m === 'semanal' ? 'Semanal' : 'Mensual'}
              </button>
            ))}

            {/* Exportar */}
            <button onClick={exportarCSV} disabled={exporting} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '0.35rem 0.875rem', borderRadius: 7,
              background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)',
              color: '#10B981', fontFamily: 'Inter', fontSize: '0.72rem', fontWeight: 600,
              cursor: exporting ? 'default' : 'pointer',
            }}>
              <Download size={13} /> OTs Excel
            </button>
            <button onClick={exportarJornadasCSV} disabled={exporting} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '0.35rem 0.875rem', borderRadius: 7,
              background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.25)',
              color: '#60A5FA', fontFamily: 'Inter', fontSize: '0.72rem', fontWeight: 600,
              cursor: exporting ? 'default' : 'pointer',
            }}>
              <Download size={13} /> HH Excel
            </button>
          </div>
        </div>

        {/* Navegación de período */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8, marginBottom: '1.5rem',
          background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: 10, padding: '0.75rem 1rem',
        }}>
          {modo === 'semanal' ? (
            <>
              <button onClick={() => setSemanaOffset(v => v - 1)} style={{ background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--gray-400)', borderRadius: 7, width: 30, height: 30, cursor: 'pointer' }}>‹</button>
              <span style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-300)', flex: 1, textAlign: 'center' }}>{periodoLabel}</span>
              <button onClick={() => setSemanaOffset(v => Math.min(v + 1, 0))} disabled={semanaOffset === 0} style={{ background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.08)', color: semanaOffset === 0 ? 'var(--gray-700)' : 'var(--gray-400)', borderRadius: 7, width: 30, height: 30, cursor: semanaOffset === 0 ? 'default' : 'pointer' }}>›</button>
            </>
          ) : (
            <>
              <button onClick={() => setMesOffset(v => v - 1)} style={{ background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--gray-400)', borderRadius: 7, width: 30, height: 30, cursor: 'pointer' }}>‹</button>
              <span style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-300)', flex: 1, textAlign: 'center' }}>{periodoLabel}</span>
              <button onClick={() => setMesOffset(v => Math.min(v + 1, 0))} disabled={mesOffset === 0} style={{ background: 'var(--navy-700)', border: '1px solid rgba(255,255,255,0.08)', color: mesOffset === 0 ? 'var(--gray-700)' : 'var(--gray-400)', borderRadius: 7, width: 30, height: 30, cursor: mesOffset === 0 ? 'default' : 'pointer' }}>›</button>
            </>
          )}
        </div>

        {/* KPIs del período */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
          <KpiCard icon={ClipboardList} label="OTs Abiertas"    value={data?.otsAbiertas?.length}   color="var(--orange-500)" loading={loading} />
          <KpiCard icon={TrendingUp}    label="En Ejecución"    value={data?.otsEjecucion?.length}   color="var(--blue)"       loading={loading} />
          <KpiCard icon={CheckCircle}   label="Cerradas"        value={data?.cerradasPer?.length}    color="var(--green)"      loading={loading} />
          <KpiCard icon={Clock}         label="HH trabajadas"   value={data?.totalHoras ? `${data.totalHoras}h` : 0} color="var(--yellow)" loading={loading} sub={`${modo === 'semanal' ? 'esta semana' : 'este mes'}`} />
        </div>

        {/* KPIs acumulados */}
        <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.25rem', marginBottom: '1.5rem' }}>
          <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.78rem', fontWeight: 700, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart2 size={14} /> KPIs Acumulados — Total histórico
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
            {[
              { l: 'Total OTs registradas', v: data?.kpis?.totalOts, c: 'var(--orange-500)' },
              { l: 'OTs cerradas / certificadas', v: data?.kpis?.totalCerradas, c: 'var(--green)' },
              { l: 'OTs urgentes históricas', v: data?.kpis?.totalUrgentes, c: 'var(--red)' },
            ].map(k => (
              <div key={k.l} style={{ padding: '0.875rem 1rem', background: 'var(--navy-700)', borderRadius: 9, borderLeft: `3px solid ${k.c}` }}>
                <div style={{ fontFamily: 'Montserrat', fontSize: '1.4rem', fontWeight: 800, color: k.c, marginBottom: 2 }}>
                  {loading ? '—' : k.v ?? 0}
                </div>
                <div style={{ fontFamily: 'Inter', fontSize: '0.72rem', color: 'var(--gray-600)' }}>{k.l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* HH por técnico */}
        {data?.hhPorTecnico && Object.keys(data.hhPorTecnico).length > 0 && (
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.25rem', marginBottom: '1.5rem' }}>
            <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.78rem', fontWeight: 700, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.875rem' }}>
              Horas por Técnico — {periodoLabel}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {Object.entries(data.hhPorTecnico)
                .sort((a, b) => b[1] - a[1])
                .map(([nombre, horas]) => {
                  const pct = Math.min(100, (horas / Math.max(...Object.values(data.hhPorTecnico))) * 100)
                  return (
                    <div key={nombre} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-300)', width: 160, flexShrink: 0 }}>{nombre}</div>
                      <div style={{ flex: 1, height: 8, background: 'rgba(255,255,255,0.06)', borderRadius: 4, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${pct}%`, background: 'var(--orange-500)', borderRadius: 4 }} />
                      </div>
                      <div style={{ fontFamily: 'Montserrat', fontSize: '0.78rem', fontWeight: 700, color: 'var(--orange-400)', width: 50, textAlign: 'right', flexShrink: 0 }}>{horas}h</div>
                    </div>
                  )
                })}
            </div>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.25rem' }}>
          {/* Nuevas */}
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.25rem' }}>
            <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.78rem', fontWeight: 700, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.875rem' }}>
              OTs nuevas ({data?.nuevasPer?.length ?? 0})
            </h3>
            {loading ? (
              <div style={{ height: 80, background: 'var(--navy-700)', borderRadius: 8, animation: 'pulse-sk 1.4s ease infinite' }} />
            ) : (data?.nuevasPer ?? []).length === 0 ? (
              <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-700)', fontStyle: 'italic' }}>Sin nuevas OTs</p>
            ) : (data?.nuevasPer ?? []).map(ot => (
              <div key={ot.id} style={{ padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ fontFamily: 'Montserrat', fontSize: '0.68rem', fontWeight: 700, color: 'var(--gray-600)' }}>{ot.tipo}-{String(ot.numero).padStart(4,'0')}</span>
                  <Badge variant={ot.tipo === 'OTA' ? 'orange' : 'info'}>{ot.tipo}</Badge>
                </div>
                <div style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-300)' }}>{ot.titulo}</div>
              </div>
            ))}
          </div>

          {/* Cerradas */}
          <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.25rem' }}>
            <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.78rem', fontWeight: 700, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.875rem' }}>
              OTs cerradas ({data?.cerradasPer?.length ?? 0})
            </h3>
            {loading ? (
              <div style={{ height: 80, background: 'var(--navy-700)', borderRadius: 8, animation: 'pulse-sk 1.4s ease infinite' }} />
            ) : (data?.cerradasPer ?? []).length === 0 ? (
              <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-700)', fontStyle: 'italic' }}>Sin OTs cerradas</p>
            ) : (data?.cerradasPer ?? []).map(ot => (
              <div key={ot.id} style={{ padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.04)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontFamily: 'Montserrat', fontSize: '0.68rem', fontWeight: 700, color: 'var(--gray-600)' }}>{ot.tipo}-{String(ot.numero).padStart(4,'0')}</span>
                  <div style={{ fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-300)' }}>{ot.titulo}</div>
                </div>
                <Badge variant="success">Cerrada</Badge>
              </div>
            ))}
          </div>
        </div>

        {/* Jornadas detalle */}
        <div style={{ background: 'var(--navy-800)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '1.25rem' }}>
          <h3 style={{ fontFamily: 'Montserrat', fontSize: '0.78rem', fontWeight: 700, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.875rem' }}>
            Jornadas ({data?.jornadasPer?.length ?? 0} registros · {data?.totalHoras ?? 0}h total)
          </h3>
          {loading ? (
            <div style={{ height: 80, background: 'var(--navy-700)', borderRadius: 8, animation: 'pulse-sk 1.4s ease infinite' }} />
          ) : (data?.jornadasPer ?? []).length === 0 ? (
            <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'var(--gray-700)', fontStyle: 'italic' }}>Sin jornadas en este período</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    {['Fecha','Técnico','OT','Descripción','Hs'].map(h => (
                      <th key={h} style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontFamily: 'Inter', fontSize: '0.63rem', fontWeight: 600, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--gray-600)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(data?.jornadasPer ?? []).map(j => (
                    <tr key={j.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}
                      onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.02)'}
                      onMouseLeave={e => e.currentTarget.style.background='transparent'}
                    >
                      <td style={{ padding: '0.5rem 0.75rem', fontFamily: 'Inter', fontSize: '0.75rem', color: 'var(--gray-600)', whiteSpace: 'nowrap' }}>
                        {new Date(j.fecha + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'short', day: '2-digit', month: '2-digit' })}
                      </td>
                      <td style={{ padding: '0.5rem 0.75rem', fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-400)', whiteSpace: 'nowrap' }}>{j.profiles?.nombre}</td>
                      <td style={{ padding: '0.5rem 0.75rem', fontFamily: 'Montserrat', fontSize: '0.68rem', fontWeight: 700, color: 'var(--gray-600)', whiteSpace: 'nowrap' }}>
                        {j.ordenes_trabajo?.tipo}-{String(j.ordenes_trabajo?.numero ?? 0).padStart(4,'0')}
                      </td>
                      <td style={{ padding: '0.5rem 0.75rem', fontFamily: 'Inter', fontSize: '0.78rem', color: 'var(--gray-500)', maxWidth: 260 }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{j.descripcion ?? '—'}</div>
                      </td>
                      <td style={{ padding: '0.5rem 0.75rem', fontFamily: 'Montserrat', fontSize: '0.8rem', fontWeight: 700, color: 'var(--orange-400)', whiteSpace: 'nowrap' }}>{j.horas}h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
