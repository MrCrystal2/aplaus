/**
 * Timetable view-model: week navigation helpers (client-side weekStart
 * arithmetic; the server's Pages.Next/Prev map to the same dates).
 */
import type { HomeWork, TimetableLesson } from "@repo/librus-client";
import type { GradesView } from "@/features/grades/queries";

/** Monday of the current week (UTC arithmetic on YYYY-MM-DD strings). */
export function currentWeekStart(): string {
	const now = new Date();
	const day = now.getUTCDay();
	// getUTCDay: 0 = Sunday … 6 = Saturday; Monday-offset = (day + 6) % 7
	const offset = (day + 6) % 7;
	now.setUTCDate(now.getUTCDate() - offset);
	return now.toISOString().slice(0, 10);
}

/** PL day names indexed by Date.getUTCDay(). */
const DAY_LABELS: Record<number, string> = {
	1: "Poniedziałek",
	2: "Wtorek",
	3: "Środa",
	4: "Czwartek",
	5: "Piątek",
	6: "Sobota",
	0: "Niedziela",
};

/** The week's seven dates, Monday first, with PL weekday labels. */
export function weekDays(weekStart: string): { date: string; label: string }[] {
	const d = new Date(`${weekStart}T00:00:00Z`);
	if (Number.isNaN(d.getTime())) return [];
	const days: { date: string; label: string }[] = [];
	for (let i = 0; i < 7; i++) {
		const day = new Date(d);
		day.setUTCDate(day.getUTCDate() + i);
		days.push({
			date: day.toISOString().slice(0, 10),
			label: DAY_LABELS[day.getUTCDay()] ?? "",
		});
	}
	return days;
}

/** "12.10 – 18.10" style range label for the week header. */
export function weekRangeLabel(weekStart: string): string {
	const d = new Date(`${weekStart}T00:00:00Z`);
	if (Number.isNaN(d.getTime())) return "";
	const end = new Date(d);
	end.setUTCDate(end.getUTCDate() + 6);
	const fmt = (x: Date) =>
		`${String(x.getUTCDate()).padStart(2, "0")}.${String(x.getUTCMonth() + 1).padStart(2, "0")}`;
	return `${fmt(d)} – ${fmt(end)}`;
}

/** Short PL weekday labels, Monday first — day tabs and the month grid header. */
export const WEEKDAYS_SHORT = ["Pon", "Wt", "Śr", "Czw", "Pt", "Sob", "Nd"] as const;

/** Full month names, indexed 0-11 (getUTCMonth()). */
const MONTH_LABELS = [
	"Styczeń",
	"Luty",
	"Marzec",
	"Kwiecień",
	"Maj",
	"Czerwiec",
	"Lipiec",
	"Sierpień",
	"Wrzesień",
	"Październik",
	"Listopad",
	"Grudzień",
];

/** "2026-10" month key of a YYYY-MM-DD date. */
export function monthOf(date: string): string {
	return date.slice(0, 7);
}

