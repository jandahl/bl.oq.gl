export const GIELLALT_ANALYSE_URL = "https://giellalt.oq.gl/v1/analyse";

/**
 * Query the independent GiellaLT morphological analyzer for corroboration.
 * Never throws: returns null on empty input, abort, network error, or non-OK response.
 *
 * @param {string} text
 * @param {{ fetchFn?: typeof fetch, url?: string, signal?: AbortSignal }} [options]
 * @returns {Promise<{ tier?: string, results: Array<{ word: string, analyses: Array<{ analysis: string, weight?: string }> }> } | null>}
 */
export async function analyseWithGiellaLT(
	text,
	{
		fetchFn = globalThis.fetch,
		url = globalThis.__BLOQ_GIELLALT_URL__ ?? GIELLALT_ANALYSE_URL,
		signal,
	} = {},
) {
	const trimmed = typeof text === "string" ? text.trim() : "";
	if (!trimmed || !url || typeof fetchFn !== "function") return null;

	try {
		const res = await fetchFn(url, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ text: trimmed }),
			signal,
		});
		if (!res || !res.ok) return null;
		const data = await res.json();
		if (!data || !Array.isArray(data.results)) return null;
		return data;
	} catch {
		return null;
	}
}

/**
 * Format GiellaLT results into a concise, read-only corroboration structure.
 *
 * @param {{ tier?: string, results?: Array<{ word?: string, analyses?: Array<{ analysis?: string, weight?: string }> }> } | null} data
 * @returns {{ wordCount: number, readingCount: number, entries: Array<{ word: string, analyses: string[] }> } | null}
 */
export function formatGiellaLTCorroboration(data) {
	if (!data || !Array.isArray(data.results) || data.results.length === 0) {
		return null;
	}
	const entries = [];
	let readingCount = 0;
	for (const item of data.results) {
		const word = typeof item?.word === "string" ? item.word : "";
		if (!word) continue;
		const seen = new Set();
		const analyses = [];
		for (const a of Array.isArray(item.analyses) ? item.analyses : []) {
			const text = typeof a?.analysis === "string" ? a.analysis.trim() : "";
			if (text && !seen.has(text)) {
				seen.add(text);
				analyses.push(text);
			}
		}
		readingCount += analyses.length;
		entries.push({ word, analyses });
	}
	if (entries.length === 0) return null;
	return {
		wordCount: entries.length,
		readingCount,
		entries,
	};
}
