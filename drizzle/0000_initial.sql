CREATE TABLE `departments` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`is_simulated` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE `kpi_definitions` (
	`id` text PRIMARY KEY NOT NULL,
	`area` text NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`unit` text NOT NULL,
	`sort_order` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `kpi_targets` (
	`id` integer PRIMARY KEY NOT NULL,
	`kpi_id` text NOT NULL,
	`department_id` text,
	`effective_from` text NOT NULL,
	`value` real NOT NULL,
	`is_simulated` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`kpi_id`) REFERENCES `kpi_definitions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "kpi_targets_date" CHECK(date("kpi_targets"."effective_from", '+0 days') is "kpi_targets"."effective_from")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `kpi_targets_org_unique` ON `kpi_targets` (`kpi_id`,`effective_from`) WHERE "kpi_targets"."department_id" is null;--> statement-breakpoint
CREATE UNIQUE INDEX `kpi_targets_department_unique` ON `kpi_targets` (`department_id`,`kpi_id`,`effective_from`) WHERE "kpi_targets"."department_id" is not null;--> statement-breakpoint
CREATE TABLE `readiness_assessments` (
	`id` integer PRIMARY KEY NOT NULL,
	`kpi_id` text NOT NULL,
	`department_id` text,
	`assessed_on` text NOT NULL,
	`value` real NOT NULL,
	`is_simulated` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`kpi_id`) REFERENCES `kpi_definitions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "readiness_assessments_percentage" CHECK("readiness_assessments"."value" between 0 and 100),
	CONSTRAINT "readiness_assessments_date" CHECK(date("readiness_assessments"."assessed_on", '+0 days') is "readiness_assessments"."assessed_on")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `readiness_assessments_org_unique` ON `readiness_assessments` (`assessed_on`,`kpi_id`) WHERE "readiness_assessments"."department_id" is null;--> statement-breakpoint
CREATE UNIQUE INDEX `readiness_assessments_department_unique` ON `readiness_assessments` (`department_id`,`assessed_on`,`kpi_id`) WHERE "readiness_assessments"."department_id" is not null;