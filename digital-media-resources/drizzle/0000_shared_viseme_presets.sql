CREATE TABLE `viseme_presets` (
	`viseme_id` text PRIMARY KEY NOT NULL,
	`values_json` text NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
