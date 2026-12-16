/**
 * Pure timetable view-model: month grid arithmetic, stable per-subject
 * colors, and the day-view calendar rows (exams + terminarz entries).
 */
import type { Grade, HomeWork, TimetableLesson } from "@repo/librus-client";
import { describe, expect, it } from "vitest";
import type { GradesView } from "@/features/grades/queries";
import {
	examEventsOf,
	examKindOf,
	lessonEventsOf,
	lessonExamsOf,
	monthGrid,
	monthLabel,
	monthOf,
	shiftMonth,
	subjectColor,
	weekRangeLabel,
	weeksOfMonth,
} from "./vm";

describe("timetable vm — month helpers", () => {
	it("lists the week starts covering the whole month", () => {
		// 2026-11-01 is a Sunday — the grid opens with the prior Monday.
		expect(weeksOfMonth("2026-11")).toEqual([
			"2026-10-26",
			"2026-11-02",
			"2026-11-09",
			"2026-11-16",
			"2026-11-23",
			"2026-11-30",
		]);
	});

	it("builds a Monday-Friday grid with inMonth flags (no weekend)", () => {
		const grid = monthGrid("2026-11");
		expect(grid.length).toBe(6 * 5);
		expect(grid[0]).toEqual({ date: "2026-10-26", inMonth: false });
		expect(grid[4]).toEqual({ date: "2026-10-30", inMonth: false });
		expect(grid[5]).toEqual({ date: "2026-11-02", inMonth: true });
		// 2026-11-01 is a Sunday — it has no cell at all.
		expect(grid.some((c) => c.date === "2026-11-01")).toBe(false);
		expect(grid.some((c) => c.date === "2026-11-28" || c.date === "2026-11-29")).toBe(false);
		expect(grid[25]).toEqual({ date: "2026-11-30", inMonth: true });
		expect(grid[29]).toEqual({ date: "2026-12-04", inMonth: false });
	});

	it("shifts months across the year boundary and labels in Polish", () => {
		expect(shiftMonth("2026-12", 1)).toBe("2027-01");
		expect(shiftMonth("2026-01", -1)).toBe("2025-12");
		expect(monthLabel("2026-10")).toBe("Październik 2026");
		expect(monthOf("2026-10-14")).toBe("2026-10");
	});

	it("keeps the week range label stable", () => {
		expect(weekRangeLabel("2026-10-12")).toBe("12.10 – 18.10");
	});
});

describe("timetable vm — exam classification (month calendar)", () => {
	it("classifies kartkówki as quizzes and sprawdziany as tests", () => {
		expect(examKindOf("Sprawdzian")).toBe("test");
		expect(examKindOf("Sprawdzian półroczny")).toBe("test");
		expect(examKindOf("Kartkówka")).toBe("quiz");
		expect(examKindOf("kartkówka")).toBe("quiz");
	});

	it("ignores every other grade category", () => {
		expect(examKindOf("Odpowiedź ustna")).toBeNull();
		expect(examKindOf("Praca domowa")).toBeNull();
		expect(examKindOf(null)).toBeNull();
	});
});

describe("timetable vm — subject colors", () => {
	it("gives the same subject the same color everywhere", () => {
		expect(subjectColor("Matematyka")).toEqual(subjectColor("Matematyka"));
	});

	it("gives different subjects different hues", () => {
		const a = subjectColor("Matematyka").color;
		const b = subjectColor("Historia").color;
		const c = subjectColor("Biologia").color;
		expect(new Set([a, b, c]).size).toBe(3);
	});

	it("falls back to neutral for unnamed lessons", () => {
		expect(subjectColor(null).color).toContain("0.02 260");
		expect(subjectColor("   ").tint).toContain("/ 0.2");
	});

	it("produces oklch strings usable as inline styles", () => {
		const { color, tint } = subjectColor("Wychowanie fizyczne");
		expect(color).toMatch(/^oklch\(0\.72 0\.15 \d+\)$/);
		expect(tint).toMatch(/^oklch\(0\.72 0\.15 \d+ \/ 0\.2\)$/);
	});
});

/** Partial fixtures cast to the full shapes — the vm reads only these fields. */
const categoryOf = (id: number, name: string) =>
	({
		id,
		name,
		short: null,
		standard: true,
		colorId: null,
	}) as unknown as GradesView["categories"][number];
