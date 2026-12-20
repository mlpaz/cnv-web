-- Talleres y prácticas: tipo de actividad + programación estructurada
-- (recurrente semanal o encuentros con fecha). Reemplaza startsAt y el texto
-- libre "schedule". Orden: crear lo nuevo → copiar datos → borrar lo viejo.

-- CreateEnum
CREATE TYPE "ActivityKind" AS ENUM ('TALLER', 'PRACTICA');

-- CreateEnum
CREATE TYPE "ScheduleType" AS ENUM ('RECURRING', 'SESSIONS');

-- AlterTable: columnas nuevas
ALTER TABLE "workshops"
ADD COLUMN     "kind" "ActivityKind" NOT NULL DEFAULT 'TALLER',
ADD COLUMN     "recurringEndTime" TEXT,
ADD COLUMN     "recurringSince" DATE,
ADD COLUMN     "recurringStartTime" TEXT,
ADD COLUMN     "recurringWeekday" INTEGER,
ADD COLUMN     "scheduleType" "ScheduleType" NOT NULL DEFAULT 'SESSIONS';

-- CreateTable
CREATE TABLE "workshop_sessions" (
    "id" TEXT NOT NULL,
    "workshopId" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3),

    CONSTRAINT "workshop_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "workshop_sessions_workshopId_startsAt_idx" ON "workshop_sessions"("workshopId", "startsAt");

-- AddForeignKey
ALTER TABLE "workshop_sessions" ADD CONSTRAINT "workshop_sessions_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Datos: la fecha de inicio que tenía cada taller pasa a ser su primer encuentro.
INSERT INTO "workshop_sessions" ("id", "workshopId", "startsAt")
SELECT gen_random_uuid()::text, "id", "startsAt" FROM "workshops" WHERE "startsAt" IS NOT NULL;

-- Borrar lo viejo
DROP INDEX "workshops_profileId_startsAt_idx";
ALTER TABLE "workshops" DROP COLUMN "schedule",
DROP COLUMN "startsAt";

-- CreateIndex
CREATE INDEX "workshops_profileId_idx" ON "workshops"("profileId");
