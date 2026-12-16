/**
 * Feed view-model: pure sorting/grouping/labeling helpers plus the custom
 * account-selection persistence (a per-device convenience in localStorage).
 * Dates stay YYYY-MM-DD strings — day math lives in lib/date.
 */

/** The scope argument of useFeed: everything, or an explicit account list. */
export type FeedScope = { kind: "all" } | { kind: "custom"; ids: string[] };

export type FeedItemType = "grade" | "attendance" | "notice" | "note" | "homework" | "assignment";

export interface FeedItem {
	id: string;
	type: FeedItemType;
	accountId: string;
	accountName: string;
	date: string;
	title: string;
	detail: string | null;
	/** The subject's id when the item belongs to one (grades) — null otherwise. */
	subjectId: number | null;
	/** The grade's id when the item is a grade — its sheet opens on arrival. */
	gradeId: number | null;
	deepLink: string;
}

interface FeedAccountStatus {
	id: string;
	firstName: string;
	lastName: string;
	groupId: number;
	status: "ok" | "expired";
}

export interface FeedView {
	items: FeedItem[];
	accounts: FeedAccountStatus[];
}

/** Chip label of an item type (the row title carries the specifics). */
export function feedTypeLabel(type: FeedItemType): string {
	switch (type) {
		case "grade":
			return "Ocena";
		case "attendance":
			return "Frekwencja";
		case "notice":
			return "Ogłoszenie";
		case "note":
			return "Uwaga";
		case "homework":
			return "Terminarz";
		case "assignment":
			return "Zadanie";
	}
}

/** One day block of the feed: header label + its items. */
export interface FeedSection {
	date: string;
	label: string;
	items: FeedItem[];
}

/** "Dziś"/"Wczoraj"/"DD.MM" header of a day section. */
function dayLabelOf(date: string, today: string): string {
	if (date === today) return "Dziś";
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(today);
	if (match) {
		const yesterday = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
		yesterday.setUTCDate(yesterday.getUTCDate() - 1);
		const pad = (v: number) => String(v).padStart(2, "0");
		if (
			date ===
			`${yesterday.getUTCFullYear()}-${pad(yesterday.getUTCMonth() + 1)}-${pad(yesterday.getUTCDate())}`
		) {
			return "Wczoraj";
		}
	}
	return `${date.slice(8, 10)}.${date.slice(5, 7)}`;
}

/**
 * Groups items into day sections, newest first. The input is re-sorted
 * defensively (the server sorts too, but the view must not depend on it).
 */
export function feedSections(items: FeedItem[], today: string): FeedSection[] {
	const sections: FeedSection[] = [];
	let current: FeedSection | null = null;
	for (const item of [...items].sort((a, b) => b.date.localeCompare(a.date))) {
		const date = item.date.slice(0, 10);
		if (!current || current.date !== date) {
			current = { date, label: dayLabelOf(date, today), items: [] };
			sections.push(current);
		}
		current.items.push(item);
	}
	return sections;
}

const FEED_ACCOUNTS_KEY = "aplaus.feedAccounts";

/**
 * The persisted custom account selection: null = "all accounts" mode.
 * Corrupt or missing storage falls back to null — never a crash.
 */
export function loadFeedAccountIds(): string[] | null {
	try {
		const raw = localStorage.getItem(FEED_ACCOUNTS_KEY);
		if (raw === null) return null;
		const parsed: unknown = JSON.parse(raw);
		return Array.isArray(parsed)
			? parsed.filter((id): id is string => typeof id === "string")
			: null;
	} catch {
		return null;
	}
}

/** Persists the custom selection; null clears it (back to "all"). */
export function saveFeedAccountIds(ids: string[] | null): void {
	try {
		if (ids === null) localStorage.removeItem(FEED_ACCOUNTS_KEY);
		else localStorage.setItem(FEED_ACCOUNTS_KEY, JSON.stringify(ids));
	} catch {
		/* private mode: selection lives for the session only */
	}
}