const gradeOf = (
	id: number,
	categoryId: number | null,
	dateOccurred: string,
	subjectId: number | null = 1,
	lessonId: number | null = null,
): Grade =>
	({
		id,
		grade: "5",
		dateOccurred,
		dateAdded: dateOccurred,
		categoryId,
		subjectId,
		subjectName: "Matematyka",
		lessonId,
		addedByName: "Nauczyciel",
	}) as unknown as Grade;
const entryOf = (
	id: number,
	date: string,
	categoryName: string | null,
	timeFrom = "10:00",
	subjectId: number | null = 1,
	content = "praca na lekcji",
	lessonNo: string | null = "3",
): HomeWork =>
	({
		id,
		content,
		date,
		addDate: "",
		lessonNo,
		timeFrom,
		timeTo: null,
		categoryId: null,
		categoryName,
		createdById: null,
		createdByName: "Wychowawca",
		subjectId,
		subjectName: "Matematyka",
	}) as unknown as HomeWork;
const viewOf = (grades: Grade[]): GradesView =>
	({
		grades,
		categories: [categoryOf(10, "Sprawdzian"), categoryOf(11, "Kartkówka")],
		comments: [],
		subjects: [],
	}) as unknown as GradesView;
const lessonOf = (dateFrom: string, subjectId: number | null = 1, lessonId: number | null = null) =>
	({
		id: "l1",
		lessonId,
		dateFrom: `${dateFrom}T08:00:00`,
		subjectId,
		subjectName: "Matematyka",
	}) as unknown as TimetableLesson;
/** A full period slot of the day grid, for event-pinning tests. */
const slotOf = (
	lessonNo: string,
	hourFrom: string,
	hourTo: string,
	subjectId: number | null = 1,
	lessonId: number | null = null,
) =>
	({
		id: `l${lessonNo}`,
		lessonId,
		dateFrom: "2026-12-16T08:00:00",
		lessonNo,
		subjectId,
		subjectName: "Matematyka",
		hourFrom,
		hourTo,
	}) as unknown as TimetableLesson;

describe("timetable vm — exam events keyed by date", () => {
	it("indexes the graded exams of both categories by date", () => {
		const map = examEventsOf(
			viewOf([
				gradeOf(1, 10, "2026-12-14"),
				gradeOf(2, 11, "2026-12-14"),
				gradeOf(3, 10, "2026-12-20"),
			]),
		);
		expect(map.get("2026-12-14")).toHaveLength(2);
		expect(map.get("2026-12-20")).toHaveLength(1);
		expect(map.get("2026-12-14")?.[0]?.kind).toBe("test");
		expect(map.get("2026-12-14")?.[1]?.kind).toBe("quiz");
	});
});

