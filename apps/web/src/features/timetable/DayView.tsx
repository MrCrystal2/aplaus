import type { ClassFreeDay, HomeWork, TimetableLesson } from "@repo/librus-client";
import { useState } from "react";
import { DetailOverlay } from "@/components/DetailOverlay";
import { Loader } from "@/components/Loader";
import { Card } from "@/components/ui/card";
import type { GradesView } from "@/features/grades/queries";
import { useRoute } from "@/lib/router";
import { type DayEvent, lessonEventsOf, subjectColor, WEEKDAYS_SHORT, weekDays } from "./vm";

/**
 * Day view (mobile/PWA and the desktop "Dzień" variant): the week bar and
 * day tabs stay mounted while weeks load — only the content area swaps to
 * the loader. One day at a time, Librus-mobile style. Sprawdziany,
 * kartkówki and other terminarz entries split the period: the colored
 * lesson rectangle shrinks to the left half, its events sit in a separate
 * gray rectangle on the right. Tapping an event opens the event sheet with
 * every detail; tapping the lesson half still opens the lesson sheet.
 */
export function DayView({
	weekStart,
	selectedDay,
	onSelectDay,
	timetable,
	freeDays,
	onLesson,
	grades,
	homeWorks,
}: {
	weekStart: string;
	selectedDay: string;
	onSelectDay: (date: string) => void;
	timetable: {
		data?: { days: { date: string; slots: TimetableLesson[][] }[] };
		isPending: boolean;
	};
	freeDays: ClassFreeDay[];
	onLesson: (lesson: TimetableLesson) => void;
	grades: GradesView | undefined;
	homeWorks: HomeWork[];
}) {
	const days = weekDays(weekStart);
	// Weekend days are not selectable — schools have no Saturday/Sunday lessons.
	const weekdays = days.slice(0, 5);
	// Selected day must be a selectable weekday of the displayed week; default
	// to today (when it's a school day), else Monday.
	const today = new Date().toISOString().slice(0, 10);
	const effectiveDay = weekdays.some((d) => d.date === selectedDay)
		? selectedDay
		: (weekdays.find((d) => d.date === today)?.date ?? weekdays[0]?.date ?? "");
	const active = days.find((d) => d.date === effectiveDay);
	const timetableDay = timetable.data?.days.find((d) => d.date === effectiveDay);
	const lessons = (timetableDay?.slots ?? []).flat();
	const [eventDetail, setEventDetail] = useState<DayEvent | null>(null);
	const { byLesson, unattached } = !timetable.isPending
		? lessonEventsOf(grades, homeWorks, lessons, effectiveDay)
		: { byLesson: [], unattached: [] };

	return (
		<>
			{/* Pinned below the shell TopBar: switching days survives scrolling. */}
			<div className="sticky top-14 z-[5] -mx-1 bg-background px-1 py-1">
				<div
					role="tablist"
					aria-label="Dni tygodnia"
					className="flex gap-1 rounded-lg bg-muted p-1"
				>
					{weekdays.map((day, i) => (
						// biome-ignore lint/a11y/useSemanticElements: segmented day tab — a button with aria-selected keeps the CRS segmented look
						<button
							key={day.date}
							type="button"
							role="tab"
							aria-label={`${day.label} ${day.date.slice(8, 10)}.${day.date.slice(5, 7)}`}
							aria-selected={day.date === effectiveDay}
							onClick={() => onSelectDay(day.date)}
							className={`flex-1 rounded-md px-1 py-2 text-xs font-medium transition-colors ${
								day.date === effectiveDay
									? "bg-card text-foreground shadow-sm"
									: "text-muted-foreground"
							}`}
						>
							<span className="block">{WEEKDAYS_SHORT[i] ?? ""}</span>
							<span className="block text-[0.625rem] font-normal opacity-80">
								{day.date.slice(8, 10)}.{day.date.slice(5, 7)}
							</span>
						</button>
					))}
				</div>
			</div>

			{timetable.isPending ? (
				<div className="flex justify-center py-12" aria-busy="true">
					<Loader />
				</div>
			) : (
				<Card className="gap-0 py-0" data-testid="timetable-day" data-date={effectiveDay}>
					{active && (
						<div className="flex items-center justify-between px-4 pt-3 pb-1">
							<h2 className="text-sm font-semibold">{active.label}</h2>
							<span className="text-xs text-muted-foreground">
								{active.date.slice(8, 10)}.{active.date.slice(5, 7)}
							</span>
						</div>
					)}
					<DayBody
						lessons={lessons}
						byLesson={byLesson}
						onLesson={onLesson}
						onEvent={setEventDetail}
					/>
					{unattached.length > 0 && (
						// Events of the day that match no period render as the tail of
						// the same day card — never a separate section.
						<ul className="flex flex-col gap-1.5 border-t border-border px-2 py-2">
							{unattached.map((event) => (
								<li
									key={`${event.kind}-${event.label}-${event.time ?? ""}-${event.content ?? ""}-${event.grade ?? ""}`}
								>
									<button
										type="button"
										onClick={() => setEventDetail(event)}
										className="w-full rounded-lg bg-muted px-2.5 py-2 text-left"
									>
										<EventStrip event={event} />
									</button>
								</li>
							))}
						</ul>
					)}
				</Card>
			)}

			{freeDays.length > 0 && <FreeDaysCard freeDays={freeDays} />}

			{eventDetail && (
				<EventSheet event={eventDetail} date={effectiveDay} onClose={() => setEventDetail(null)} />
			)}
		</>
	);
}

