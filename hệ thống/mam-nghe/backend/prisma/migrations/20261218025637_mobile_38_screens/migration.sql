-- AlterTable
ALTER TABLE `career` ADD COLUMN `careerPath` JSON NULL,
    ADD COLUMN `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `familyTags` JSON NULL,
    ADD COLUMN `salaryMax` INTEGER NULL,
    ADD COLUMN `salaryMin` INTEGER NULL,
    ADD COLUMN `salarySource` VARCHAR(191) NULL,
    ADD COLUMN `stability` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `jobposting` ADD COLUMN `companyInfo` JSON NULL,
    ADD COLUMN `deadline` DATETIME(3) NULL,
    ADD COLUMN `stipend` INTEGER NULL,
    ADD COLUMN `wardId` INTEGER NULL;

-- AlterTable
ALTER TABLE `resume` ADD COLUMN `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `isDefault` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `title` VARCHAR(191) NULL,
    ADD COLUMN `usedCount` INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `roadmapstep` ADD COLUMN `projectId` INTEGER NULL;

-- AlterTable
ALTER TABLE `studentprofile` ADD COLUMN `familyInfluence` INTEGER NULL,
    ADD COLUMN `familyNearHome` VARCHAR(191) NULL,
    ADD COLUMN `familyOccupations` JSON NULL,
    ADD COLUMN `familyPreferred` JSON NULL,
    ADD COLUMN `familySupport` VARCHAR(191) NULL,
    ADD COLUMN `homeWardId` INTEGER NULL;

-- AlterTable
ALTER TABLE `userpreference` ADD COLUMN `decisionWeights` JSON NULL,
    ADD COLUMN `emailEnabled` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `lastDigestAt` DATETIME(3) NULL,
    ADD COLUMN `notifyApplication` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `notifyEmail` VARCHAR(191) NULL,
    ADD COLUMN `notifyNewCareers` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `notifyNewJobs` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `notifyRoadmap` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `pushEnabled` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `radiusKm` INTEGER NULL,
    ADD COLUMN `wardIds` JSON NULL;

-- CreateTable
CREATE TABLE `Ward` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `province` VARCHAR(191) NOT NULL,
    `lat` DOUBLE NOT NULL,
    `lng` DOUBLE NOT NULL,
    `rentMin` INTEGER NOT NULL,
    `rentMax` INTEGER NOT NULL,
    `foodMin` INTEGER NOT NULL,
    `foodMax` INTEGER NOT NULL,
    `transportMin` INTEGER NOT NULL,
    `transportMax` INTEGER NOT NULL,
    `utilityMin` INTEGER NOT NULL,
    `utilityMax` INTEGER NOT NULL,
    `costSource` VARCHAR(191) NULL,

    UNIQUE INDEX `Ward_province_name_key`(`province`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PracticeProject` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `careerId` INTEGER NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `level` VARCHAR(191) NOT NULL,
    `weeks` INTEGER NOT NULL,
    `skills` JSON NOT NULL,
    `output` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `PracticeProject_careerId_title_key`(`careerId`, `title`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StudentProject` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `projectId` INTEGER NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PLANNED',
    `evidenceUrl` VARCHAR(191) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `StudentProject_userId_projectId_key`(`userId`, `projectId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Mentor` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `role` VARCHAR(191) NOT NULL,
    `bio` VARCHAR(191) NOT NULL,
    `careerId` INTEGER NULL,
    `responseDays` INTEGER NOT NULL DEFAULT 2,
    `isSample` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `Mentor_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MentorQuestion` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NULL,
    `mentorId` INTEGER NULL,
    `careerId` INTEGER NULL,
    `question` TEXT NOT NULL,
    `answer` TEXT NULL,
    `anonymous` BOOLEAN NOT NULL DEFAULT true,
    `helpful` INTEGER NOT NULL DEFAULT 0,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `answeredAt` DATETIME(3) NULL,

    INDEX `MentorQuestion_careerId_status_idx`(`careerId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InterviewQuestion` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `careerId` INTEGER NULL,
    `category` VARCHAR(191) NOT NULL,
    `content` VARCHAR(191) NOT NULL,
    `tip` TEXT NOT NULL,
    `position` INTEGER NOT NULL DEFAULT 0,

    UNIQUE INDEX `InterviewQuestion_careerId_content_key`(`careerId`, `content`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InterviewPractice` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `questionId` INTEGER NOT NULL,
    `note` TEXT NULL,
    `practicedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `InterviewPractice_userId_questionId_key`(`userId`, `questionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EmailMessage` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `to` VARCHAR(191) NOT NULL,
    `subject` VARCHAR(191) NOT NULL,
    `payload` JSON NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'QUEUED',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `sentAt` DATETIME(3) NULL,

    INDEX `EmailMessage_userId_createdAt_idx`(`userId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PasswordReset` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `phone` VARCHAR(191) NOT NULL,
    `codeHash` VARCHAR(191) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `usedAt` DATETIME(3) NULL,
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PasswordReset_phone_idx`(`phone`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `JobSkill` (
    `jobId` INTEGER NOT NULL,
    `skillId` INTEGER NOT NULL,
    `requiredLevel` ENUM('KNOWN', 'BASIC', 'LEARNING') NOT NULL DEFAULT 'BASIC',

    PRIMARY KEY (`jobId`, `skillId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `PracticeProject` ADD CONSTRAINT `PracticeProject_careerId_fkey` FOREIGN KEY (`careerId`) REFERENCES `Career`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JobPosting` ADD CONSTRAINT `JobPosting_wardId_fkey` FOREIGN KEY (`wardId`) REFERENCES `Ward`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JobSkill` ADD CONSTRAINT `JobSkill_jobId_fkey` FOREIGN KEY (`jobId`) REFERENCES `JobPosting`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JobSkill` ADD CONSTRAINT `JobSkill_skillId_fkey` FOREIGN KEY (`skillId`) REFERENCES `Skill`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
