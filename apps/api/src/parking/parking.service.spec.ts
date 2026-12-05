import { ConflictException, ForbiddenException } from '@nestjs/common';
import { ParkingService } from './parking.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ParkingService — capacidad', () => {
  const create = jest.fn();
  const count = jest.fn();
  const query = jest.fn();
  const tx = { $queryRaw: query, parkingVisit: { count, create } };
  const service = new ParkingService({ $transaction: (fn: (arg: typeof tx) => unknown) => fn(tx) } as unknown as PrismaService);

  beforeEach(() => { jest.resetAllMocks(); });

  it('rechaza entrada sin turno abierto', async () => {
    query.mockResolvedValueOnce([]);
    await expect(service.enter('u1', 'ABC123', 'CAR')).rejects.toBeInstanceOf(ForbiddenException);
    expect(create).not.toHaveBeenCalled();
  });

  it('rechaza una entrada cuando el aforo está lleno', async () => {
    query.mockResolvedValueOnce([{ id: 's1' }]).mockResolvedValueOnce([{ total: 20 }]);
    count.mockResolvedValueOnce(20);
    await expect(service.enter('u1', 'ABC123', 'CAR')).rejects.toBeInstanceOf(ConflictException);
    expect(create).not.toHaveBeenCalled();
  });

  it('registra una entrada cuando hay cupos', async () => {
    query.mockResolvedValueOnce([{ id: 's1' }]).mockResolvedValueOnce([{ total: 20 }]);
    count.mockResolvedValueOnce(19);
    create.mockResolvedValueOnce({ id: 'visit' });
    await expect(service.enter('u1', 'ABC123', 'CAR')).resolves.toEqual({ id: 'visit' });
    expect(create).toHaveBeenCalledWith({ data: { plate: 'ABC123', vehicleType: 'CAR', entryShiftId: 's1' } });
  });
});
