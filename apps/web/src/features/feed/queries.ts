import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import type { FeedScope, FeedView } from "./vm";

/** Path of the scope: all accounts, or the explicit comma-joined subset. */
function feedPathOf(scope: FeedScope): string {
	if (scope.kind === "all") return "/api/feed";
	return `/api/feed?accounts=${encodeURIComponent(scope.ids.join(","))}`;
}

export function useFeed(scope: FeedScope) {
	return useQuery({
		queryKey: ["feed", scope.kind === "all" ? "all" : scope.ids.join(",")],
		queryFn: () => apiFetch<FeedView>(feedPathOf(scope)),
	});
}
