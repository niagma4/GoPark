import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, VehicleType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { calculateTariff } from './tariff';

@Injectable()
export class ParkingService {
  constructor(private readonly prisma: PrismaService) {}

  list(plate?: string) {
    return this.prisma.parkingVisit.findMany({
      where: plate ? { plate: { contains: plate.trim().toUpperCase() } } : undefined,
      orderBy: { enteredAt: 'desc' }, take: 100,
    });
  }

  async getTicket(id: string) {
    const visit = await this.prisma.parkingVisit.findUnique({ where: { id } });
    if (!visit) throw new NotFoundException('Ticket no encontrado');
    return visit;
  }

  async occupancy() {
    const [capacity, occupied] = await Promise.all([
      this.prisma.parkingCapacity.findUniqueOrThrow({ where: { id: 1 } }),
      this.prisma.parkingVisit.count({ where: { exitedAt: null } }),
    ]);
    return { total: capacity.total, occupied, available: Math.max(0, capacity.total - occupied) };
  }

  async metrics() {
    const [occupancy, totals, closed, visits] = await Promise.all([
      this.occupancy(),
      this.prisma.parkingVisit.aggregate({ _sum: { amount: true }, where: { exitedAt: { not: null } } }),
      this.prisma.parkingVisit.count({ where: { exitedAt: { not: null } } }),
      this.list(),
    ]);
    return { ...occupancy, revenue: totals._sum.amount ?? 0, closed, visits };
  }

  private async lockShift(tx: Prisma.TransactionClient, userId: string) {
    const rows = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "CashShift" WHERE "userId" = ${userId} AND status = 'OPEN' FOR UPDATE`;
    if (!rows[0]) throw new ForbiddenException('Debe abrir un turno de caja antes de operar');
    return rows[0].id;
  }

  async enter(userId: string, plate: string, vehicleType: VehicleType) {
    try {
      return await this.prisma.$transaction(async tx => {
        const entryShiftId = await this.lockShift(tx, userId);
        const rows = await tx.$queryRaw<{ total: number }[]>`SELECT total FROM "ParkingCapacity" WHERE id = 1 FOR UPDATE`;
        const occupied = await tx.parkingVisit.count({ where: { exitedAt: null } });
        if (!rows[0] || occupied >= rows[0].total) throw new ConflictException('El parqueadero no tiene cupos disponibles');
        return tx.parkingVisit.create({ data: { plate, vehicleType, entryShiftId } });
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('La placa ya tiene una entrada activa');
      }
      throw e;
    }
  }

  async exit(userId: string, id: string) {
    return this.prisma.$transaction(async tx => {
      const exitShiftId = await this.lockShift(tx, userId);
      const visit = await tx.parkingVisit.findUnique({ where: { id } });
      if (!visit) throw new NotFoundException('Registro no encontrado');
      if (visit.exitedAt) throw new ConflictException('El vehículo ya salió');
      const exitedAt = new Date();
      const amount = calculateTariff(visit.vehicleType, visit.enteredAt, exitedAt);
      const updated = await tx.parkingVisit.updateMany({ where: { id, exitedAt: null }, data: { exitedAt, amount, exitShiftId } });
      if (!updated.count) throw new ConflictException('El vehículo ya salió');
      await tx.cashShift.update({ where: { id: exitShiftId }, data: { cashCollected: { increment: amount } } });
      return { ...visit, exitedAt, amount, exitShiftId };
    });
  }
}
