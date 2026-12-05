import { stripVTControlCharacters } from "node:util";

export function trackStepProgress(
  name: string,
  emit: (line: string) => void,
  now: () => number = Date.now,
) {
  const started = now();
  let lastOutput = started;
  let pending = "";
  let total = 0;
  let completed = 0;
  return {
    tests() {
      return total ? { completed, total } : null;
    },
    output(text: string) {
      lastOutput = now();
      pending = stripVTControlCharacters(pending + text);
      const lines = pending.split(/\r?\n/);
      pending = lines.pop() ?? "";
      for (const line of lines) {
        const running = /Running (\d+) tests? using/.exec(line);
        if (running) {
          total = Number(running[1]);
          emit(`[${name}] ${line.trim()}`);
        }
        if (/^\s*(?:[✓✘×√-]|ok|x)\s+\d+\s+\[/.test(line)) {
          completed++;
          emit(`[${name}] ${completed}/${total || "?"} finished: ${line.trim()}`);
        }
      }
      pending = pending.slice(-2000);
    },
    heartbeat() {
      const elapsed = Math.floor((now() - started) / 1000);
      const silent = Math.floor((now() - lastOutput) / 1000);
      emit(
        `[${name}] running ${elapsed}s${total ? `; ${completed}/${total} tests finished` : ""}; last output ${silent}s ago${silent >= 120 ? "; no recent output, inspect the log before restarting" : ""}`,
      );
    },
  };
}
