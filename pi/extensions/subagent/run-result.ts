/**
 * Maps a wait outcome to the final RunResult returned to the subagent tool's
 * caller. Extracted so it is testable without tmux or pi's extension runtime:
 * all imports here are type-only except `windowHint`, which is a pure string
 * formatter with no runtime dependency of its own.
 */
import type { AgentConfig } from "./agents.ts";
import type { SubagentResult } from "./result.ts";
import { windowHint } from "./tmux.ts";
import type { WaitOutcome } from "./wait.ts";

/**
 * RunResult extends the wire type: output, usage, stopReason, errorMessage are inherited.
 * Two extra status values (timeout, aborted) cover outcomes that never reach the child.
 */
export interface RunResult extends Omit<SubagentResult, "status"> {
	agent: string;
	agentSource: AgentConfig["source"] | "unknown";
	task: string;
	windowId?: string;
	status: SubagentResult["status"] | "timeout" | "aborted" | "backgrounded";
}

/**
 * Maps a wait outcome to a RunResult. The caller handles the window-close side
 * effect (`killTmuxWindow`, for `aborted` and a successful result) and the
 * `finally` block (`rm tmpDir`).
 */
export function toRunResult(
	outcome: WaitOutcome,
	base: { agent: string; agentSource: RunResult["agentSource"]; task: string; windowId: string },
	ctx: { resultFile: string; timeoutMs: number; lateReport?: boolean },
): RunResult {
	switch (outcome.kind) {
		case "aborted":
			return { ...base, status: "aborted", output: "", errorMessage: "Aborted." };

		case "windowGone": {
			// Omit windowId: the window is provably dead and the hint would mislead.
			const { windowId: _dead, ...withoutWindow } = base;
			return {
				...withoutWindow,
				status: "error",
				output: "",
				errorMessage: "Subagent exited without writing a result (its tmux window closed). Likely a startup failure - check the agent's model and tools, and that `pi` is on PATH.",
			};
		}

		case "corrupt":
			return { ...base, status: "error", output: "", errorMessage: `Unreadable result file ${ctx.resultFile}: ${outcome.detail}.` };

		case "timeout":
			return { ...base, status: "timeout", output: "", errorMessage: `Timed out: no activity for ${ctx.timeoutMs}ms (or the hard cap was hit). The window may still be running; check it.${ctx.lateReport ? " Its report arrives later as a follow-up message." : ""}` };

		case "result": {
			const { status, output, usage, provider, model, stopReason, errorMessage } = outcome.result;
			if (status === "ok") {
				// The orchestrator closes the window on success; a hint pointing at it would mislead.
				const { windowId: _closed, ...withoutWindow } = base;
				return { ...withoutWindow, status, output, usage, provider, model, stopReason };
			}
			return { ...base, status, output, usage, provider, model, stopReason, errorMessage: errorMessage ?? "Agent failed." };
		}
	}
}

export function formatResult(r: RunResult): string {
	if (r.status === "backgrounded") return `[${r.agent}] backgrounded\n\nStill running in the background. Its result arrives later as a follow-up message.`;
	const body = r.status === "ok" ? r.output : (r.errorMessage ?? r.output);
	const sourceTag = r.agentSource === "project" ? " (project)" : "";
	const hint = r.windowId && r.status !== "aborted" ? `\n\n${windowHint(r.windowId)}` : "";
	return `[${r.agent}${sourceTag}] ${r.status}\n\n${body}${hint}`;
}
