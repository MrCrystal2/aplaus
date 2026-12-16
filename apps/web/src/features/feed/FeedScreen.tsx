/**
 * Aktualności: one chronological news stream across the device's accounts —
 * grades, attendance, notices, notes and terminarz entries, newest first,
 * like the Librus mobile feed. Lazy loading: the list renders a page at a
 * time and loads the next page when the sentinel scrolls into view. The
 * scope switches between all accounts and a custom selection (chips); the
 * custom selection persists per device. Each row opens its deep link.
 */
import {
	IconArrowsExchange,
	IconBook,
	IconCalendarMonth,
	IconLogout,
	IconNote,
	IconSpeakerphone,
	IconStar,
	IconUserCheck,
	type TablerIcon,
} from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Loader } from "@/components/Loader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ViewLoader } from "@/components/ViewLoader";
import { requestGradeOpen } from "@/features/grades/grade-open-store";
import { useAuth } from "@/lib/auth";
import { todayISO } from "@/lib/date";
import { useRoute } from "@/lib/router";
import { useFeed } from "./queries";
import {
	type FeedItem,
	type FeedItemType,
	feedSections,
	feedTypeLabel,
	loadFeedAccountIds,
	saveFeedAccountIds,
} from "./vm";

/** Icon + color of a feed item type — one colored circle per row, Librus-like. */
const TYPE_LOOKS: Record<FeedItemType, { Icon: TablerIcon; className: string }> = {
	grade: { Icon: IconStar, className: "bg-primary/10 text-primary" },
	attendance: { Icon: IconUserCheck, className: "bg-destructive/10 text-destructive" },
	notice: { Icon: IconSpeakerphone, className: "bg-muted text-muted-foreground" },
	note: { Icon: IconNote, className: "bg-muted text-muted-foreground" },
	homework: { Icon: IconCalendarMonth, className: "bg-muted text-muted-foreground" },
	assignment: { Icon: IconBook, className: "bg-muted text-muted-foreground" },
};

/** Rows per lazy-loading page. */
const PAGE_SIZE = 20;

