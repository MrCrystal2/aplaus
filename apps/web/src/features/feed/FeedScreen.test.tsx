/**
 * FeedScreen: chronological sections from the API payload, the account scope
 * chips (all ↔ custom, persisted), the expired-account notice and the
 * deep-link navigation of a row. Fixture dates stay relative to today so the
 * headers cannot age out of the assertions.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiFetchMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@/lib/api")>();
	return { ...actual, apiFetch: apiFetchMock };
});

const navigateMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/router", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@/lib/router")>();
	return { ...actual, useRoute: () => ({ path: "/start", navigate: navigateMock }) };
});

const refreshAccountMock = vi.hoisted(() => vi.fn());
const logoutMock = vi.hoisted(() => vi.fn());
const switchAccountMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@/lib/auth")>();
	return {
		...actual,
		useAuth: () => ({
			accounts: [
				{ id: "a1", firstName: "Ala", lastName: "Testowa", role: "Uczeń", groupId: 8 },
				{ id: "a2", firstName: "Bob", lastName: "Testowy", role: "Uczeń", groupId: 8 },
			],
			refreshAccount: refreshAccountMock,
			logout: logoutMock,
		}),
	};
});

import { FeedScreen } from "./FeedScreen";

/** jsdom's localStorage is shadowed by Node 26's flag-gated copy — stub it. */
const storage = new Map<string, string>();
vi.stubGlobal("localStorage", {
	getItem: (key: string) => storage.get(key) ?? null,
	setItem: (key: string, value: string) => void storage.set(key, value),
	removeItem: (key: string) => void storage.delete(key),
	clear: () => void storage.clear(),
});

/**
 * jsdom has no IntersectionObserver; the lazy-loading sentinel is driven by
 * firing the captured callback from the tests.
 */
type IOEntry = { isIntersecting: boolean };
let ioCallback: ((entries: IOEntry[]) => void) | null = null;
vi.stubGlobal(
	"IntersectionObserver",
	class {
		constructor(callback: (entries: IOEntry[]) => void) {
			ioCallback = callback;
		}
		observe(): void {}
		unobserve(): void {}
		disconnect(): void {}
	},
);

