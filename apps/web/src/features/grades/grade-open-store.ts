/**
 * One-shot handoff: a feed tap asks the subject-grades screen to open a
 * specific grade's detail sheet on arrival. Module-level on purpose — the
 * id crosses a navigation, lives for one mount, and nothing observes it.
 */
let pendingGradeId: number | null = null;

export function requestGradeOpen(gradeId: number): void {
	pendingGradeId = gradeId;
}

/** The requested id (once — the request is consumed) or null. */
export function consumeGradeOpen(): number | null {
	const id = pendingGradeId;
	pendingGradeId = null;
	return id;
}
