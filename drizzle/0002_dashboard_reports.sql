CREATE TABLE `dashboard_observations` (
	`report_id` text NOT NULL,
	`metric` text NOT NULL,
	`category` text DEFAULT '' NOT NULL,
	`period` text DEFAULT '' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`value` real NOT NULL,
	`precision` text DEFAULT 'reported' NOT NULL,
	`tone` text,
	PRIMARY KEY(`report_id`, `metric`, `category`, `period`),
	FOREIGN KEY (`report_id`) REFERENCES `dashboard_reports`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "dashboard_observations_metric" CHECK("dashboard_observations"."metric" in ('usage', 'software-share', 'investment-share', 'hours-share', 'software-item-share', 'investment-item-share', 'tool-usage', 'engagement-rate', 'forecast-accuracy', 'employees', 'skill-count', 'satisfaction', 'software-cost', 'investment-cost', 'hours-saved', 'cycle-before', 'cycle-with', 'savings-total', 'savings-monthly', 'savings-yearly', 'sales-revenue', 'lead-response-time', 'campaign-revenue', 'purchase-price-with', 'purchase-price-without', 'screening-time', 'posting-time')),
	CONSTRAINT "dashboard_observations_value" CHECK(typeof("dashboard_observations"."value") in ('integer', 'real')),
	CONSTRAINT "dashboard_observations_percentage" CHECK("dashboard_observations"."metric" not in ('usage', 'software-share', 'investment-share', 'hours-share', 'software-item-share', 'investment-item-share', 'tool-usage', 'engagement-rate', 'forecast-accuracy') or "dashboard_observations"."value" between 0 and 100),
	CONSTRAINT "dashboard_observations_count" CHECK("dashboard_observations"."metric" not in ('employees', 'skill-count') or ("dashboard_observations"."value" >= 0 and "dashboard_observations"."value" = cast("dashboard_observations"."value" as integer))),
	CONSTRAINT "dashboard_observations_satisfaction" CHECK("dashboard_observations"."metric" <> 'satisfaction' or "dashboard_observations"."value" between 0 and 5),
	CONSTRAINT "dashboard_observations_period" CHECK("dashboard_observations"."period" = '' or strftime('%Y-%m', "dashboard_observations"."period" || '-01') is "dashboard_observations"."period"),
	CONSTRAINT "dashboard_observations_precision" CHECK("dashboard_observations"."precision" in ('reported', 'chart_estimate')),
	CONSTRAINT "dashboard_observations_tone" CHECK("dashboard_observations"."tone" in ('good', 'medium', 'attention'))
);
--> statement-breakpoint
CREATE TABLE `dashboard_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`department_id` text,
	`source_label` text NOT NULL,
	`department_head` text,
	`description` text,
	`impact_note` text,
	FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON UPDATE no action ON DELETE no action
);
