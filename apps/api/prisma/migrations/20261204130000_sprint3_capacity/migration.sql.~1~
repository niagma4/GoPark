CREATE TABLE "ParkingCapacity" (
    "id" INTEGER NOT NULL,
    "total" INTEGER NOT NULL CHECK ("total" > 0),
    CONSTRAINT "ParkingCapacity_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ParkingCapacity_singleton" CHECK ("id" = 1)
);
INSERT INTO "ParkingCapacity" ("id", "total") VALUES (1, 20);
