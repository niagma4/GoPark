import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, Matches } from 'class-validator';
import { VehicleType } from '@prisma/client';
import { CurrentUser, Roles } from '../auth/decorators';
import { AuthUser, Role } from '../common/roles';
import { ParkingService } from './parking.service';

export class EntryDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @Matches(/^[A-Z0-9]{3,10}$/, { message: 'Ingrese una placa alfanumérica de 3 a 10 caracteres' })
  plate: string;

  @IsEnum(VehicleType)
  vehicleType: VehicleType;
}

@ApiTags('parking')
@Controller('parking')
export class ParkingController {
  constructor(private readonly parking: ParkingService) {}

  @Roles(Role.OPERATOR, Role.ADMIN)
  @Get()
  list(@Query('plate') plate?: string) {
    return this.parking.list(plate);
  }

  @Roles(Role.OPERATOR, Role.ADMIN)
  @Get('occupancy')
  occupancy() { return this.parking.occupancy(); }

  @Roles(Role.ADMIN)
  @Get('metrics')
  metrics() { return this.parking.metrics(); }

  @Roles(Role.OPERATOR, Role.ADMIN)
  @Get('ticket/:id')
  ticket(@Param('id', ParseUUIDPipe) id: string) { return this.parking.getTicket(id); }

  @Roles(Role.OPERATOR)
  @Post('entry')
  enter(@CurrentUser() user: AuthUser, @Body() dto: EntryDto) {
    return this.parking.enter(user.sub, dto.plate, dto.vehicleType);
  }

  @Roles(Role.OPERATOR)
  @Post(':id/exit')
  exit(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.parking.exit(user.sub, id);
  }
}
