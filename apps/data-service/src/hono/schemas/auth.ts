import { z } from "zod";

export const LoginRequestSchema = z.object({
	login: z.string().min(1),
	password: z.string().min(1),
});

export type LoginRequest = z.infer<typeof LoginRequestSchema>;

/**
 * POST /api/accounts/refresh body: the credentials plus whether to move the
 * device's active-account pointer (default true — the auto-renewal renews
 * the already-active account, so the switch is a no-op there; the feed's
 * force-refresh passes false to leave the active account alone).
 */
export const RefreshAccountSchema = LoginRequestSchema.extend({
	switchActive: z.boolean().optional(),
});

export const SwitchAccountRequestSchema = z.object({
	accountId: z.string().min(1),
});
