'use client';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, post } from '@/lib/api';
import { ParkingOccupancy, ParkingVisit } from '@/lib/types';
import { formatCOP, formatDateTime } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { ErrorAlert } from '@/components/ui/alert';
import { QRCodeSVG } from 'qrcode.react';
import { QrScanner } from './qr-scanner';

export function ParkingOperation({ onPayment }: { onPayment: () => Promise<void> }) {
  const [plate, setPlate] = useState('');
  const [vehicleType, setVehicleType] = useState<ParkingVisit['vehicleType']>('CAR');
  const [search, setSearch] = useState('');
  const [visits, setVisits] = useState<ParkingVisit[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [occupancy, setOccupancy] = useState<ParkingOccupancy | null>(null);
  const [ticket, setTicket] = useState<ParkingVisit | null>(null);
  const [scan, setScan] = useState(false);
  const [ticketCode, setTicketCode] = useState('');
  const load = useCallback(async (query = '') => {
    try { const [records, capacity] = await Promise.all([api<ParkingVisit[]>(`/parking?plate=${encodeURIComponent(query)}`), api<ParkingOccupancy>('/parking/occupancy')]); setVisits(records); setOccupancy(capacity); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo consultar'); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function enter(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(null); setNotice('');
    try {
      const visit = await post<ParkingVisit>('/parking/entry', { plate, vehicleType });
      setPlate(''); setSearch('');
      setNotice(`Entrada registrada: ${visit.plate}. Ticket: ${visit.id}`);
      setTicket(visit);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo registrar'); }
    finally { setBusy(false); }
  }

  const lookupTicket = useCallback(async (code: string) => {
    setScan(false); setError(null); setNotice(''); setTicket(null);
    const id = code.trim().replace(/^GOPARK:/, '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) { setError('Código de ticket inválido'); return; }
    try { const item = await api<ParkingVisit>(`/parking/ticket/${id}`); setTicket(item); setVisits([item]); setSearch(item.plate); setNotice(`Ticket encontrado: ${item.plate}`); }
    catch (e) { setError(e instanceof Error ? e.message : 'Ticket no encontrado'); }
  }, []);

  async function exit(visit: ParkingVisit) {
    if (!window.confirm(`¿Registrar salida y cobrar ${visit.plate}? Se aplicará la tarifa vigente de demostración.`)) return;
    setBusy(true); setError(null); setNotice('');
    try {
      const result = await post<ParkingVisit>(`/parking/${visit.id}/exit`);
      setTicket(result);
      setNotice(`Salida registrada: ${result.plate}. Cobro: ${formatCOP(result.amount ?? 0)}.`);
      await load(search); await onPayment();
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo cobrar'); }
    finally { setBusy(false); }
  }

  return <div className="mt-5 space-y-5">
    {occupancy && <div className="rounded-lg border border-slate-200 p-3"><p className="font-semibold">Aforo: {occupancy.occupied}/{occupancy.total} ocupados · {occupancy.available} disponibles</p><progress className="mt-2 w-full accent-emerald-600" value={occupancy.occupied} max={occupancy.total} /></div>}
    <p className="text-sm text-slate-500">Tarifas demo por hora iniciada: automóvil $3.000 · moto $1.500.</p>
    <form onSubmit={enter} className="grid gap-3 sm:grid-cols-2">
      <div><Label htmlFor="plate">Placa</Label><Input id="plate" required pattern="[A-Za-z0-9]{3,10}" value={plate} onChange={e => setPlate(e.target.value.toUpperCase())} placeholder="ABC123" /></div>
      <div><Label htmlFor="type">Vehículo</Label><select id="type" className="h-11 w-full rounded-lg border border-slate-300 px-3" value={vehicleType} onChange={e => setVehicleType(e.target.value as ParkingVisit['vehicleType'])}><option value="CAR">Automóvil</option><option value="MOTORCYCLE">Motocicleta</option></select></div>
      <Button type="submit" loading={busy} className="sm:col-span-2">Registrar entrada</Button>
    </form>
    <ErrorAlert message={error} />
    {notice && <p role="status" className="break-words rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
    {ticket && <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 p-4"><QRCodeSVG value={`GOPARK:${ticket.id}`} size={128} marginSize={2} /><div className="min-w-0 flex-1"><p className="font-bold">Ticket GoPark · {ticket.plate}</p><p className="text-xs text-slate-500">Entrada: {formatDateTime(ticket.enteredAt)}</p><p className="break-all text-xs">{ticket.id}</p><p className="text-sm">{ticket.exitedAt ? `Pagado: ${formatCOP(ticket.amount ?? 0)}` : 'Activo'}</p></div></div>}
    <div className="space-y-2"><Button variant="outline" onClick={() => setScan(!scan)}>{scan ? 'Cerrar cámara' : 'Escanear ticket QR'}</Button>{scan && <QrScanner onScan={lookupTicket} />}<form className="flex gap-2" onSubmit={e => { e.preventDefault(); void lookupTicket(ticketCode); }}><Input aria-label="Código de ticket" placeholder="Código de ticket" value={ticketCode} onChange={e => setTicketCode(e.target.value)} /><Button variant="outline" type="submit">Consultar</Button></form></div>
    <form onSubmit={e => { e.preventDefault(); setError(null); void load(search); }} className="flex gap-2">
      <Input aria-label="Buscar placa" placeholder="Buscar por placa" value={search} onChange={e => setSearch(e.target.value)} />
      <Button type="submit" variant="outline">Buscar</Button>
    </form>
    <div className="space-y-2">
      <h2 className="font-bold">Registros vehiculares</h2>
      {!visits.length && <p className="text-sm text-slate-500">No hay registros para mostrar.</p>}
      {visits.map(v => <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
        <div><p className="font-bold">{v.plate} · {v.vehicleType === 'CAR' ? 'Automóvil' : 'Moto'}</p><p className="text-xs text-slate-500">Entrada: {formatDateTime(v.enteredAt)}</p>{v.exitedAt && <p className="text-xs text-slate-500">Salida: {formatDateTime(v.exitedAt)}</p>}</div>
        {v.exitedAt ? <span className="text-sm font-semibold text-emerald-700">Pagado {formatCOP(v.amount ?? 0)}</span> : <Button variant="outline" disabled={busy} onClick={() => void exit(v)}>Cobrar salida</Button>}
      </div>)}
    </div>
  </div>;
}