export function FeedScreen({ onSwitchAccount }: { onSwitchAccount: () => void }) {
	const { accounts, refreshAccount, logout } = useAuth();
	const { navigate } = useRoute();
	const [customIds, setCustomIds] = useState<string[] | null>(() => loadFeedAccountIds());
	const [refreshing, setRefreshing] = useState(false);
	const [refreshResult, setRefreshResult] = useState<string | null>(null);

	// A persisted id whose account is no longer on the device falls back to "all".
	const validIds = customIds?.filter((id) => accounts.some((a) => a.id === id)) ?? null;
	const allMode = validIds === null || validIds.length === 0;
	const scope = allMode ? ({ kind: "all" } as const) : ({ kind: "custom", ids: validIds } as const);
	const feed = useFeed(scope);

	const selectAll = () => {
		setCustomIds(null);
		saveFeedAccountIds(null);
		// A scope switch resets the lazy-loading position.
		setShownCount(PAGE_SIZE);
	};
	const toggleAccount = (id: string) => {
		if (allMode) {
			// From "all", a tap focuses that single account — the user asked for
			// one person's news, not for "everything except them".
			setCustomIds([id]);
			saveFeedAccountIds([id]);
			setShownCount(PAGE_SIZE);
			return;
		}
		const base = validIds ?? [];
		const next = base.includes(id) ? base.filter((x) => x !== id) : [...base, id];
		// Back to the full set (or nothing selected) returns to "all".
		const value = next.length === 0 || next.length === accounts.length ? null : next;
		setCustomIds(value);
		saveFeedAccountIds(value);
		setShownCount(PAGE_SIZE);
	};

	const today = todayISO();
	const items = useMemo(() => feed.data?.items ?? [], [feed.data]);
	const [shownCount, setShownCount] = useState(PAGE_SIZE);
	const sentinelRef = useRef<HTMLDivElement | null>(null);
	const remaining = items.length - shownCount;
	const hasMore = remaining > 0;
	const shownItems = useMemo(() => items.slice(0, shownCount), [items, shownCount]);
	const sections = feedSections(shownItems, today);
	const expired = (feed.data?.accounts ?? []).filter((a) => a.status === "expired");
	const showChips = accounts.length > 1;

	/** Force re-login of every expired account from its device credentials. */
	const refreshExpired = async () => {
		setRefreshing(true);
		setRefreshResult(null);
		const results = await Promise.allSettled(expired.map((a) => refreshAccount(a.id)));
		const ok = results.filter((r) => r.status === "fulfilled").length;
		const failed = results.length - ok;
		setRefreshResult(
			failed === 0
				? `Odświeżono ${ok} — wpisy wracają.`
				: `Odświeżono ${ok}, nie udało się ${failed}.`,
		);
		setRefreshing(false);
	};

	// Scroll-to-load: the sentinel sitting after the list pulls in the next
	// page; the observer re-arms on every load so a tall viewport keeps
	// pulling until the sentinel leaves the screen or the feed runs out.
	useEffect(() => {
		const sentinel = sentinelRef.current;
		if (!sentinel || remaining <= 0) return;
		const observer = new IntersectionObserver((entries) => {
			if (entries.some((entry) => entry.isIntersecting)) {
				setShownCount((count) => count + PAGE_SIZE);
			}
		});
		observer.observe(sentinel);
		return () => observer.disconnect();
	}, [remaining]);

	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-center justify-between gap-2">
				<h1 className="text-xl font-bold">Aktualności</h1>
				{/* Account switching and logout live here on mobile — the desktop
				    sidebar keeps its own cluster. */}
				<div className="flex shrink-0 gap-1 md:hidden">
					<button
						type="button"
						aria-label="Przełącz konto"
						onClick={onSwitchAccount}
						className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
					>
						<IconArrowsExchange className="size-5" aria-hidden={true} />
					</button>
					<button
						type="button"
						aria-label="Wyloguj"
						onClick={logout}
						className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
					>
						<IconLogout className="size-5" aria-hidden={true} />
					</button>
				</div>
			</div>

			{showChips && (
				<div className="flex flex-wrap gap-1.5">
					<ScopeChip label="Wszystkie" active={allMode} onClick={selectAll} />
					{accounts.map((a) => (
						<ScopeChip
							key={a.id}
							label={a.firstName}
							active={!allMode && (validIds ?? []).includes(a.id)}
							onClick={() => toggleAccount(a.id)}
						/>
					))}
				</div>
			)}

			{expired.length > 0 && (
				<div className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
					<p>
						{`Sesja Librusa wygasła dla: ${expired.map((a) => a.firstName).join(", ")}. Odśwież, aby przywrócić ich wpisy.`}
					</p>
					<div className="mt-2 flex items-center gap-2">
						<Button
							size="sm"
							onClick={() => {
								refreshExpired();
							}}
							disabled={refreshing}
						>
							{refreshing ? (
								// Our CRS dot-ring loader, white, scaled to the sm button.
								<Loader dotColor="white" size={1.25} />
							) : (
								`Odśwież sesje (${expired.length})`
							)}
						</Button>
						{refreshResult && <span>{refreshResult}</span>}
					</div>
				</div>
			)}

			{feed.isError ? (
				<p className="py-8 text-center text-sm text-destructive">
					Nie udało się pobrać aktualności.
				</p>
			) : feed.isLoading ? (
				<ViewLoader />
			) : sections.length === 0 ? (
				<p className="py-8 text-center text-sm text-muted-foreground">Brak wiadomości.</p>
			) : (
				<>
					<div className="flex flex-col gap-4" data-testid="feed-list">
						{sections.map((section) => (
							<section key={section.date} aria-label={section.label}>
								<h2 className="mb-2 text-xs font-semibold text-muted-foreground">
									{section.label}
								</h2>
								<Card className="gap-0 py-0">
									<ul className="flex flex-col divide-y divide-border">
										{section.items.map((item) => (
											<FeedRow
												key={item.id}
												item={item}
												onOpen={() => {
													// A grade hands its id over: the subject's grades
													// view opens that grade's sheet on arrival.
													if (item.type === "grade" && item.gradeId !== null) {
														requestGradeOpen(item.gradeId);
													}
													navigate(item.deepLink);
												}}
											/>
										))}
									</ul>
								</Card>
							</section>
						))}
					</div>
					{hasMore ? (
						// The sentinel lives inside the flow, after the last row.
						<div ref={sentinelRef} aria-hidden="true" className="h-px" />
					) : (
						<p className="pb-2 text-center text-xs text-muted-foreground" data-testid="feed-end">
							To już wszystkie wiadomości.
						</p>
					)}
				</>
			)}
		</div>
	);
}

function ScopeChip({
	label,
	active,
	onClick,
}: {
	label: string;
	active: boolean;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			aria-pressed={active}
			onClick={onClick}
			className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
				active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
			}`}
		>
			{label}
		</button>
	);
}

function FeedRow({ item, onOpen }: { item: FeedItem; onOpen: () => void }) {
	const look = TYPE_LOOKS[item.type];
	const { Icon } = look;
	return (
		<li>
			<button
				type="button"
				onClick={onOpen}
				aria-label={`${feedTypeLabel(item.type)}: ${item.title}`}
				className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted/50"
			>
				<span
					className={`flex size-9 shrink-0 items-center justify-center rounded-full ${look.className}`}
					aria-hidden="true"
				>
					<Icon size={18} stroke={2} />
				</span>
				<span className="min-w-0 flex-1">
					<span className="block truncate text-sm font-medium">{item.title}</span>
					{item.detail && (
						<span className="mt-0.5 block truncate text-xs text-muted-foreground">
							{item.detail}
						</span>
					)}
				</span>
				<span className="shrink-0 text-xs text-muted-foreground">{item.accountName}</span>
			</button>
		</li>
	);
}
