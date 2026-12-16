/** Request schemas for the feed endpoint. */
import { z } from "zod";

/**
 * GET /api/feed query: optional comma-separated account ids — a subset of the
 * device's accounts. Absent or empty means all of them.
 */
export const FeedQuerySchema = z.object({
	accounts: z
		.string()
		.optional()
		.transform((value) =>
			value
				? value
						.split(",")
						.map((id) => id.trim())
						.filter((id) => id.length > 0)
				: null,
		),
});
