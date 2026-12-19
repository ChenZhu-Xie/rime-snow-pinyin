import { benchmark } from "./text-bench";

// Serialize cold builds and bound memory while the HTTP thread remains responsive.
let pending = Promise.resolve();
self.onmessage = ({ data: { id, input } }) => {
	pending = pending.then(async () => {
		try {
			const result = await benchmark(
				input.text,
				input.schemes,
				input.summary === true,
			);
			self.postMessage({ id, status: 200, body: JSON.stringify(result) });
		} catch (e) {
			self.postMessage({
				id,
				status: 400,
				body: JSON.stringify({
					error: e instanceof Error ? e.message : "评测失败",
				}),
			});
		}
	});
};
