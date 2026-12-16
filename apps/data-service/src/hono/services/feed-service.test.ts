/**
 * Feed service against the real KV simulation: device/account fixtures land
 * in KV, the Librus readers are injected wholesale. Asserts the multi-account
 * merge and sort, the 30-day news window, per-type caps, ownership narrowing
 * of the `accounts` query and expired-jar isolation.
 */
import { env } from "cloudflare:workers";
import type {
	Attendance,
	AttendanceType,
	Grade,
	HomeWork,
	SchoolNotice,
	Subject,
	Teacher,
} from "@repo/librus-client";
import { CookieJar, LibrusError } from "@repo/librus-client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type AccountRecord, saveAccount, saveDevice } from "@/kv/store";
import { type FeedDeps, type FeedItem, getFeed } from "./feed-service";

const TOKEN = "feed-test-device";
const ALA = "feed-test-ala";
const BOB = "feed-test-bob";
const TODAY = "2026-12-16";

function accountOf(id: string, firstName: string, lastName: string): AccountRecord {
	return {
		id,
		firstName,
		lastName,
		groupId: 8,
		jar: new CookieJar().toDTO(),
		createdAt: "2026-01-01T00:00:00Z",
	};
}

const gradeOf = (id: number, dateAdded: string, subjectName = "Matematyka"): Grade =>
	({
		id,
		grade: "5",
		dateAdded,
		dateOccurred: dateAdded,
		subjectName,
	}) as unknown as Grade;

const entryOf = (id: number, addDate: string): HomeWork =>
	({
		id,
		content: "rozdział 5",
		date: "2026-12-20",
		addDate,
		lessonNo: "3",
		timeFrom: "10:00",
		timeTo: "10:45",
		categoryId: 2,
		categoryName: "Sprawdzian",
		createdById: null,
		createdByName: "Jan Kowalski",
		subjectId: 1,
		subjectName: "Matematyka",
	}) as unknown as HomeWork;

/** Whole deps object replaced; every reader starts as "empty list". */
function depsWith(overrides: Partial<FeedDeps>): FeedDeps {
	return {
		readGrades: vi.fn(async () => [] as Grade[]),
		readSchoolNotices: vi.fn(async () => [] as SchoolNotice[]),
		readNotes: vi.fn(async () => []),
		readHomeWorks: vi.fn(async () => [] as HomeWork[]),
		readHomeWorkAssignments: vi.fn(async () => []),
		readAttendances: vi.fn(async () => [] as Attendance[]),
		readAttendanceTypes: vi.fn(async () => [] as AttendanceType[]),
		readTeachers: vi.fn(async () => [] as Teacher[]),
		readSubjects: vi.fn(async () => [] as Subject[]),
		today: () => TODAY,
		...overrides,
	};
}

beforeEach(async () => {
	await env.KV.delete(`device:${TOKEN}`);
	await env.KV.delete(`account:${ALA}`);
	await env.KV.delete(`account:${BOB}`);
	await saveDevice(env.KV, TOKEN, { accountIds: [ALA, BOB], activeAccountId: ALA });
	await saveAccount(env.KV, accountOf(ALA, "Ala", "Testowa"));
	await saveAccount(env.KV, accountOf(BOB, "Bob", "Testowy"));
});

