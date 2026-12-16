/**
 * Feed: chronological news across the device's accounts. For every account
 * (all of them, or the subset the client requested) it reads the news-shaped
 * resources off the stored cookie jar — the same per-account pattern the push
 * poller uses, without touching the active-account context — and reduces each
 * resource to typed feed items. One failing resource skips that resource; an
 * expired jar suspends just that account's items and the account surfaces
 * with status "expired".
 */
import {
	type Attendance,
	type AttendanceType,
	CookieJar,
	isLibrusError,
	type Note,
	readAttendances,
	readAttendanceTypes,
	readGrades,
	readHomeWorkAssignments,
	readHomeWorks,
	readNotes,
	readSchoolNotices,
	readSubjects,
	readTeachers,
	type SchoolNotice,
	type Subject,
	type Teacher,
} from "@repo/librus-client";
import { type AccountRecord, loadAccount, loadDevice } from "@/kv/store";
import type { Result } from "../types/result";

type FeedItemType = "grade" | "attendance" | "notice" | "note" | "homework" | "assignment";

export interface FeedItem {
	/** Stable id: `${type}:${accountId}:${sourceId}`. */
	id: string;
	type: FeedItemType;
	accountId: string;
	/** "Imię Nazwisko" — the multi-account feed labels every row. */
	accountName: string;
	/** YYYY-MM-DD the item happened — the chronological sort key. */
	date: string;
	title: string;
	detail: string | null;
	/** The subject's id when the item belongs to one (grades) — null otherwise. */
	subjectId: number | null;
	/** The grade's id when the item is a grade — the grades view opens its sheet. */
	gradeId: number | null;
	/** In-app route the row opens — as exact as the app's routes allow. */
	deepLink: string;
}

interface FeedAccountStatus {
	id: string;
	firstName: string;
	lastName: string;
	groupId: number;
	/** "expired" = the Librus jar died; login/refresh restores the account. */
	status: "ok" | "expired";
}

export interface FeedView {
	items: FeedItem[];
	accounts: FeedAccountStatus[];
}

/** Injectable boundary: the Librus readers plus the clock. Tests replace wholesale. */
export interface FeedDeps {
	readGrades: typeof readGrades;
	readSchoolNotices: typeof readSchoolNotices;
	readNotes: typeof readNotes;
	readHomeWorks: typeof readHomeWorks;
	readHomeWorkAssignments: typeof readHomeWorkAssignments;
	readAttendances: typeof readAttendances;
	readAttendanceTypes: typeof readAttendanceTypes;
	readTeachers: typeof readTeachers;
	readSubjects: typeof readSubjects;
	/** Today, YYYY-MM-DD — the news-window anchor. */
	today: () => string;
}

const defaultFeedDeps: FeedDeps = {
	readGrades,
	readSchoolNotices,
	readNotes,
	readHomeWorks,
	readHomeWorkAssignments,
	readAttendances,
	readAttendanceTypes,
	readTeachers,
	readSubjects,
	today: () => new Date().toISOString().slice(0, 10),
};

/** Items older than this many days drop off the feed. */
const FEED_WINDOW_DAYS = 60;
/** Cap per resource per account, so one chatty subject cannot flood the feed. */
const PER_TYPE_CAP = 50;

/**
 * Reads the feed for the device's accounts. `requestedAccountIds` (from the
 * query string) narrows the set; unknown ids are ignored — an account not on
 * the device is never feedable.
 */
export async function getFeed(
	kv: KVNamespace,
	deviceToken: string,
	requestedAccountIds: string[] | null,
	deps: FeedDeps = defaultFeedDeps,
): Promise<Result<FeedView>> {
	const device = await loadDevice(kv, deviceToken);
	if (!device) {
		return {
			ok: false,
			error: { code: "UNAUTHORIZED", message: "Wymagane zalogowanie.", status: 401 },
		};
	}
	const requested = new Set(requestedAccountIds ?? []);
	const accountIds = device.accountIds.filter((id) => requested.size === 0 || requested.has(id));
	if (accountIds.length === 0) return { ok: true, data: { items: [], accounts: [] } };

	const records = await Promise.all(accountIds.map((id) => loadAccount(kv, id)));
	const settled = await Promise.all(
		records.map(async (record) => {
			if (!record) return { items: [] as FeedItem[], account: null };
			const result = await readAccountFeed(record, deps);
			const account: FeedAccountStatus = {
				id: record.id,
				firstName: record.firstName,
				lastName: record.lastName,
				groupId: record.groupId,
				status: result.expired ? "expired" : "ok",
			};
			return { items: result.items, account };
		}),
	);

	const items = settled
		.flatMap((s) => s.items)
		.sort(
			(a, b) =>
				b.date.localeCompare(a.date) || a.type.localeCompare(b.type) || a.id.localeCompare(b.id),
		);
	return {
		ok: true,
		data: { items, accounts: settled.flatMap((s) => (s.account ? [s.account] : [])) },
	};
}

