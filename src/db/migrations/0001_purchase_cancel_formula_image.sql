ALTER TABLE `formulas` ADD `image_uri` text;--> statement-breakpoint
ALTER TABLE `stock_movements` ADD `reverses_movement_id` text REFERENCES stock_movements(id);--> statement-breakpoint
CREATE UNIQUE INDEX `stock_movements_reverses_unique` ON `stock_movements` (`reverses_movement_id`);