describe("getFeed", () => {
	it("merges the news of every device account, newest first", async () => {
		const deps = depsWith({
			readGrades: vi.fn(async () => [gradeOf(1, "2026-12-10"), gradeOf(2, "2026-12-15")]),
		});
		const result = await getFeed(env.KV, TOKEN, null, deps);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.items).toHaveLength(4); // 2 grades × 2 accounts
		expect(result.data.items.map((i) => i.date)).toEqual([
			"2026-12-15",
			"2026-12-15",
			"2026-12-10",
			"2026-12-10",
		]);
		expect(result.data.items.every((i) => i.type === "grade")).toBe(true);
		expect(new Set(result.data.items.map((i) => i.accountName))).toEqual(
			new Set(["Ala Testowa", "Bob Testowy"]),
		);
		const ala = result.data.items.find((i) => i.id === `grade:${ALA}:1`);
		expect(ala).toMatchObject({
			accountId: ALA,
			deepLink: "/grades",
			title: "Matematyka: 5",
		});
		expect(result.data.accounts).toEqual([
			{ id: ALA, firstName: "Ala", lastName: "Testowa", groupId: 8, status: "ok" },
			{ id: BOB, firstName: "Bob", lastName: "Testowy", groupId: 8, status: "ok" },
		]);
	});

	it("keeps the 60-day window: items older than two months drop off", async () => {
		const deps = depsWith({
			readGrades: vi.fn(async () => [gradeOf(1, "2026-09-20"), gradeOf(2, "2026-11-20")]),
		});
		const result = await getFeed(env.KV, TOKEN, null, deps);
		if (!result.ok) return expect.unreachable();
		expect(result.data.items.map((i) => i.date)).toEqual(["2026-11-20", "2026-11-20"]);
	});

	it("caps each resource per account", async () => {
		const deps = depsWith({
			readGrades: vi.fn(async () =>
				Array.from({ length: 60 }, (_, i) => gradeOf(i + 1, "2026-12-15")),
			),
		});
		const result = await getFeed(env.KV, TOKEN, null, deps);
		if (!result.ok) return expect.unreachable();
		// 60 grades truncated to the 50 newest — per account, so 2 × 50.
		expect(result.data.items).toHaveLength(100);
		const alaIds = result.data.items.filter((i) => i.accountId === ALA).map((i) => i.id);
		expect(alaIds).toHaveLength(50);
	});

	it("shapes an absence as a Frekwencja item and skips plain presences", async () => {
		const deps = depsWith({
			readAttendances: vi.fn(
				async () =>
					[
						{ id: 1, typeId: 2, date: "2026-12-10", addDate: "2026-12-11" },
						{ id: 2, typeId: 1, date: "2026-12-12", addDate: "2026-12-12" },
					] as unknown as Attendance[],
			),
			readAttendanceTypes: vi.fn(
				async () =>
					[
						{ id: 1, name: "Obecność", isPresenceKind: true },
						{ id: 2, name: "Nieobecność", isPresenceKind: false },
					] as unknown as AttendanceType[],
			),
		});
		const result = await getFeed(env.KV, TOKEN, null, deps);
		if (!result.ok) return expect.unreachable();
		const attendance = result.data.items.filter((i) => i.type === "attendance");
		expect(attendance).toHaveLength(2); // 1 absence × 2 accounts
		expect(attendance[0]).toMatchObject({
			id: `attendance:${ALA}:1`,
			title: "Nieobecność",
			detail: "na 2026-12-10",
			deepLink: "/more/attendance",
			date: "2026-12-11",
		});
	});

	it("narrows to the requested accounts and ignores unknown ids", async () => {
		const deps = depsWith({
			readGrades: vi.fn(async () => [gradeOf(1, "2026-12-15")]),
		});
		const result = await getFeed(env.KV, TOKEN, [ALA, "acc-nope"], deps);
		if (!result.ok) return expect.unreachable();
		expect(result.data.items.map((i) => i.accountId)).toEqual([ALA]);
		expect(result.data.accounts.map((a) => a.id)).toEqual([ALA]);
	});

	it("marks an account expired and returns no items for it", async () => {
		await env.KV.delete(`account:${BOB}`);
		await saveDevice(env.KV, TOKEN, { accountIds: [ALA], activeAccountId: ALA });
		const deps = depsWith({
			readGrades: vi.fn(async () => {
				throw new LibrusError("SESSION_EXPIRED", 401);
			}),
		});
		const result = await getFeed(env.KV, TOKEN, null, deps);
		if (!result.ok) return expect.unreachable();
		expect(result.data.items).toEqual([]);
		expect(result.data.accounts).toEqual([
			{ id: ALA, firstName: "Ala", lastName: "Testowa", groupId: 8, status: "expired" },
		]);
	});

	it("one failing resource skips it without poisoning the rest", async () => {
		const deps = depsWith({
			readGrades: vi.fn(async () => [gradeOf(1, "2026-12-15")]),
			readNotes: vi.fn(async () => {
				throw new Error("boom");
			}),
		});
		const result = await getFeed(env.KV, TOKEN, null, deps);
		if (!result.ok) return expect.unreachable();
		expect(result.data.items.every((i) => i.type !== "note")).toBe(true);
		expect(result.data.items).toHaveLength(2);
		expect(result.data.accounts.every((a) => a.status === "ok")).toBe(true);
	});

	it("shapes a schedule entry as a Terminarz item with the target date", async () => {
		const deps = depsWith({
			readHomeWorks: vi.fn(async () => [entryOf(7, "2026-12-14")]),
		});
		const result = await getFeed(env.KV, TOKEN, null, deps);
		if (!result.ok) return expect.unreachable();
		const item = result.data.items[0] as FeedItem;
		expect(item).toMatchObject({
			id: `homework:${ALA}:7`,
			type: "homework",
			title: "Sprawdzian · Matematyka",
			detail: "rozdział 5 · na 2026-12-20",
			deepLink: "/more/homework",
			date: "2026-12-14",
		});
	});

	it("fills missing grade subject names from the /Subjects dictionary", async () => {
		const deps = depsWith({
			readGrades: vi.fn(async () => [
				{
					id: 1,
					grade: "5",
					dateAdded: "2026-12-15",
					dateOccurred: "2026-12-15",
					subjectId: 12,
					subjectName: null,
				} as unknown as Grade,
			]),
			readSubjects: vi.fn(async () => [{ id: 12, name: "Matematyka" }] as unknown as Subject[]),
		});
		const result = await getFeed(env.KV, TOKEN, null, deps);
		if (!result.ok) return expect.unreachable();
		expect(result.data.items[0]?.title).toBe("Matematyka: 5");
		// The grade links straight to the subject's grades view.
		expect(result.data.items[0]?.deepLink).toBe("/grades/subject/12");
		expect(result.data.items[0]?.subjectId).toBe(12);
	});

	it("rejects an unknown device token", async () => {
		const deps = depsWith({});
		const result = await getFeed(env.KV, "no-such-token", null, deps);
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.error.code).toBe("UNAUTHORIZED");
		expect(result.error.status).toBe(401);
	});
});