describe("timetable vm — lesson events (events pinned to periods)", () => {
	const DATE = "2026-12-16";

	it("pins a schedule entry to its lesson number's slot", () => {
		const lessons = [slotOf("1", "08:00", "08:45"), slotOf("3", "10:00", "10:45")];
		const { byLesson, unattached } = lessonEventsOf(
			viewOf([]),
			[entryOf(1, DATE, "Zadanie domowe", "10:00", 1, "str. 20")],
			lessons,
			DATE,
		);
		expect(byLesson[0]).toEqual([]);
		expect(byLesson[1]).toEqual([
			{
				kind: "event",
				label: "Zadanie domowe",
				subjectName: "Matematyka",
				subjectId: 1,
				time: "10:00",
				lessonNo: "3",
				content: "str. 20",
				who: "Wychowawca",
				grade: null,
			},
		]);
		expect(unattached).toEqual([]);
	});

	it("attaches an entry without a lesson number by its time window", () => {
		const lessons = [slotOf("1", "08:00", "08:45"), slotOf("3", "10:00", "10:45")];
		const { byLesson } = lessonEventsOf(
			viewOf([]),
			[entryOf(1, DATE, "Kartkówka", "10:00", 1, "pytania", null)],
			lessons,
			DATE,
		);
		expect(byLesson[0]).toEqual([]);
		expect(byLesson[1]).toHaveLength(1);
		expect(byLesson[1]?.[0]).toMatchObject({ kind: "quiz", label: "Kartkówka" });
	});

	it("merges a graded exam into the entry pinned to the same period", () => {
		const lessons = [slotOf("1", "08:00", "08:45")];
		const { byLesson } = lessonEventsOf(
			viewOf([gradeOf(1, 10, DATE)]),
			[entryOf(2, DATE, "Sprawdzian", "08:00", 1, "rozdział 1", "1")],
			lessons,
			DATE,
		);
		expect(byLesson[0]).toHaveLength(1);
		expect(byLesson[0]?.[0]).toMatchObject({
			kind: "test",
			label: "Sprawdzian",
			grade: "5",
			content: "rozdział 1",
		});
	});

	it("attaches a graded exam by the grade's lessonId", () => {
		const lessons = [slotOf("1", "08:00", "08:45", 1, 77), slotOf("2", "09:00", "09:45")];
		const { byLesson, unattached } = lessonEventsOf(
			viewOf([gradeOf(1, 11, DATE, 1, 77)]),
			[],
			lessons,
			DATE,
		);
		expect(byLesson[0]).toHaveLength(1);
		expect(byLesson[0]?.[0]).toMatchObject({ kind: "quiz", grade: "5" });
		expect(byLesson[1]).toEqual([]);
		expect(unattached).toEqual([]);
	});

	it("falls back to the first lesson of the same subject", () => {
		const lessons = [slotOf("1", "08:00", "08:45", 2), slotOf("2", "09:00", "09:45", 1)];
		const { byLesson } = lessonEventsOf(viewOf([gradeOf(1, 10, DATE, 1, null)]), [], lessons, DATE);
		expect(byLesson[0]).toEqual([]);
		expect(byLesson[1]).toHaveLength(1);
		expect(byLesson[1]?.[0]?.kind).toBe("test");
	});

	it("collects events matching no lesson as unattached", () => {
		const lessons = [slotOf("1", "08:00", "08:45")];
		const { byLesson, unattached } = lessonEventsOf(
			// The exam's subject (5) is not on the day's timetable at all and its
			// lessonId links nowhere — same for the entry's lesson number.
			viewOf([gradeOf(1, 11, DATE, 5, 999)]),
			[entryOf(2, DATE, "Wydarzenie", "12:00", 5, "wycieczka", "9")],
			lessons,
			DATE,
		);
		expect(byLesson[0]).toEqual([]);
		expect(unattached).toHaveLength(2);
		expect(unattached[0]).toMatchObject({ label: "Wydarzenie" });
		expect(unattached[1]).toMatchObject({ kind: "quiz" });
	});

	it("ignores entries and exams of other days", () => {
		const { byLesson, unattached } = lessonEventsOf(
			viewOf([gradeOf(1, 10, "2026-12-15")]),
			[entryOf(2, "2026-12-17", "Sprawdzian")],
			[slotOf("1", "08:00", "08:45")],
			DATE,
		);
		expect(byLesson[0]).toEqual([]);
		expect(unattached).toEqual([]);
	});
});

describe("timetable vm — lesson exams (lesson sheet)", () => {
	const DATE = "2026-12-16";

	it("links a graded exam by the lesson id", () => {
		const exams = lessonExamsOf(viewOf([gradeOf(1, 10, DATE, 1, 77)]), [], lessonOf(DATE, 1, 77));
		expect(exams).toEqual([{ kind: "test", label: "Sprawdzian" }]);
	});

	it("falls back to same subject graded on the lesson's date", () => {
		const exams = lessonExamsOf(
			viewOf([gradeOf(1, 11, DATE, 1, null)]),
			[],
			lessonOf(DATE, 1, null),
		);
		expect(exams).toEqual([{ kind: "quiz", label: "Kartkówka" }]);
	});

	it("counts an exam-category schedule entry of the same subject", () => {
		const exams = lessonExamsOf(
			viewOf([]),
			[entryOf(1, DATE, "Sprawdzian", "10:00")],
			lessonOf(DATE, 1, null),
		);
		expect(exams).toEqual([{ kind: "test", label: "Sprawdzian" }]);
	});

	it("keeps one row per kind even when several sources agree", () => {
		const exams = lessonExamsOf(
			viewOf([gradeOf(1, 10, DATE, 1, null), gradeOf(2, 10, DATE, 1, 5)]),
			[entryOf(3, DATE, "Sprawdzian", "10:00")],
			lessonOf(DATE, 1, null),
		);
		expect(exams).toEqual([{ kind: "test", label: "Sprawdzian" }]);
	});

	it("returns nothing for a lesson of another subject or day", () => {
		const exams = lessonExamsOf(
			viewOf([gradeOf(1, 10, DATE, 2, null), gradeOf(2, 10, "2026-12-15", 1, null)]),
			[entryOf(3, DATE, "Sprawdzian", "10:00", 2)],
			lessonOf(DATE, 1, null),
		);
		expect(exams).toEqual([]);
	});
});
