-- Ubicación de cada actividad (como la del facilitador): provincia + punto en el mapa.
-- Las virtuales quedan en null.

-- AlterTable
ALTER TABLE "workshops" ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "longitude" DOUBLE PRECISION,
ADD COLUMN     "province" TEXT;

-- CreateIndex
CREATE INDEX "workshops_isPublished_province_idx" ON "workshops"("isPublished", "province");
