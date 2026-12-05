import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { ShiftsModule } from './shifts/shifts.module';
import { UsersModule } from './users/users.module';
import { ParkingModule } from './parking/parking.module';

@Module({
  imports: [PrismaModule, UsersModule, AuthModule, ShiftsModule, ParkingModule],
  controllers: [HealthController],
})
export class AppModule {}
