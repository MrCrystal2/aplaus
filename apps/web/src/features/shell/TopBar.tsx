/**
 * Timetable top bar: the week/month arrows at the left edge; on mobile the
 * account-switch and logout icon buttons (Start-style) sit at the right,
 * on desktop the Miesiąc|Dzień toggle — the sidebar owns both there.
 */
import { IconArrowsExchange, IconLogout } from "@tabler/icons-react";
import { TimetableRangeNav } from "@/features/timetable/TopNav";
import { ViewToggle } from "@/features/timetable/ViewToggle";
import { useRoute } from "@/lib/router";

export function TopBar({
	onSwitchAccount,
	logout,
}: {
	onSwitchAccount: () => void;
	logout: () => void;
}) {
	const { path } = useRoute();
	return (
		<header className="sticky top-0 z-10 backdrop-blur bg-surface/70">
			<div className="px-4 py-2.5 flex items-center gap-1 h-14">
				{/* Timetable route: range arrows at the left edge. */}
				{path === "/timetable" && <TimetableRangeNav />}
				{/* Mobile: account switch + logout as Start-style icon buttons. */}
				<div className="ml-auto flex shrink-0 gap-1 md:hidden">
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
				{/* Timetable route (desktop): the Miesiąc|Dzień toggle pinned to
				    the right edge — ml-auto creates the gap. Hidden on mobile,
				    which never renders the month view. */}
				{path === "/timetable" && (
					<div className="ml-auto hidden md:block">
						<ViewToggle />
					</div>
				)}
			</div>
		</header>
	);
}