interface AccountFeed {
	items: FeedItem[];
	expired: boolean;
}

/** One reader call: null on any failure; an expired jar flags the account. */
async function tryRead<T>(read: () => Promise<T>, state: { expired: boolean }): Promise<T | null> {
	try {
		return await read();
	} catch (error) {
		if (isLibrusError(error) && error.code === "SESSION_EXPIRED") state.expired = true;
		return null;
	}
}

async function readAccountFeed(account: AccountRecord, deps: FeedDeps): Promise<AccountFeed> {
	const jar = CookieJar.fromDTO(account.jar);
	const accountName = `${account.firstName} ${account.lastName}`.trim();
	const state = { expired: false };

	const [
		grades,
		notices,
		notes,
		homeWorks,
		assignments,
		attendances,
		attendanceTypes,
		teachers,
		subjects,
	] = await Promise.all([
		tryRead(() => deps.readGrades(jar), state),
		tryRead(() => deps.readSchoolNotices(jar), state),
		tryRead(() => deps.readNotes(jar), state),
		tryRead(() => deps.readHomeWorks(jar), state),
		tryRead(() => deps.readHomeWorkAssignments(jar), state),
		tryRead(() => deps.readAttendances(jar), state),
		tryRead(() => deps.readAttendanceTypes(jar), state),
		// Name dictionaries: the envelopes leave subject/teacher names
		// unresolved on real accounts — without the fill every grade row
		// reads "Przedmiot: 6" and the accounts' feeds look identical.
		tryRead(() => deps.readTeachers(jar), state),
		tryRead(() => deps.readSubjects(jar), state),
	]);
	if (state.expired) return { items: [], expired: true };

	const teacherById = new Map(
		(teachers ?? []).map((t: Teacher) => [t.id, `${t.firstName} ${t.lastName}`.trim()]),
	);
	const subjectById = new Map((subjects ?? []).map((s: Subject) => [s.id, s.name]));
	const teacherName = (id: number | null, inline: string | null): string | null =>
		inline ?? (id !== null ? (teacherById.get(id) ?? null) : null);
	const subjectName = (id: number | null, inline: string | null): string | null =>
		inline ?? (id !== null ? (subjectById.get(id) ?? null) : null);

	const items = recentCapped(
		[
			...(grades ?? []).map((g) => ({
				id: `grade:${account.id}:${g.id}`,
				type: "grade" as const,
				accountId: account.id,
				accountName,
				date: g.dateAdded.slice(0, 10),
				title: `${subjectName(g.subjectId, g.subjectName) ?? "Przedmiot"}: ${g.grade}`,
				detail: teacherName(g.addedById, g.addedByName),
				subjectId: g.subjectId ?? null,
				gradeId: g.id,
				// Exact target: the subject's grades view, not the whole list.
				deepLink:
					g.subjectId !== null && g.subjectId !== undefined
						? `/grades/subject/${g.subjectId}`
						: "/grades",
			})),
			...attendanceItems(attendances ?? [], attendanceTypes ?? [], account.id, accountName),
			...noticeItems(notices ?? [], account.id, accountName),
			...noteItems(notes ?? [], account.id, accountName),
			...(homeWorks ?? []).map((h) => ({
				id: `homework:${account.id}:${h.id}`,
				type: "homework" as const,
				accountId: account.id,
				accountName,
				date: h.addDate.slice(0, 10),
				subjectId: null,
				gradeId: null,
				// The add date is the news moment; the target date rides in the detail.
				title: [h.categoryName ?? "Wpis", subjectName(h.subjectId, h.subjectName)]
					.filter(Boolean)
					.join(" · "),
				detail:
					[h.content, h.date === "" ? null : `na ${h.date.slice(0, 10)}`]
						.filter(Boolean)
						.join(" · ") || null,
				deepLink: "/more/homework",
			})),
			...(assignments ?? []).map((a) => ({
				id: `assignment:${account.id}:${a.id}`,
				type: "assignment" as const,
				accountId: account.id,
				accountName,
				date: a.date.slice(0, 10) || a.dueDate.slice(0, 10),
				subjectId: null,
				gradeId: null,
				title: a.topic === "" ? "Zadanie domowe" : a.topic,
				detail: a.dueDate === "" ? null : `na ${a.dueDate.slice(0, 10)}`,
				deepLink: "/more/homework",
			})),
		],
		shiftDays(deps.today(), -FEED_WINDOW_DAYS),
		PER_TYPE_CAP,
	);
	return { items, expired: false };
}

