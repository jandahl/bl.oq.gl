import test from "node:test";
import assert from "node:assert/strict";
import { analyseWithGiellaLT, formatGiellaLTCorroboration } from "../../docs/giellalt.js";

test("analyseWithGiellaLT: posts text and returns parsed JSON on 200", async () => {
	let calledWith = null;
	const mockFetch = async (url, init) => {
		calledWith = { url, init };
		return {
			ok: true,
			json: async () => ({
				tier: "anon",
				results: [{ word: "nerivoq", analyses: [{ analysis: "neri+Gram/IV+V+Ind+3Sg", weight: "0" }] }],
			}),
		};
	};

	const res = await analyseWithGiellaLT(" nerivoq ", { fetchFn: mockFetch, url: "https://example.test/analyse" });
	assert.equal(calledWith.url, "https://example.test/analyse");
	assert.equal(calledWith.init.method, "POST");
	assert.equal(calledWith.init.body, JSON.stringify({ text: "nerivoq" }));
	assert.equal(res.results.length, 1);
	assert.equal(res.results[0].word, "nerivoq");
});

test("analyseWithGiellaLT: returns null on empty input, non-OK response, or fetch error", async () => {
	assert.equal(await analyseWithGiellaLT("   ", { fetchFn: async () => ({ ok: true }) }), null);
	assert.equal(await analyseWithGiellaLT("nerivoq", { fetchFn: async () => ({ ok: false, status: 429 }) }), null);
	assert.equal(await analyseWithGiellaLT("nerivoq", {
		fetchFn: async () => {
			throw new Error("network down");
		},
	}), null);
});

test("formatGiellaLTCorroboration: deduplicates analyses and counts readings", () => {
	const formatted = formatGiellaLTCorroboration({
		results: [
			{
				word: "nerivoq",
				analyses: [
					{ analysis: "neri+Gram/IV+V+Ind+3Sg" },
					{ analysis: "neri+Gram/IV+V+Ind+3Sg" },
					{ analysis: "neri+Gram/HV+V+Ind+3Sg" },
				],
			},
		],
	});
	assert.deepEqual(formatted, {
		wordCount: 1,
		readingCount: 2,
		entries: [
			{
				word: "nerivoq",
				analyses: ["neri+Gram/IV+V+Ind+3Sg", "neri+Gram/HV+V+Ind+3Sg"],
			},
		],
	});
	assert.equal(formatGiellaLTCorroboration({ results: [] }), null);
	assert.equal(formatGiellaLTCorroboration(null), null);
});
