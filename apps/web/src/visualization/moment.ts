import { parseCommand } from "@devvisual/simulation-core";
import type { Moment } from "./tool-module";

/** Words of a command that ran without changing state. */
export function readOnlyCommand(moment: Moment<unknown>): readonly string[] {
  const parsed = moment.run && parseCommand(moment.run.command);
  return parsed?.ok ? [parsed.command.name, ...parsed.command.args] : [];
}

/** Falls back to the result of the command when no event explains the step. */
export function narrateRun(moment: Moment<unknown>, initial: string): string {
  const { run } = moment;
  if (!run) return initial;
  if (run.result.status === "failed")
    return `${run.result.error.message} Trạng thái giữ nguyên.`;
  return "Lệnh này chỉ đọc trạng thái nên sơ đồ không đổi. Xem kết quả trong phiên lệnh.";
}
