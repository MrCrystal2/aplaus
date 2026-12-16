/**
 * Feed proxy route, authorized by the device token.
 */
import { zValidator } from "@hono/zod-validator";
import type { Context } from "hono";
import { Hono } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { requireDevice } from "../middleware/device-auth";
import { FeedQuerySchema } from "../schemas/feed";
import * as feedService from "../services/feed-service";
import type { Result } from "../types/result";

const feed = new Hono<{ Bindings: Env }>();

feed.get("/", requireDevice, zValidator("query", FeedQuerySchema), async (c) => {
	const query = c.req.valid("query");
	return resultToResponse(
		c,
		await feedService.getFeed(c.env.KV, c.get("deviceToken"), query.accounts),
	);
});

function resultToResponse<T>(c: Context, result: Result<T>) {
	if (!result.ok) {
		const status = result.error.status;
		const httpStatus = (status >= 400 && status <= 599 ? status : 500) as ContentfulStatusCode;
		return c.json({ error: result.error.message, code: result.error.code }, httpStatus);
	}
	return c.json(result.data);
}

export { feed };