/** Month key shifted by delta months ("2026-10" - 1 → "2026-09"). */
export function shiftMonth(month: string, delta: number): string {
	const [y, m] = month.split("-").map(Number);
	if (y === undefined || m === undefined || Number.isNaN(y) || Number.isNaN(m)) return month;
	const d = new Date(Date.UTC(y, m - 1 + delta, 1));
	return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** "Październik 2026" label of a month key. */
export function monthLabel(month: string): string {
	const [y, m] = month.split("-").map(Number);
	if (y === undefined || m === undefined || Number.isNaN(y) || m < 1 || m > 12) return "";
	return `${MONTH_LABELS[m - 1]} ${y}`;
}

/** Monday on-or-before a date (YYYY-MM-DD → YYYY-MM-DD). */
function mondayOnOrBefore(date: string): string {
	const d = new Date(`${date}T00:00:00Z`);
	if (Number.isNaN(d.getTime())) return date;
	const offset = (d.getUTCDay() + 6) % 7;
	d.setUTCDate(d.getUTCDate() - offset);
	return d.toISOString().slice(0, 10);
}

/** Week starts (weekStart keys) covering the whole month: from the Monday
 * on-or-before the 1st through the week containing the month's last day. */
export function weeksOfMonth(month: string): string[] {
	const [y, m] = month.split("-").map(Number);
	if (y === undefined || m === undefined || Number.isNaN(y) || m < 1 || m > 12) return [];
	const first = `${month}-01`;
	const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
	const last = `${month}-${String(lastDay).padStart(2, "0")}`;
	const weeks: string[] = [];
	let cursor = mondayOnOrBefore(first);
	while (cursor <= last) {
		weeks.push(cursor);
		const d = new Date(`${cursor}T00:00:00Z`);
		d.setUTCDate(d.getUTCDate() + 7);
		cursor = d.toISOString().slice(0, 10);
	}
	return weeks;
}

/** Grid of days for the month view: Monday–Friday rectangles only (schools
 * have no weekend lessons), including leading/trailing days of the
 * neighbouring months. */
export function monthGrid(month: string): { date: string; inMonth: boolean }[] {
	const grid: { date: string; inMonth: boolean }[] = [];
	for (const weekStart of weeksOfMonth(month)) {
		for (const day of weekDays(weekStart).slice(0, 5)) {
			grid.push({ date: day.date, inMonth: monthOf(day.date) === month });
		}
	}
	return grid;
}

/**
 * Stable per-subject color: name hash → golden-angle hue → oklch. The same
 * subject keeps its color across days, weeks and both themes; unnamed
 * lessons fall back to neutral gray. Inline-style only (no palette classes),
 * like the attendance colorHex dots.
 */
export function subjectColor(name: string | null): { color: string; tint: string } {
	if (name === null || name.trim() === "") {
		return { color: "oklch(0.55 0.02 260)", tint: "oklch(0.55 0.02 260 / 0.2)" };
	}
	let h = 0;
	for (let i = 0; i < name.length; i++) {
		h = (h * 31 + name.charCodeAt(i)) >>> 0;
	}
	const hue = Math.round((h * 137.508) % 360);
	return { color: `oklch(0.72 0.15 ${hue})`, tint: `oklch(0.72 0.15 ${hue} / 0.2)` };
}

/** Exam event kinds shown in the month calendar: kartkówki (green) and
 * sprawdziany (red), classified from the grade category name. */
export type ExamKind = "quiz" | "test";

/** "Kartkówka" → quiz, "Sprawdzian" → test, anything else → not an exam. */
export function examKindOf(categoryName: string | null): ExamKind | null {
	if (categoryName === null) return null;
	const name = categoryName.toLowerCase();
	if (name.includes("sprawdzian")) return "test";
	if (name.includes("kartków") || name.includes("kartkow")) return "quiz";
	return null;
}

/** Label of an exam kind — the Polish name used in every view. */
function examLabelOf(kind: ExamKind): string {
	return kind === "test" ? "Sprawdzian" : "Kartkówka";
}

/** One exam event in a month cell or the day view: kartkówka (green) or
 * sprawdzian (red), classified from the grade category name. */
export interface ExamEvent {
	kind: ExamKind;
	subjectName: string | null;
	subjectId: number | null;
	/** Exam date, the awarded grade and the grading teacher (grades API). */
	date: string;
	grade: string;
	teacher: string | null;
	/** The grade's id — comments link to it. */
	gradeId: number;
}

/** Grade events of the two exam categories, keyed by date (YYYY-MM-DD). */
export function examEventsOf(data: GradesView | undefined): Map<string, ExamEvent[]> {
	const categoryNames = new Map((data?.categories ?? []).map((c) => [c.id, c.name]));
	const map = new Map<string, ExamEvent[]>();
	for (const grade of data?.grades ?? []) {
		const kind = examKindOf(categoryNames.get(grade.categoryId ?? -1) ?? null);
		if (kind === null) continue;
		const date = grade.dateOccurred.slice(0, 10);
		const list = map.get(date) ?? [];
		list.push({
			kind,
			subjectName: grade.subjectName,
			subjectId: grade.subjectId,
			date,
			grade: grade.grade,
			teacher: grade.addedByName,
			gradeId: grade.id,
		});
		map.set(date, list);
	}
	return map;
}

/**
 * One calendar row of a day in the day view: a sprawdzian/kartkówka (graded,
 * or announced as a schedule entry) or another terminarz event — Librus
 * /HomeWorks entries carry every teacher calendar entry with its category.
 */
export interface DayEvent {
	kind: ExamKind | "event";
	/** "Sprawdzian" | "Kartkówka" | the entry's category name. */
	label: string;
	subjectName: string | null;
	/** The subject's id — the event sheet links to the subject's grades. */
	subjectId: number | null;
	/** Start time (HH:MM) when the entry carries one. */
	time: string | null;
	lessonNo: string | null;
	/** Entry content (homework text, event description). */
	content: string | null;
	who: string | null;
	/** Awarded grade once the exam has been graded. */
	grade: string | null;
}

/**
 * Everything happening on `date`, attached to the day's lesson slots the way
 * the Librus mobile app does it: the lesson tile splits into the subject part
 * and the event strips pinned to that period. /HomeWorks entries attach by
 * lesson number first, then by their start time landing inside a period;
 * graded exams attach by the grade's lessonId, else to the first lesson of
 * the same subject. A graded exam merges into a matching schedule entry
 * (same kind and subject) instead of duplicating the row. Whatever matches
 * no lesson comes back as `unattached`.
 */
export function lessonEventsOf(
	data: GradesView | undefined,
	homeWorks: HomeWork[],
	lessons: TimetableLesson[],
	date: string,
): { byLesson: DayEvent[][]; unattached: DayEvent[] } {
	const categoryNames = new Map((data?.categories ?? []).map((c) => [c.id, c.name]));
	const byLesson: DayEvent[][] = lessons.map(() => []);
	const unattached: DayEvent[] = [];
	// Lesson numbers repeat only across slot duplicates — the first period
	// carrying a number wins the mapping.
	const indexByLessonNo = new Map<string, number>();
	for (let i = 0; i < lessons.length; i++) {
		const lesson = lessons[i];
		if (lesson === undefined || lesson.lessonNo === null) continue;
		const key = String(lesson.lessonNo);
		if (!indexByLessonNo.has(key)) indexByLessonNo.set(key, i);
	}

	for (const entry of homeWorks) {
		if (entry.date.slice(0, 10) !== date) continue;
		const kind = examKindOf(entry.categoryName);
		const event: DayEvent = {
			kind: kind ?? "event",
			label: kind !== null ? examLabelOf(kind) : (entry.categoryName ?? "Zdarzenie"),
			subjectName: entry.subjectName,
			subjectId: entry.subjectId,
			time: entry.timeFrom,
			lessonNo: entry.lessonNo,
			content: entry.content === "" ? null : entry.content,
			who: entry.createdByName,
			grade: null,
		};
		let index = entry.lessonNo !== null ? indexByLessonNo.get(String(entry.lessonNo)) : undefined;
		if (index === undefined && entry.timeFrom !== null && entry.timeFrom !== "") {
			const from = entry.timeFrom;
			index = lessons.findIndex(
				(l) =>
					l.hourFrom !== "" && l.hourFrom <= from && from < (l.hourTo === "" ? "99:99" : l.hourTo),
			);
			if (index < 0) index = undefined;
		}
		if (index === undefined) unattached.push(event);
		else byLesson[index]?.push(event);
	}

	for (const grade of data?.grades ?? []) {
		const kind = examKindOf(categoryNames.get(grade.categoryId ?? -1) ?? null);
		if (kind === null) continue;
		if (grade.dateOccurred.slice(0, 10) !== date) continue;
		// Merge into an entry of the same kind and subject already pinned to a
		// period — the entry keeps the row and gains the grade.
		const mergeInto = byLesson.findIndex((list) =>
			list.some((e) => e.kind === kind && e.subjectName === grade.subjectName && e.grade === null),
		);
		if (mergeInto >= 0) {
			const target = byLesson[mergeInto]?.find(
				(e) => e.kind === kind && e.subjectName === grade.subjectName && e.grade === null,
			);
			if (target) target.grade = grade.grade;
			continue;
		}
		let index: number | undefined;
		if (grade.lessonId !== null) {
			const linked = lessons.findIndex(
				(l) => l.lessonId !== null && String(l.lessonId) === String(grade.lessonId),
			);
			if (linked >= 0) index = linked;
		}
		if (index === undefined && grade.subjectId !== null) {
			const sameSubject = lessons.findIndex(
				(l) => l.subjectId !== null && String(l.subjectId) === String(grade.subjectId),
			);
			if (sameSubject >= 0) index = sameSubject;
		}
		const event: DayEvent = {
			kind,
			label: examLabelOf(kind),
			subjectName: grade.subjectName,
			subjectId: grade.subjectId,
			time: null,
			lessonNo: null,
			content: null,
			who: grade.addedByName,
			grade: grade.grade,
		};
		if (index === undefined) unattached.push(event);
		else byLesson[index]?.push(event);
	}

	return { byLesson, unattached };
}

/** Sprawdzian/kartkówka tied to one lesson — a row in the lesson sheet. */
export interface LessonExam {
	kind: ExamKind;
	label: string;
}

/**
 * Exams and short tests on a specific lesson: a graded exam linked to the
 * lesson's id (Librus grades carry lessonId), or — when the link is missing
 * on either side — the same subject graded on the lesson's date; plus a
 * schedule entry of an exam category for that subject and date. One row per
 * kind at most: the sheet shows which kinds touch this lesson.
 */
export function lessonExamsOf(
	data: GradesView | undefined,
	homeWorks: HomeWork[],
	lesson: TimetableLesson,
): LessonExam[] {
	const date = lesson.dateFrom.slice(0, 10);
	const categoryNames = new Map((data?.categories ?? []).map((c) => [c.id, c.name]));
	const results: LessonExam[] = [];
	const push = (kind: ExamKind) => {
		if (results.some((r) => r.kind === kind)) return;
		results.push({ kind, label: examLabelOf(kind) });
	};

	for (const grade of data?.grades ?? []) {
		const kind = examKindOf(categoryNames.get(grade.categoryId ?? -1) ?? null);
		if (kind === null) continue;
		const linkedByLesson =
			lesson.lessonId !== null &&
			grade.lessonId !== null &&
			String(grade.lessonId) === String(lesson.lessonId);
		const sameSubjectOnDate =
			grade.subjectId !== null &&
			lesson.subjectId !== null &&
			String(grade.subjectId) === String(lesson.subjectId) &&
			grade.dateOccurred.slice(0, 10) === date;
		if (linkedByLesson || sameSubjectOnDate) push(kind);
	}

	for (const entry of homeWorks) {
		if (entry.date.slice(0, 10) !== date) continue;
		const kind = examKindOf(entry.categoryName);
		if (kind === null) continue;
		const sameSubject =
			entry.subjectId !== null &&
			lesson.subjectId !== null &&
			String(entry.subjectId) === String(lesson.subjectId);
		if (sameSubject) push(kind);
	}

	return results;
}