function DayBody({
	lessons,
	byLesson,
	onLesson,
	onEvent,
}: {
	lessons: TimetableLesson[];
	byLesson: DayEvent[][];
	onLesson: (lesson: TimetableLesson) => void;
	onEvent: (event: DayEvent) => void;
}) {
	if (lessons.length === 0) {
		return <p className="px-4 py-3 text-xs text-muted-foreground">Brak lekcji</p>;
	}
	return (
		<ul className="flex flex-col gap-1.5 px-2 py-2">
			{lessons.map((lesson, i) => (
				<LessonRow
					key={`${lesson.id ?? i}-${i}`}
					lesson={lesson}
					events={byLesson[i] ?? []}
					onOpen={onLesson}
					onEvent={onEvent}
				/>
			))}
		</ul>
	);
}

/**
 * One event row: the type name first ("Sprawdzian", "Kartkówka", the entry's
 * category), then the details — the awarded grade and the content, clamped
 * to two lines. Time and teacher live in the event sheet, not here.
 */
function EventStrip({ event, hideSubject = false }: { event: DayEvent; hideSubject?: boolean }) {
	const meta = [
		event.grade !== null && event.grade !== "" ? `ocena ${event.grade}` : null,
		event.content,
	]
		.filter(Boolean)
		.join(" · ");
	return (
		<div className="min-w-0">
			<p className="truncate text-xs font-semibold leading-tight">
				{event.label}
				{!hideSubject && event.subjectName ? ` · ${event.subjectName}` : ""}
			</p>
			{meta !== "" && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{meta}</p>}
		</div>
	);
}

/** The event sheet: every detail the strip leaves out. The subject links
 * to that subject's grades, like in the lesson sheet. */
function EventSheet({
	event,
	date,
	onClose,
}: {
	event: DayEvent;
	date: string;
	onClose: () => void;
}) {
	const { navigate } = useRoute();
	const subjectGrades = () => {
		if (event.subjectId === null) return;
		navigate(`/grades/subject/${event.subjectId}`);
	};
	return (
		<DetailOverlay open onOpenChange={(o) => !o && onClose()} title={event.label}>
			<dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
				<dt className="text-muted-foreground">Przedmiot</dt>
				<dd>
					{event.subjectId !== null ? (
						<button type="button" onClick={subjectGrades} className="text-left text-primary">
							{event.subjectName ?? "—"}
						</button>
					) : (
						(event.subjectName ?? "—")
					)}
				</dd>
				<dt className="text-muted-foreground">Data</dt>
				<dd>{date}</dd>
				<dt className="text-muted-foreground">Godzina</dt>
				<dd>{event.time ?? "—"}</dd>
				<dt className="text-muted-foreground">Numer lekcji</dt>
				<dd>{event.lessonNo ?? "—"}</dd>
				<dt className="text-muted-foreground">Nauczyciel</dt>
				<dd>{event.who ?? "—"}</dd>
				{event.grade !== null && (
					<>
						<dt className="text-muted-foreground">Ocena</dt>
						<dd className="font-semibold">{event.grade === "" ? "—" : event.grade}</dd>
					</>
				)}
			</dl>
			{event.content !== null && (
				<div className="mt-4">
					<p className="mb-1 text-xs text-muted-foreground">Treść</p>
					<p className="text-sm whitespace-pre-line">{event.content}</p>
				</div>
			)}
		</DetailOverlay>
	);
}

