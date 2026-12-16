ALTER TABLE `iksim_wallets`
  ADD `totalEarned` bigint NOT NULL DEFAULT 0,
  ADD `totalSpent` bigint NOT NULL DEFAULT 0,
  ADD `pendingRewards` bigint NOT NULL DEFAULT 0,
  ADD `isFrozen` boolean NOT NULL DEFAULT false,
  ADD `frozenAt` timestamp NULL,
  ADD `frozenBy` int NULL,
  ADD `freezeReason` varchar(240) NULL;
--> statement-breakpoint
ALTER TABLE `iksim_wallets` ADD CONSTRAINT `iksim_wallets_frozenBy_iksim_users_id_fk` FOREIGN KEY (`frozenBy`) REFERENCES `iksim_users`(`id`) ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `iksim_transactions`
  ADD `reference` varchar(96) NULL,
  ADD `metadata` text NULL;
--> statement-breakpoint
CREATE TABLE `iksim_reward_rules` (
  `id` int AUTO_INCREMENT NOT NULL,
  `code` varchar(64) NOT NULL,
  `source` varchar(120) NOT NULL,
  `amount` bigint NOT NULL,
  `enabled` boolean NOT NULL DEFAULT true,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `iksim_reward_rules_id` PRIMARY KEY(`id`),
  CONSTRAINT `iksim_reward_rule_code_uq` UNIQUE(`code`)
);
--> statement-breakpoint
INSERT INTO `iksim_reward_rules` (`code`, `source`, `amount`, `enabled`) VALUES ('activation', 'مكافأة تفعيل الحساب', 100, true);
--> statement-breakpoint
UPDATE `iksim_wallets` w
JOIN (
  SELECT `walletId`, COALESCE(SUM(CASE WHEN `direction` = 'credit' THEN `amount` ELSE 0 END), 0) AS earned,
         COALESCE(SUM(CASE WHEN `direction` = 'debit' THEN `amount` ELSE 0 END), 0) AS spent
  FROM `iksim_transactions` GROUP BY `walletId`
) t ON t.`walletId` = w.`id`
SET w.`totalEarned` = t.earned, w.`totalSpent` = t.spent;
--> statement-breakpoint
UPDATE `iksim_wallets` SET `totalEarned` = `balance` WHERE `totalEarned` = 0 AND `balance` > 0;
