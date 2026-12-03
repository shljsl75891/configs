import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { describe, it } from "node:test";
import { findPiRoot } from "./pi-root.ts";

describe("findPiRoot", () => {
	// `pi` on PATH is a wrapper script, so use the real CLI entry from the installed package.
	const cli = path.join(import.meta.dirname, "node_modules/@earendil-works/pi-coding-agent/dist/cli.js");

	it(
		"finds the package root that holds the clipboard internals",
		{ skip: fs.existsSync(cli) ? false : "pi package not installed" },
		() => {
			const root = findPiRoot(cli);
			assert.ok(root, "expected a root");
			assert.ok(fs.existsSync(path.join(root, "dist/utils/clipboard-image.js")));
			assert.ok(fs.existsSync(path.join(root, "dist/utils/clipboard.js")));
		},
	);

	it("gives up on a path that is nowhere near pi", () => {
		assert.equal(findPiRoot("/usr/bin/env"), null);
	});
});
