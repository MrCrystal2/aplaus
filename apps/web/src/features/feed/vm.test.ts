/**
 * Feed view-model: day grouping with Polish headers, defensive re-sorting and
 * the localStorage-backed custom account selection.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	type FeedItem,
	feedSections,
	feedTypeLabel,
	loadFeedAccountIds,
	saveFeedAccountIds,
} from "./vm";

/** jsdom's localStorage is shadowed by Node 26's flag-gated copy — stub it. */
const storage = new Map<string, string>();
vi.stubGlobal("localStorage", {
	getItem: (key: string) => storage.get(key) ?? null,
	setItem: (key: string, value: string) => void storage.set(key, value),
	removeItem: (key: string) => void storage.delete(key),
	clear: () => void storage.clear(),
});

const itemOf = (id: string, date: string, type: FeedItem["type"] = "grade"): FeedItem => ({
	id,
	type,
	accountId: "a1",
	accountName: "Ala Testowa",
	date,
	title: `Tytuł ${id}`,
	detail: null,
	subjectId: null,
	gradeId: null,
	deepLink: "/grades",
});

describe("feedTypeLabel", () => {
	it("labels every item type in Polish", () => {
		expect(feedTypeLabel("grade")).toBe("Ocena");
		expect(feedTypeLabel("notice")).toBe("Ogłoszenie");
		expect(feedTypeLabel("note")).toBe("Uwaga");
		expect(feedTypeLabel("homework")).toBe("Terminarz");
		expect(feedTypeLabel("assignment")).toBe("Zadanie");
	});
});

describe("feedSections", () => {
	it("groups items into day sections, newest first", () => {
		const sections = feedSections(
			[itemOf("1", "2026-12-14"), itemOf("2", "2026-12-16"), itemOf("3", "2026-12-16", "notice")],
			"2026-12-16",
		);
		expect(sections.map((s) => s.date)).toEqual(["2026-12-16", "2026-12-14"]);
		expect(sections[0]?.label).toBe("Dziś");
		expect(sections[0]?.items).toHaveLength(2);
		expect(sections[1]?.label).toBe("14.12");
	});

	it("labels yesterday in Polish regardless of month boundaries", () => {
		const sections = feedSections([itemOf("1", "2026-12-01")], "2026-12-02");
		expect(sections[0]?.label).toBe("Wczoraj");
	});

	it("re-sorts unsorted input instead of trusting the server", () => {
		const sections = feedSections(
			[itemOf("1", "2026-12-10"), itemOf("2", "2026-12-16"), itemOf("3", "2026-12-12")],
			"2026-12-16",
		);
		expect(sections.map((s) => s.date)).toEqual(["2026-12-16", "2026-12-12", "2026-12-10"]);
	});

	it("returns no sections for an empty feed", () => {
		expect(feedSections([], "2026-12-16")).toEqual([]);
	});
});

describe("custom account selection persistence", () => {
	beforeEach(() => {
		storage.clear();
	});

	it("starts in all-accounts mode when nothing is stored", () => {
		expect(loadFeedAccountIds()).toBeNull();
	});

	it("round-trips the custom selection", () => {
		saveFeedAccountIds(["a1", "a2"]);
		expect(loadFeedAccountIds()).toEqual(["a1", "a2"]);
	});

	it("clears the selection back to all-accounts mode", () => {
		saveFeedAccountIds(["a1"]);
		saveFeedAccountIds(null);
		expect(loadFeedAccountIds()).toBeNull();
	});

	it("survives corrupt storage", () => {
		localStorage.setItem("aplaus.feedAccounts", "{not json");
		expect(loadFeedAccountIds()).toBeNull();
	});

	it("drops non-string entries", () => {
		localStorage.setItem("aplaus.feedAccounts", JSON.stringify(["a1", 42, null]));
		expect(loadFeedAccountIds()).toEqual(["a1"]);
	});
});
