CREATE TABLE `__new_dashboard_observations` (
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
	CONSTRAINT "dashboard_observations_metric" CHECK("__new_dashboard_observations"."metric" in ('usage', 'software-share', 'investment-share', 'hours-share', 'software-item-share', 'investment-item-share', 'tool-usage', 'engagement-rate', 'forecast-accuracy', 'operating-target-rate', 'employees', 'skill-count', 'active-users', 'rating-count', 'tool-users', 'license-seats', 'purchase-quantity', 'units-produced', 'faulty-units', 'ai-operations', 'ai-errors', 'deliveries', 'on-time-deliveries', 'inventory-actual', 'inventory-absolute-error', 'satisfaction', 'software-cost', 'investment-cost', 'hours-saved', 'cycle-before', 'cycle-with', 'savings-total', 'savings-monthly', 'savings-yearly', 'sales-revenue', 'lead-response-time', 'campaign-revenue', 'purchase-price-with', 'purchase-price-without', 'screening-time', 'posting-time', 'hourly-labor-cost', 'license-price', 'software-amount', 'investment-amount', 'purchase-unit-with', 'purchase-unit-without', 'process-before-hours', 'process-with-hours', 'process-before-days', 'process-with-days', 'unit-defect-cost', 'order-processing-hours', 'transport-miles', 'transport-mile-price', 'transport-amount', 'transport-mile-target', 'unoptimized-miles', 'linehaul-emission-factor')),
	CONSTRAINT "dashboard_observations_value" CHECK(typeof("__new_dashboard_observations"."value") in ('integer', 'real')),
	CONSTRAINT "dashboard_observations_percentage" CHECK("__new_dashboard_observations"."metric" not in ('usage', 'software-share', 'investment-share', 'hours-share', 'software-item-share', 'investment-item-share', 'tool-usage', 'engagement-rate', 'forecast-accuracy', 'operating-target-rate') or "__new_dashboard_observations"."value" between 0 and 100),
	CONSTRAINT "dashboard_observations_count" CHECK("__new_dashboard_observations"."metric" not in ('employees', 'skill-count', 'active-users', 'rating-count', 'tool-users', 'license-seats', 'purchase-quantity', 'units-produced', 'faulty-units', 'ai-operations', 'ai-errors', 'deliveries', 'on-time-deliveries', 'inventory-actual', 'inventory-absolute-error') or ("__new_dashboard_observations"."value" >= 0 and "__new_dashboard_observations"."value" = cast("__new_dashboard_observations"."value" as integer))),
	CONSTRAINT "dashboard_observations_satisfaction" CHECK("__new_dashboard_observations"."metric" <> 'satisfaction' or "__new_dashboard_observations"."value" between 0 and 5),
	CONSTRAINT "dashboard_observations_period" CHECK("__new_dashboard_observations"."period" = '' or strftime('%Y-%m', "__new_dashboard_observations"."period" || '-01') is "__new_dashboard_observations"."period"),
	CONSTRAINT "dashboard_observations_precision" CHECK("__new_dashboard_observations"."precision" in ('reported', 'chart_estimate', 'modeled')),
	CONSTRAINT "dashboard_observations_tone" CHECK("__new_dashboard_observations"."tone" in ('good', 'medium', 'attention'))
);
--> statement-breakpoint
INSERT INTO `__new_dashboard_observations`("report_id", "metric", "category", "period", "sort_order", "value", "precision", "tone") SELECT "report_id", "metric", "category", "period", "sort_order", "value", "precision", "tone" FROM `dashboard_observations`;--> statement-breakpoint
DROP TABLE `dashboard_observations`;--> statement-breakpoint
ALTER TABLE `__new_dashboard_observations` RENAME TO `dashboard_observations`;--> statement-breakpoint
ALTER TABLE `dashboard_reports` ADD `source_type` text DEFAULT 'reference' NOT NULL;--> statement-breakpoint
ALTER TABLE `dashboard_reports` ADD `as_of` text;--> statement-breakpoint
ALTER TABLE `dashboard_reports` ADD `description_de` text;
