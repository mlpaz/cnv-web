-- Certificación CNVC del facilitador: true = Formador/a certificado/a, false = comparte desde su experiencia.

-- AlterTable
ALTER TABLE "facilitator_profiles" ADD COLUMN     "isCnvcCertified" BOOLEAN NOT NULL DEFAULT false;
