"""Snapshot one MausBot thread and export it with the existing factory tools."""

import argparse
import collections
import datetime
import hashlib
import json
import pathlib
import sqlite3
import subprocess
import tempfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--repo", type=pathlib.Path, required=True)
parser.add_argument("--data", type=pathlib.Path, required=True)
parser.add_argument("--out", type=pathlib.Path, required=True)
parser.add_argument("--thread", required=True)
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=False)
captured = datetime.datetime.now(datetime.timezone.utc).isoformat()

with tempfile.TemporaryDirectory(prefix="fanplay-v03-source-") as scratch:
    source = pathlib.Path(scratch)
    with sqlite3.connect(
        (args.data / "messages.db").as_uri() + "?mode=ro", uri=True
    ) as db:
        db.row_factory = sqlite3.Row
        rows = list(db.execute(
            "SELECT * FROM messages WHERE thread_id = ? ORDER BY at, id",
            (args.thread,),
        ))
    counts = collections.Counter((row["role"], row["kind"]) for row in rows)
    errors = 0
    with (source / "chat-source.jsonl").open("w", encoding="utf-8") as chat:
        for row in rows:
            item = json.loads(row["json"])
            if row["kind"] == "digest":
                continue
            normalized = {
                "thread_id": args.thread,
                "at": row["at"],
                "sender": "Người" if row["role"] == "user" else
                item.get("from", {}).get("name", "Bot"),
                "kind": row["kind"],
                "text": row["text"] or item.get("text", ""),
            }
            if row["kind"] == "activity":
                tool = item.get("tool", {})
                raw_input = tool.get("input", {})
                if isinstance(raw_input, str):
                    try:
                        raw_input = json.loads(raw_input)
                    except ValueError:
                        raw_input = {}
                if not isinstance(raw_input, dict):
                    raw_input = {}
                normalized["command"] = (
                    raw_input.get("command") or raw_input.get("cmd")
                    or tool.get("name") or tool.get("summary") or "activity"
                )
                if tool.get("ok") is False:
                    errors += 1
                    output = tool.get("output") or tool.get("summary") or "tool failed"
                    normalized["error"] = str(output).splitlines()[0]
            chat.write(json.dumps(normalized, ensure_ascii=False) + "\n")

    for subdir in ["usage", "usage/spans"]:
        target = source / subdir
        target.mkdir(parents=True, exist_ok=True)
        for original in sorted((args.data / subdir).glob("*.jsonl")):
            with original.open(encoding="utf-8") as stream:
                matches = [json.loads(line) for line in stream if line.strip()]
            matches = [item for item in matches if item.get("threadId") == args.thread]
            if matches:
                (target / original.name).write_text(
                    "".join(json.dumps(item, ensure_ascii=False) + "\n" for item in matches),
                    encoding="utf-8",
                )

    result = subprocess.run([
        "node", "tools/factory/src/cli.ts", "export-log", "paper-kite",
        "--thread", args.thread, "--mausbot-dir", str(source),
        "--chat", str(source / "chat-source.jsonl"),
        "--out-dir", str(args.out), "--json",
    ], cwd=args.repo, capture_output=True, text=True, check=True)
    exported = json.loads(result.stdout)
    exported.pop("outDir", None)
    exported.pop("filesWritten", None)

metadata = {
    "capturedAt": captured,
    "threadId": args.thread,
    "factoryCommit": subprocess.check_output(
        ["git", "rev-parse", "HEAD"], cwd=args.repo, text=True
    ).strip(),
    "firstMessageAt": datetime.datetime.fromtimestamp(
        rows[0]["at"] / 1000, datetime.timezone.utc
    ).isoformat(),
    "lastMessageAt": datetime.datetime.fromtimestamp(
        rows[-1]["at"] / 1000, datetime.timezone.utc
    ).isoformat(),
    "sourceCounts": {f"{role}/{kind}": n for (role, kind), n in sorted(counts.items())},
    "failedActivities": errors,
    "export": exported,
    "sha256": {
        file.name: hashlib.sha256(file.read_bytes()).hexdigest()
        for file in sorted(args.out.iterdir()) if file.is_file()
    },
}
(args.out / "export-metadata.json").write_text(
    json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
print(json.dumps(metadata, ensure_ascii=False))
