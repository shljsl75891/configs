/**
 * Todo list the agent keeps for tasks with 3 or more steps or any file change. The `todo` tool replaces the whole list.
 * Code enforces it: with open items, file changes need an in_progress item, a run cannot end with open
 * items without one nudge, and a stale list is shown again. Subagents are exempt.
 * The list is saved in the tool results of the session branch.
 */
import { StringEnum } from "@earendil-works/pi-ai";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { Text } from "@earendil-works/pi-tui";
import { Type } from "typebox";
import { isReadOnlyBash } from "../permission/index.ts";
import { onPlanModeChange } from "../plan-mode/index.ts";
import { ENV } from "../subagent/protocol.ts";
import { blockReason, shouldRemind } from "./gate.ts";
import { checkTodos, formatTodos, openTodos, restoreTodos, STATUSES, TOOL_NAME, type Status, type Todo } from "./state.ts";

const ICONS: Record<Status, string> = { pending: "○", in_progress: "●", completed: "✓", cancelled: "✗" };
const countDone = (todos: readonly Todo[]): number => todos.length - openTodos(todos).length;

const REMIND_TYPE = "todo-reminder";
const FINISH_TYPE = "todo-finish";
const PLAN_DONE_TYPE = "todo-plan-approved";

const TodoParams = Type.Object({
	todos: Type.Array(
		Type.Object({
			content: Type.String({ description: "One short step" }),
			status: StringEnum(STATUSES),
		}),
		{ description: "The complete new list. It replaces the old list." },
	),
});

const DESCRIPTION =
	"Keep the todo list for the current task. Each call replaces the whole list. " +
	"Statuses: pending, in_progress, completed, cancelled. " +
	"Use this tool for tasks with 3 or more steps or any file change. Do not use it for questions or one-step reads. " +
	"Write the list before your first action. Set an item to in_progress before you start it. Keep only one item in_progress: if you send more, the last one stays and the others become pending. Keep the text of items stable. " +
	"Mark an item completed right after you finish it. Do not batch updates. Add new steps when you find them. " +
	"Before your final answer, call this tool to mark the last item completed, in the same response. Do not end your turn with pending or in_progress items, unless you wait for the user. Cancel items that you will not do. " +
	"Edit, write, and file-changing bash commands are blocked while items are open and none is in_progress.";

export default function todo(pi: ExtensionAPI): void {
	let todos: Todo[] = [];
	let turnsSinceUpdate = 0;
	let finishNudged = false;
	let planJustApproved = false;
	let planMode: boolean | undefined;
	const isSubagent = process.env[ENV.resultFile] !== undefined;

	const restore = (_event: unknown, ctx: ExtensionContext) => {
		todos = restoreTodos(ctx.sessionManager.getBranch());
	};

	pi.on("session_start", restore);
	pi.on("session_tree", restore);

	pi.registerTool({
		name: TOOL_NAME,
		label: "Todo",
		description: DESCRIPTION,
		parameters: TodoParams,
		promptSnippet: "Keep a todo list for tasks with 3 or more steps or any file change",
		promptGuidelines: [
			"Call the todo tool before your first action on a task with 3 or more steps or any file change. Keep it current: one in_progress item, mark items completed right away.",
		],
		executionMode: "sequential",

		renderCall(args, theme, context) {
			const list: readonly Todo[] = Array.isArray(args.todos) ? args.todos : [];
			const count = context.isError || list.length === 0 ? "" : theme.fg("muted", ` ${countDone(list)}/${list.length}`);
			return new Text(theme.fg("toolTitle", theme.bold("todo")) + count, 0, 0);
		},

		renderResult(result, { isPartial }, theme) {
			const list = (result.details as { todos?: Todo[] } | undefined)?.todos;
			if (isPartial) return new Text(theme.fg("muted", "Updating todos…"), 0, 0);
			if (!list) {
				const first = result.content[0];
				return new Text(first?.type === "text" ? first.text : "", 0, 0);
			}
			const line = ({ content, status }: Todo) => {
				const icon = ICONS[status];
				if (status === "completed") return `${theme.fg("success", icon)} ${theme.fg("dim", content)}`;
				if (status === "in_progress") return `${theme.fg("warning", icon)} ${theme.bold(content)}`;
				if (status === "cancelled") return `${theme.fg("dim", icon)} ${theme.fg("muted", theme.strikethrough(content))}`;
				return `${theme.fg("muted", icon)} ${theme.fg("muted", content)}`;
			};
			return new Text(list.length ? list.map(line).join("\n") : theme.fg("muted", "No todos"), 0, 0);
		},

		async execute(_toolCallId, params) {
			todos = checkTodos(params.todos);
			turnsSinceUpdate = 0;
			return { content: [{ type: "text", text: formatTodos(todos) }], details: { todos } };
		},
	});

	if (isSubagent) return;

	onPlanModeChange(pi, (enabled) => {
		planJustApproved = planMode && !enabled;
		planMode = enabled;
	});

	pi.on("tool_call", async (event, ctx) => {
		if (planMode) return undefined;
		const reason = await blockReason(todos, event.toolName, event.input as Record<string, unknown>, (command) => isReadOnlyBash(command, ctx));
		return reason ? { block: true, reason } : undefined;
	});

	pi.on("before_agent_start", () => {
		finishNudged = false;
		if (!planJustApproved) return undefined;
		planJustApproved = false;
		return {
			message: {
				customType: PLAN_DONE_TYPE,
				content: `Plan mode is off. Call the ${TOOL_NAME} tool now: turn the approved plan into a todo list. Then start the first step.`,
				display: false,
			},
		};
	});

	pi.on("turn_end", () => {
		turnsSinceUpdate++;
	});

	pi.on("context", (event) => {
		if (!shouldRemind(todos, turnsSinceUpdate)) return undefined;
		turnsSinceUpdate = 0;
		const content = `Todo reminder: you did not update the list for a while. Current list:\n${formatTodos(todos)}\nCall the ${TOOL_NAME} tool to update it.`;
		return { messages: [...event.messages, { role: "custom", customType: REMIND_TYPE, content, display: false, timestamp: Date.now() }] };
	});

	pi.on("agent_before_settle", (event) => {
		if (planMode || finishNudged || event.outcome !== "completed" || openTodos(todos).length === 0) return undefined;
		finishNudged = true;
		const content = `Open todos:\n${formatTodos(todos)}\nFinish them and update them with ${TOOL_NAME}, or say you wait for the user.`;
		return { entries: [{ type: "custom_message", customType: FINISH_TYPE, content, display: false }], continue: true };
	});
}