function attendanceItems(
	attendances: Attendance[],
	types: AttendanceType[],
	accountId: string,
	accountName: string,
): FeedItem[] {
	// The type dictionary names the record; plain presences are not news.
	const typeById = new Map(types.map((t) => [t.id, t]));
	const items: FeedItem[] = [];
	for (const record of attendances) {
		const type = record.typeId !== null ? typeById.get(record.typeId) : undefined;
		if (type?.isPresenceKind) continue;
		items.push({
			id: `attendance:${accountId}:${record.id}`,
			type: "attendance",
			accountId,
			accountName,
			// The add date is the news moment; the lesson date rides in the title.
			date: record.addDate.slice(0, 10) || record.date.slice(0, 10),
			title: type?.name ?? "Frekwencja",
			detail: record.date.slice(0, 10) === "" ? null : `na ${record.date.slice(0, 10)}`,
			subjectId: null,
			gradeId: null,
			deepLink: "/more/attendance",
		});
	}
	return items;
}

function noticeItems(notices: SchoolNotice[], accountId: string, accountName: string): FeedItem[] {
	return notices.map((n) => ({
		id: `notice:${accountId}:${n.id}`,
		type: "notice",
		accountId,
		accountName,
		date: n.creationDate.slice(0, 10) || n.startDate.slice(0, 10),
		title: n.subject,
		detail: n.content === "" ? null : n.content,
		subjectId: null,
		gradeId: null,
		// Exact target: the notice's own detail view.
		deepLink: `/more/notices/notice/${n.id}`,
	}));
}

function noteItems(notes: Note[], accountId: string, accountName: string): FeedItem[] {
	return notes.map((n) => ({
		id: `note:${accountId}:${n.id}`,
		type: "note",
		accountId,
		accountName,
		date: (n.addedDate ?? "").slice(0, 10),
		title: "Uwaga",
		detail:
			[n.content, n.addedByName].filter((part) => part !== null && part !== "").join(" · ") || null,
		subjectId: null,
		gradeId: null,
		deepLink: "/more/notes",
	}));
}

/**
 * Keeps the newest `cap` items per type inside the news window. Undated items
 * (a note without a date) cannot sit on a chronological feed — they drop.
 */
function recentCapped(items: FeedItem[], windowStart: string, cap: number): FeedItem[] {
	const byType = new Map<FeedItemType, FeedItem[]>();
	for (const item of items) {
		if (item.date === "" || item.date < windowStart) continue;
		const list = byType.get(item.type) ?? [];
		list.push(item);
		byType.set(item.type, list);
	}
	const kept: FeedItem[] = [];
	for (const list of byType.values()) {
		list.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
		kept.push(...list.slice(0, cap));
	}
	return kept;
}

/** Date shifted by whole days (negative goes back), YYYY-MM-DD → YYYY-MM-DD. */
function shiftDays(dateISO: string, days: number): string {
	const date = new Date(`${dateISO}T00:00:00Z`);
	if (Number.isNaN(date.getTime())) return dateISO;
	date.setUTCDate(date.getUTCDate() + days);
	return date.toISOString().slice(0, 10);
}
