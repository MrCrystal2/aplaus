/**
 * Date helpers shared across features: local-date strings that never drift
 * with a timezone offset. Dates stay YYYY-MM-DD strings everywhere.
 */

const pad2 = (value: number): string => String(value).padStart(2, "0");

/** Local date as YYYY-MM-DD, built from new Date() components (never toISOString). */
export function todayISO(): string {
	const now = new Date();
	return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}
