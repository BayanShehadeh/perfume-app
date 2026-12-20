CREATE TABLE `bottle_sizes` (
	`id` text PRIMARY KEY NOT NULL,
	`shop_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`volume_ml_milli` integer NOT NULL,
	`packaging_material_id` text,
	`sort_order` integer NOT NULL,
	`archived_at` integer,
	FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`packaging_material_id`) REFERENCES `materials`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `bottle_sizes_shop_idx` ON `bottle_sizes` (`shop_id`);--> statement-breakpoint
CREATE TABLE `customers` (
	`id` text PRIMARY KEY NOT NULL,
	`shop_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`name` text NOT NULL,
	`phone_e164` text,
	`notes` text,
	`archived_at` integer,
	FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `customers_shop_idx` ON `customers` (`shop_id`);--> statement-breakpoint
CREATE TABLE `formula_lines` (
	`id` text PRIMARY KEY NOT NULL,
	`shop_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`formula_id` text NOT NULL,
	`material_id` text NOT NULL,
	`mode` text NOT NULL,
	`value` integer NOT NULL,
	`sort_order` integer NOT NULL,
	FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`formula_id`) REFERENCES `formulas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`material_id`) REFERENCES `materials`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `formula_lines_formula_material_unique` ON `formula_lines` (`formula_id`,`material_id`);--> statement-breakpoint
CREATE INDEX `formula_lines_material_idx` ON `formula_lines` (`material_id`);--> statement-breakpoint
CREATE TABLE `formulas` (
	`id` text PRIMARY KEY NOT NULL,
	`shop_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`customer_id` text,
	`parent_formula_id` text,
	`reference_volume_ml_milli` integer NOT NULL,
	`margin_bp_override` integer,
	`notes` text,
	`archived_at` integer,
	FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`parent_formula_id`) REFERENCES `formulas`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `formulas_shop_idx` ON `formulas` (`shop_id`);--> statement-breakpoint
CREATE INDEX `formulas_customer_idx` ON `formulas` (`customer_id`);--> statement-breakpoint
CREATE INDEX `formulas_parent_idx` ON `formulas` (`parent_formula_id`);--> statement-breakpoint
CREATE TABLE `materials` (
	`id` text PRIMARY KEY NOT NULL,
	`shop_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`unit` text NOT NULL,
	`drops_per_ml` integer DEFAULT 20 NOT NULL,
	`density_g_per_ml_milli` integer DEFAULT 1000 NOT NULL,
	`low_stock_threshold_milli` integer DEFAULT 0 NOT NULL,
	`default_unit_cost_micros` integer,
	`archived_at` integer,
	FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `materials_shop_idx` ON `materials` (`shop_id`);--> statement-breakpoint
CREATE TABLE `sale_lines` (
	`id` text PRIMARY KEY NOT NULL,
	`shop_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`sale_id` text NOT NULL,
	`material_id` text NOT NULL,
	`material_name_snapshot` text NOT NULL,
	`unit` text NOT NULL,
	`quantity_milli` integer NOT NULL,
	`unit_cost_micros` integer,
	`cost_micros` integer,
	FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`sale_id`) REFERENCES `sales`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`material_id`) REFERENCES `materials`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `sale_lines_sale_idx` ON `sale_lines` (`sale_id`);--> statement-breakpoint
CREATE INDEX `sale_lines_material_idx` ON `sale_lines` (`material_id`);--> statement-breakpoint
CREATE TABLE `sales` (
	`id` text PRIMARY KEY NOT NULL,
	`shop_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`code` text NOT NULL,
	`customer_id` text,
	`formula_id` text NOT NULL,
	`formula_name_snapshot` text NOT NULL,
	`volume_ml_milli` integer NOT NULL,
	`materials_cost_micros` integer,
	`packaging_cost_micros` integer,
	`margin_bp` integer NOT NULL,
	`computed_price_cents` integer,
	`final_price_cents` integer NOT NULL,
	`occurred_at` integer NOT NULL,
	`voided_at` integer,
	`note` text,
	FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`formula_id`) REFERENCES `formulas`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `sales_shop_occurred_idx` ON `sales` (`shop_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `sales_customer_idx` ON `sales` (`customer_id`);--> statement-breakpoint
CREATE INDEX `sales_formula_idx` ON `sales` (`formula_id`);--> statement-breakpoint
CREATE TABLE `shops` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`logo_uri` text,
	`currency` text DEFAULT 'USD' NOT NULL,
	`default_margin_bp` integer NOT NULL,
	`rounding_step_cents` integer NOT NULL,
	`rounding_mode` text NOT NULL,
	`is_demo` integer DEFAULT false NOT NULL,
	`last_backup_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `stock_movements` (
	`id` text PRIMARY KEY NOT NULL,
	`shop_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`material_id` text NOT NULL,
	`type` text NOT NULL,
	`quantity_milli` integer NOT NULL,
	`total_cost_micros` integer,
	`supplier` text,
	`sale_id` text,
	`note` text,
	`occurred_at` integer NOT NULL,
	FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`material_id`) REFERENCES `materials`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`sale_id`) REFERENCES `sales`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `stock_movements_material_idx` ON `stock_movements` (`material_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `stock_movements_sale_idx` ON `stock_movements` (`sale_id`);