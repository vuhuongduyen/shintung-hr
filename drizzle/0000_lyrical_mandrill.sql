CREATE TABLE `hr_actors` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `hr_actors_email_unique` ON `hr_actors` (`email`);--> statement-breakpoint
CREATE TABLE `hr_audit` (
	`id` text PRIMARY KEY NOT NULL,
	`dataset` text NOT NULL,
	`record_id` text NOT NULL,
	`actor_id` text NOT NULL,
	`actor_email` text NOT NULL,
	`operation` text NOT NULL,
	`before_json` text,
	`after_json` text NOT NULL,
	`at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `hr_outbox` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`recipient` text NOT NULL,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	`created_at` text NOT NULL,
	`sent_at` text,
	`provider_id` text,
	`error` text
);
--> statement-breakpoint
CREATE TABLE `hr_records` (
	`dataset` text NOT NULL,
	`id` text NOT NULL,
	`payload` text NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`updated_at` text NOT NULL,
	`mutation` text NOT NULL,
	PRIMARY KEY(`dataset`, `id`)
);
--> statement-breakpoint
CREATE TABLE `hr_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_id` text NOT NULL,
	`digest` text NOT NULL,
	`response` text NOT NULL,
	`at` text NOT NULL
);