function LessonRow({
	lesson,
	events,
	onOpen,
	onEvent,
}: {
	lesson: TimetableLesson;
	events: DayEvent[];
	onOpen: (l: TimetableLesson) => void;
	onEvent: (event: DayEvent) => void;
}) {
	const color = subjectColor(lesson.subjectName);
	const split = events.length > 0;
	const lessonBody = (
		<>
			<p className="text-sm font-medium">{lesson.subjectName ?? "Lekcja"}</p>
			<p className="text-xs text-muted-foreground">
				{lesson.hourFrom}–{lesson.hourTo}
				{lesson.classroomSymbol ? ` · sala ${lesson.classroomSymbol}` : ""}
			</p>
			{/* Substitution: original teacher struck through, new one after the arrow. */}
			{lesson.isSubstitutionClass && (
				<p className="mt-1 text-xs font-medium text-primary">Zastępstwo</p>
			)}
			{lesson.isSubstitutionClass && (lesson.orgTeacherName || lesson.teacherName) && (
				<p className="mt-1 text-xs">
					{lesson.orgTeacherName && (
						<span className="text-muted-foreground line-through">{lesson.orgTeacherName}</span>
					)}
					{lesson.orgTeacherName && lesson.teacherName && <span className="mx-1">→</span>}
					{lesson.teacherName && (
						<span className="font-medium text-primary">{lesson.teacherName}</span>
					)}
				</p>
			)}
			{!lesson.isSubstitutionClass && lesson.teacherName && (
				<p className="text-xs text-muted-foreground">{lesson.teacherName}</p>
			)}
			{lesson.isCanceled && <p className="mt-1 text-xs font-medium text-destructive">Odwołana</p>}
			{lesson.substitutionNote && (
				<p className="mt-1 text-xs text-muted-foreground">{lesson.substitutionNote}</p>
			)}
		</>
	);

	if (!split) {
		return (
			<li
				data-flag={
					lesson.isCanceled ? "canceled" : lesson.isSubstitutionClass ? "substitution" : "normal"
				}
			>
				<button
					type="button"
					onClick={() => onOpen(lesson)}
					className={`w-full rounded-lg px-3 py-2.5 text-left ${lesson.isCanceled ? "bg-muted" : ""}`}
					style={lesson.isCanceled ? undefined : { backgroundColor: color.tint }}
				>
					<div className="flex items-start justify-between gap-3">
						<div className="min-w-0">{lessonBody}</div>
						{lesson.lessonNo && (
							<span className="ml-3 flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
								{lesson.lessonNo}
							</span>
						)}
					</div>
				</button>
			</li>
		);
	}

	return (
		<li
			data-flag={
				lesson.isCanceled ? "canceled" : lesson.isSubstitutionClass ? "substitution" : "normal"
			}
		>
			{/* Split period: two separate blocks — the colored lesson half and
			    the gray events half whose rows are their own buttons. */}
			<div className="flex items-stretch gap-1.5">
				<button
					type="button"
					onClick={() => onOpen(lesson)}
					className={`min-w-0 flex-1 rounded-lg px-3 py-2 text-left ${lesson.isCanceled ? "bg-muted" : ""}`}
					style={lesson.isCanceled ? undefined : { backgroundColor: color.tint }}
				>
					{lessonBody}
				</button>
				<div
					data-testid="lesson-events-pane"
					className="flex min-w-0 flex-1 flex-col justify-center gap-1 rounded-lg bg-muted px-2 py-2"
				>
					{events.map((event, i) => (
						<button
							key={`${event.kind}-${event.time ?? "x"}-${i}`}
							type="button"
							onClick={() => onEvent(event)}
							className="w-full rounded-md px-1.5 py-0.5 text-left transition-colors hover:bg-background/60"
						>
							<EventStrip
								event={event}
								hideSubject={event.subjectName !== null && event.subjectName === lesson.subjectName}
							/>
						</button>
					))}
				</div>
			</div>
		</li>
	);
}

function FreeDaysCard({
	freeDays,
}: {
	freeDays: { id: unknown; date: string; name: string | null }[];
}) {
	return (
		<Card className="gap-2 p-4" data-testid="free-days-card">
			<h2 className="mb-2 text-sm font-semibold">Dni wolne</h2>
			<ul className="flex flex-col gap-1">
				{freeDays.map((day, i) => (
					<li key={`${day.date}-${i}`} className="flex justify-between text-sm">
						<span>{day.date}</span>
						<span className="text-muted-foreground">{day.name ?? "Dzień wolny"}</span>
					</li>
				))}
			</ul>
		</Card>
	);
}
