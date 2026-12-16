CREATE TABLE `iksim_audit_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`actorUserId` int,
	`subjectUserId` int,
	`action` varchar(80) NOT NULL,
	`outcome` enum('success','failure') NOT NULL,
	`metadata` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `iksim_audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `iksim_auth_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`tokenHash` varchar(64) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`expiresAt` timestamp NOT NULL,
	`revokedAt` timestamp,
	CONSTRAINT `iksim_auth_sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `iksim_session_token_uq` UNIQUE(`tokenHash`)
);
--> statement-breakpoint
CREATE TABLE `iksim_transactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`walletId` int NOT NULL,
	`kind` enum('activation_reward','credit','debit','adjustment') NOT NULL,
	`direction` enum('credit','debit') NOT NULL,
	`amount` bigint NOT NULL,
	`currency` varchar(8) NOT NULL DEFAULT 'IU',
	`idempotencyKey` varchar(96) NOT NULL,
	`description` varchar(160) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `iksim_transactions_id` PRIMARY KEY(`id`),
	CONSTRAINT `iksim_transaction_idempotency_uq` UNIQUE(`idempotencyKey`)
);
--> statement-breakpoint
CREATE TABLE `iksim_user_profiles` (
	`userId` int NOT NULL,
	`displayName` varchar(80) NOT NULL,
	`bio` text,
	`tier` varchar(32) NOT NULL DEFAULT 'wanderer',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `iksim_user_profiles_userId` PRIMARY KEY(`userId`)
);
--> statement-breakpoint
CREATE TABLE `iksim_users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(320) NOT NULL,
	`username` varchar(20) NOT NULL,
	`iksimId` varchar(24) NOT NULL,
	`passwordHash` varchar(255) NOT NULL,
	`role` enum('user','admin') NOT NULL DEFAULT 'user',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp,
	CONSTRAINT `iksim_users_id` PRIMARY KEY(`id`),
	CONSTRAINT `iksim_users_email_uq` UNIQUE(`email`),
	CONSTRAINT `iksim_users_username_uq` UNIQUE(`username`),
	CONSTRAINT `iksim_users_id_uq` UNIQUE(`iksimId`)
);
--> statement-breakpoint
CREATE TABLE `iksim_wallets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`currency` varchar(8) NOT NULL DEFAULT 'IU',
	`balance` bigint NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `iksim_wallets_id` PRIMARY KEY(`id`),
	CONSTRAINT `iksim_wallet_user_uq` UNIQUE(`userId`)
);
--> statement-breakpoint
ALTER TABLE `iksim_audit_logs` ADD CONSTRAINT `iksim_audit_logs_actorUserId_iksim_users_id_fk` FOREIGN KEY (`actorUserId`) REFERENCES `iksim_users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `iksim_audit_logs` ADD CONSTRAINT `iksim_audit_logs_subjectUserId_iksim_users_id_fk` FOREIGN KEY (`subjectUserId`) REFERENCES `iksim_users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `iksim_auth_sessions` ADD CONSTRAINT `iksim_auth_sessions_userId_iksim_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `iksim_users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `iksim_transactions` ADD CONSTRAINT `iksim_transactions_userId_iksim_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `iksim_users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `iksim_transactions` ADD CONSTRAINT `iksim_transactions_walletId_iksim_wallets_id_fk` FOREIGN KEY (`walletId`) REFERENCES `iksim_wallets`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `iksim_user_profiles` ADD CONSTRAINT `iksim_user_profiles_userId_iksim_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `iksim_users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `iksim_wallets` ADD CONSTRAINT `iksim_wallets_userId_iksim_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `iksim_users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `iksim_audit_subject_created_idx` ON `iksim_audit_logs` (`subjectUserId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `iksim_audit_action_created_idx` ON `iksim_audit_logs` (`action`,`createdAt`);--> statement-breakpoint
CREATE INDEX `iksim_session_user_idx` ON `iksim_auth_sessions` (`userId`);--> statement-breakpoint
CREATE INDEX `iksim_transaction_user_created_idx` ON `iksim_transactions` (`userId`,`createdAt`);