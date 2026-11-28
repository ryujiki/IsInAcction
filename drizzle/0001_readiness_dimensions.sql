ALTER TABLE `kpi_definitions` ADD `calculation` text DEFAULT '' NOT NULL;
--> statement-breakpoint
CREATE TABLE `__new_readiness_assessments` (
	`id` integer PRIMARY KEY NOT NULL,
	`kpi_id` text NOT NULL,
	`department_id` text,
	`assessed_on` text NOT NULL,
	`value` real NOT NULL,
	`source_type` text DEFAULT 'operational' NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`kpi_id`) REFERENCES `kpi_definitions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT `readiness_assessments_percentage` CHECK(`value` between 0 and 100),
	CONSTRAINT `readiness_assessments_date` CHECK(date(`assessed_on`, '+0 days') is `assessed_on`),
	CONSTRAINT `readiness_assessments_source_type` CHECK(`source_type` in ('simulated', 'operational'))
);
--> statement-breakpoint
INSERT INTO `__new_readiness_assessments` (`id`, `kpi_id`, `department_id`, `assessed_on`, `value`, `source_type`)
SELECT `id`, `kpi_id`, `department_id`, `assessed_on`, `value`,
	CASE WHEN `is_simulated` = 1 THEN 'simulated' ELSE 'operational' END
FROM `readiness_assessments`;
--> statement-breakpoint
DROP TABLE `readiness_assessments`;
--> statement-breakpoint
ALTER TABLE `__new_readiness_assessments` RENAME TO `readiness_assessments`;
--> statement-breakpoint
CREATE UNIQUE INDEX `readiness_assessments_org_unique` ON `readiness_assessments` (`assessed_on`,`kpi_id`) WHERE `department_id` is null;
--> statement-breakpoint
CREATE UNIQUE INDEX `readiness_assessments_department_unique` ON `readiness_assessments` (`department_id`,`assessed_on`,`kpi_id`) WHERE `department_id` is not null;