/** Local date offset from today, YYYY-MM-DD. */
function isoOffset(days: number): string {
	const date = new Date();
	date.setDate(date.getDate() + days);
	const pad = (value: number) => String(value).padStart(2, "0");
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const TODAY = isoOffset(0);
const YESTERDAY = isoOffset(-1);

const FEED = () => ({
	items: [
		{
			id: "grade:a1:1",
			type: "grade",
			accountId: "a1",
			accountName: "Ala Testowa",
			date: TODAY,
			title: "Matematyka: 5",
			detail: "Nauczyciel",
			subjectId: 12,
			deepLink: "/grades/subject/12",
		},
		{
			id: "notice:a2:2",
			type: "notice",
			accountId: "a2",
			accountName: "Bob Testowy",
			date: YESTERDAY,
			title: "Wywiadówka",
			detail: null,
			subjectId: null,
			deepLink: "/more/notices/notice/2",
		},
	],
	accounts: [
		{ id: "a1", firstName: "Ala", lastName: "Testowa", groupId: 8, status: "ok" },
		{ id: "a2", firstName: "Bob", lastName: "Testowy", groupId: 8, status: "expired" },
	],
});

function renderFeed() {
	return render(
		<QueryClientProvider
			client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
		>
			<FeedScreen onSwitchAccount={switchAccountMock} />
		</QueryClientProvider>,
	);
}

beforeEach(() => {
	storage.clear();
	navigateMock.mockReset();
	refreshAccountMock.mockReset();
	logoutMock.mockReset();
	switchAccountMock.mockReset();
	apiFetchMock.mockReset();
	apiFetchMock.mockImplementation(() => Promise.resolve(FEED()));
});

describe("FeedScreen", () => {
	it("renders chronological sections with day headers and account labels", async () => {
		renderFeed();
		await waitFor(() => expect(screen.getByText("Matematyka: 5")).toBeTruthy());
		expect(screen.getByText("Dziś")).toBeTruthy();
		expect(screen.getByText("Wczoraj")).toBeTruthy();
		expect(screen.getByText("Wywiadówka")).toBeTruthy();
		expect(screen.getByText("Ala Testowa")).toBeTruthy();
		expect(screen.getByText("Bob Testowy")).toBeTruthy();
		// The type surfaces as the row's accessible name (icon + color visually).
		expect(screen.getByRole("button", { name: "Ocena: Matematyka: 5" })).toBeTruthy();
		expect(screen.getByRole("button", { name: "Ogłoszenie: Wywiadówka" })).toBeTruthy();
	});

	it("fetches all accounts when no custom selection is stored", async () => {
		renderFeed();
		await waitFor(() => expect(apiFetchMock).toHaveBeenCalledWith("/api/feed"));
	});

	it("switches the scope to a custom selection and persists it", async () => {
		renderFeed();
		await waitFor(() => expect(screen.getByText("Bob")).toBeTruthy());
		fireEvent.click(screen.getByText("Bob"));
		await waitFor(() => expect(apiFetchMock).toHaveBeenCalledWith("/api/feed?accounts=a2"));
		expect(JSON.parse(localStorage.getItem("aplaus.feedAccounts") ?? "null")).toEqual(["a2"]);
		expect(screen.getByText("Wszystkie").getAttribute("aria-pressed")).toBe("false");
	});

	it("returns to all accounts and clears the persisted selection", async () => {
		localStorage.setItem("aplaus.feedAccounts", JSON.stringify(["a2"]));
		renderFeed();
		await waitFor(() => expect(apiFetchMock).toHaveBeenCalledWith("/api/feed?accounts=a2"));
		fireEvent.click(screen.getByText("Wszystkie"));
		await waitFor(() => expect(apiFetchMock).toHaveBeenCalledWith("/api/feed"));
		expect(localStorage.getItem("aplaus.feedAccounts")).toBeNull();
	});

	it("ignores a persisted selection whose accounts left the device", async () => {
		localStorage.setItem("aplaus.feedAccounts", JSON.stringify(["a9"]));
		renderFeed();
		await waitFor(() => expect(apiFetchMock).toHaveBeenCalledWith("/api/feed"));
	});

	it("shows the expired-session notice for expired accounts", async () => {
		renderFeed();
		await waitFor(() => expect(screen.getByText("Matematyka: 5")).toBeTruthy());
		expect(screen.getByText(/Sesja Librusa wygasła dla: Bob/)).toBeTruthy();
		expect(screen.getByText("Odśwież sesje (1)")).toBeTruthy();
	});

	it("force-refreshes expired sessions from the banner", async () => {
		refreshAccountMock.mockResolvedValue(undefined);
		renderFeed();
		await waitFor(() => expect(screen.getByText("Matematyka: 5")).toBeTruthy());
		fireEvent.click(screen.getByText("Odśwież sesje (1)"));
		await waitFor(() => expect(refreshAccountMock).toHaveBeenCalledWith("a2"));
		expect(await screen.findByText("Odświeżono 1 — wpisy wracają.")).toBeTruthy();
	});

	it("counts failed refreshes when re-login is refused", async () => {
		refreshAccountMock.mockRejectedValue(new Error("refused"));
		renderFeed();
		await waitFor(() => expect(screen.getByText("Matematyka: 5")).toBeTruthy());
		fireEvent.click(screen.getByText("Odśwież sesje (1)"));
		expect(await screen.findByText("Odświeżono 0, nie udało się 1.")).toBeTruthy();
	});

	it("opens a row's exact deep link on tap", async () => {
		renderFeed();
		await waitFor(() => expect(screen.getByText("Matematyka: 5")).toBeTruthy());
		fireEvent.click(screen.getByText("Matematyka: 5"));
		expect(navigateMock).toHaveBeenCalledWith("/grades/subject/12");
		fireEvent.click(screen.getByText("Wywiadówka"));
		expect(navigateMock).toHaveBeenCalledWith("/more/notices/notice/2");
	});

	it("the corner icons open the switcher and log out", async () => {
		renderFeed();
		await waitFor(() => expect(screen.getByText("Matematyka: 5")).toBeTruthy());
		fireEvent.click(screen.getByRole("button", { name: "Przełącz konto" }));
		expect(switchAccountMock).toHaveBeenCalledTimes(1);
		fireEvent.click(screen.getByRole("button", { name: "Wyloguj" }));
		expect(logoutMock).toHaveBeenCalledTimes(1);
	});

	it("lazy-loads the next page when the sentinel scrolls into view", async () => {
		const items = Array.from({ length: 45 }, (_, i) => ({
			id: `grade:a1:${i + 1}`,
			type: "grade",
			accountId: "a1",
			accountName: "Ala Testowa",
			date: TODAY,
			title: `Ocena nr ${i + 1}`,
			detail: null,
			deepLink: "/grades",
		}));
		apiFetchMock.mockImplementation(() => Promise.resolve({ items, accounts: FEED().accounts }));
		const { container } = renderFeed();
		await waitFor(() => expect(screen.getByText("Ocena nr 20")).toBeTruthy());
		// The first page only: 20 rows, the sentinel armed below the list.
		expect(screen.queryByText("Ocena nr 21")).toBeNull();
		expect(container.querySelectorAll('[data-testid="feed-list"] li')).toHaveLength(20);

		await act(async () => {
			ioCallback?.([{ isIntersecting: true }]);
		});
		await waitFor(() => expect(screen.getByText("Ocena nr 40")).toBeTruthy());
		expect(container.querySelectorAll('[data-testid="feed-list"] li')).toHaveLength(40);

		await act(async () => {
			ioCallback?.([{ isIntersecting: true }]);
		});
		await waitFor(() => expect(screen.getByText("Ocena nr 45")).toBeTruthy());
		expect(container.querySelectorAll('[data-testid="feed-list"] li')).toHaveLength(45);
		// The feed is exhausted: the end note replaces the sentinel.
		expect(screen.getByTestId("feed-end")).toBeTruthy();
		expect(screen.queryByText("Ocena nr 46")).toBeNull();
	});
});
