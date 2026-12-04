CREATE TYPE "VehicleType" AS ENUM ('CAR', 'MOTORCYCLE');
CREATE TABLE "ParkingVisit" (
    "id" TEXT NOT NULL,
    "plate" TEXT NOT NULL,
    "vehicleType" "VehicleType" NOT NULL,
    "enteredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "exitedAt" TIMESTAMP(3),
    "amount" INTEGER,
    "entryShiftId" TEXT NOT NULL,
    "exitShiftId" TEXT,
    CONSTRAINT "ParkingVisit_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ParkingVisit_plate_exitedAt_idx" ON "ParkingVisit"("plate", "exitedAt");
CREATE UNIQUE INDEX "ParkingVisit_one_active_plate" ON "ParkingVisit"("plate") WHERE "exitedAt" IS NULL;
ALTER TABLE "ParkingVisit" ADD CONSTRAINT "ParkingVisit_entryShiftId_fkey" FOREIGN KEY ("entryShiftId") REFERENCES "CashShift"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ParkingVisit" ADD CONSTRAINT "ParkingVisit_exitShiftId_fkey" FOREIGN KEY ("exitShiftId") REFERENCES "CashShift"("id") ON DELETE SET NULL ON UPDATE CASCADE;
