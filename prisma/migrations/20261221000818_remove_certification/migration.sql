-- Se elimina la certificación (CNVC certificado / en proceso / independiente) del perfil.

-- AlterTable
ALTER TABLE "facilitator_profiles" DROP COLUMN "certification";

-- DropEnum
DROP TYPE "Certification";
