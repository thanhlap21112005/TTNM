-- AlterTable
ALTER TABLE `application` MODIFY `status` ENUM('SAVED', 'PREPARING', 'SUBMITTED', 'WAITING', 'INTERVIEW', 'OFFER', 'REJECTED', 'WITHDRAWN') NOT NULL DEFAULT 'SAVED';

-- AlterTable
ALTER TABLE `applicationstatushistory` MODIFY `status` ENUM('SAVED', 'PREPARING', 'SUBMITTED', 'WAITING', 'INTERVIEW', 'OFFER', 'REJECTED', 'WITHDRAWN') NOT NULL;

-- AlterTable
ALTER TABLE `assessmentoption` ADD COLUMN `description` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `career` ADD COLUMN `code` VARCHAR(191) NULL,
    ADD COLUMN `compare` JSON NULL,
    ADD COLUMN `highlight` VARCHAR(191) NULL,
    ADD COLUMN `majors` JSON NULL,
    ADD COLUMN `nearHome` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `roadmapTemplate` JSON NULL,
    ADD COLUMN `shortName` VARCHAR(191) NULL,
    ADD COLUMN `subtitle` VARCHAR(191) NULL,
    ADD COLUMN `tasks` JSON NULL,
    ADD COLUMN `tone` VARCHAR(191) NULL,
    ADD COLUMN `traits` JSON NULL;

-- AlterTable
ALTER TABLE `careerresource` ADD COLUMN `subtitle` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `careerskill` ADD COLUMN `focusHint` VARCHAR(191) NULL,
    ADD COLUMN `focusTitle` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `jobposting` ADD COLUMN `beginnerFriendly` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `costInfo` VARCHAR(191) NULL,
    ADD COLUMN `isSample` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `lowCost` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `remote` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `requirements` JSON NULL,
    ADD COLUMN `tags` JSON NULL;

-- AlterTable
ALTER TABLE `resume` ADD COLUMN `reviewed` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `roadmapstep` ADD COLUMN `detail` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `studentprofile` ADD COLUMN `desiredOpportunity` VARCHAR(191) NULL;
