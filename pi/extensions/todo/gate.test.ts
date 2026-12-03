import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { blockReason, shouldRemind } from "./gate.ts";
import type { Todo } from "./state.ts";

const none: Todo[] = [];
const active: Todo[] = [{ content: "a", status: "in_progress" }];
const readOnly = async (command: string) => command.startsWith("rg ");

describe("blockReason", () => {
	it("blocks edit and write when items are open but none is in_progress", async () => {
		assert.match((await blockReason([{ content: "a", status: "pending" }], "write", {}, readOnly)) ?? "", /todo/);
	});

	it("does not block with an empty or closed list", async () => {
		assert.equal(await blockReason(none, "edit", {}, readOnly), undefined);
		assert.equal(await blockReason([{ content: "a", status: "completed" }], "edit", {}, readOnly), undefined);
	});

	it("lets edit and write pass with an in_progress item", async () => {
		assert.equal(await blockReason(active, "edit", {}, readOnly), undefined);
	});

	it("blocks a writing bash command but not a read-only one", async () => {
		const pending: Todo[] = [{ content: "a", status: "pending" }];
		assert.match((await blockReason(pending, "bash", { command: "sed -i s/a/b/ f" }, readOnly)) ?? "", /todo/);
		assert.equal(await blockReason(pending, "bash", { command: "rg foo" }, readOnly), undefined);
	});

	it("never blocks other tools", async () => {
		assert.equal(await blockReason(none, "read", {}, readOnly), undefined);
		assert.equal(await blockReason(none, "todo", {}, readOnly), undefined);
	});
});

describe("shouldRemind", () => {
	const open: Todo[] = [{ content: "a", status: "pending" }];

	it("waits for 10 turns without a todo call", () => {
		assert.equal(shouldRemind(open, 9), false);
		assert.equal(shouldRemind(open, 10), true);
	});

	it("stays quiet with no open items", () => {
		assert.equal(shouldRemind([{ content: "a", status: "completed" }], 9), false);
		assert.equal(shouldRemind([], 9), false);
	});
});
