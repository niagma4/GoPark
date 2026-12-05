'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppHeader } from '@/components/app-header';
import { Badge, ResultBadge } from '@/components/ui/badge';
import { Card, Stat } from '@/components/ui/card';
import { api, ApiError } from '@/lib/api';
import { resultOf, type CashShift, type User, type ParkingMetrics } from '@/lib/types';
import { formatCOP, formatDateTime } from '@/lib/utils';
import { Button } from '@/components/ui/button';

/**
 * Área del administrador. Sprint 1: auditoría de turnos de caja (HU-02) y usuarios (HU-01).
 * El dashboard de ocupación e ingresos llega en el Sprint 4 (HU-07).
 */
export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [shifts, setShifts] = useState<CashShift[]>([]);
  const [users, setUsers] = useState<(User & { active: boolean })[]>([]);
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<ParkingMetrics | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api<{ user: User }>('/auth/me'),
      api<CashShift[]>('/shifts'),
      api<(User & { active: boolean })[]>('/users'),
      api<ParkingMetrics>('/parking/metrics'),
    ])
      .then(([me, s, u, m]) => {
        setUser(me.user);
        setShifts(s);
        setUsers(u);
        setMetrics(m);
      })
      .catch((e) => { if (e instanceof ApiError && e.status === 401) router.replace('/login'); else setError('No se pudo cargar la información del panel.'); })
      .finally(() => setLoading(false));
  }, [router]);

  const open = shifts.filter((s) => s.status === 'OPEN').length;
  const closed = shifts.filter((s) => s.status === 'CLOSED');
  const totalDiff = closed.reduce((acc, s) => acc + (s.difference ?? 0), 0);

  function exportCsv() {
    if (!metrics) return;
    const quote = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const lines = [['Placa', 'Tipo', 'Entrada', 'Salida', 'Cobro COP'], ...metrics.visits.map(v => [v.plate, v.vehicleType, v.enteredAt, v.exitedAt, v.amount])];
    const url = URL.createObjectURL(new Blob(['\uFEFF', lines.map(row => row.map(quote).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'gopark-registros.csv'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <>
      <AppHeader user={user} section="Administración" />
      <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Panel de control GoPark</h1><p className="text-sm text-slate-500">Ocupación actual y recaudo histórico.</p></div><Button variant="outline" disabled={!metrics} onClick={exportCsv}>Exportar CSV (Excel)</Button></div>
        {metrics && <><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Stat label="Cupos ocupados" value={`${metrics.occupied}/${metrics.total}`} /><Stat label="Cupos disponibles" value={String(metrics.available)} /><Stat label="Salidas registradas" value={String(metrics.closed)} /><Stat label="Recaudo histórico" value={formatCOP(metrics.revenue)} /></div><Card className="p-4"><h2 className="font-bold">Ocupación actual</h2><progress className="mt-2 w-full accent-emerald-600" value={metrics.occupied} max={metrics.total} /><p className="text-sm text-slate-500">{Math.round(metrics.occupied / metrics.total * 100)}% de ocupación</p></Card><Card className="overflow-x-auto p-4"><h2 className="font-bold">Últimos 100 registros vehiculares</h2><table className="mt-3 w-full min-w-[600px] text-sm"><thead><tr className="text-left text-slate-500">{['Placa','Tipo','Entrada','Salida','Cobro'].map(h => <th key={h} className="p-2">{h}</th>)}</tr></thead><tbody>{metrics.visits.map(v => <tr key={v.id} className="border-t"><td className="p-2 font-medium">{v.plate}</td><td className="p-2">{v.vehicleType === 'CAR' ? 'Auto' : 'Moto'}</td><td className="p-2">{formatDateTime(v.enteredAt)}</td><td className="p-2">{formatDateTime(v.exitedAt)}</td><td className="p-2">{formatCOP(v.amount)}</td></tr>)}</tbody></table></Card></>}
        <div>
          <h1 className="text-2xl font-bold">Auditoría de turnos de caja</h1>
          <p className="text-sm text-slate-500">Arqueo de cada turno: total esperado frente al efectivo declarado por el cajero.</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Turnos abiertos" value={String(open)} />
          <Stat label="Turnos cerrados" value={String(closed.length)} />
          <Stat
            label="Diferencia acumulada"
            value={`${totalDiff > 0 ? '+' : ''}${formatCOP(totalDiff)}`}
            tone={totalDiff === 0 ? 'ok' : totalDiff < 0 ? 'bad' : 'warn'}
          />
        </div>

        <Card className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                {['Cajero', 'Apertura', 'Cierre', 'Base', 'Esperado', 'Declarado', 'Diferencia', 'Estado'].map((h) => (
                  <th key={h} className="px-4 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                    Cargando…
                  </td>
                </tr>
              )}
              {!loading && shifts.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                    Aún no hay turnos registrados.
                  </td>
                </tr>
              )}
              {shifts.map((s) => (
                <tr key={s.id} className="tabular-nums">
                  <td className="px-4 py-3 font-medium">{s.user.name}</td>
                  <td className="px-4 py-3">{formatDateTime(s.openedAt)}</td>
                  <td className="px-4 py-3">{formatDateTime(s.closedAt)}</td>
                  <td className="px-4 py-3">{formatCOP(s.openingAmount)}</td>
                  <td className="px-4 py-3">{formatCOP(s.expectedAmount)}</td>
                  <td className="px-4 py-3">{formatCOP(s.declaredAmount)}</td>
                  <td className="px-4 py-3">{s.difference == null ? '—' : `${s.difference > 0 ? '+' : ''}${formatCOP(s.difference)}`}</td>
                  <td className="px-4 py-3">
                    {s.status === 'OPEN' ? <Badge tone="blue">Abierto</Badge> : <ResultBadge result={resultOf(s.difference)} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="p-6">
          <h2 className="font-bold">Usuarios</h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {users.map((u) => (
              <li key={u.id} className="flex items-center justify-between py-2 text-sm">
                <span>
                  <span className="font-medium">{u.name}</span> <span className="text-slate-500">· {u.email}</span>
                </span>
                <Badge tone={u.role === 'ADMIN' ? 'blue' : 'slate'}>{u.role === 'ADMIN' ? 'Administrador' : 'Operador'}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </main>
    </>
  );
}
