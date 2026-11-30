#!/usr/bin/env python3
"""dev-lifecycle-wecom 本地台账：requirement_key -> record_id 映射。

纯标准库、只读写本地 JSON，不联网。用于在无「获取成员文档内容」读授权时
支撑 upsert（先查台账拿 record_id 再 update，查不到则 add 后回写）。
已授权读时应以 smartsheet_get_records 校准并回写本台账。

用法:
  ledger.py get <key>            # 输出 record_id 或空
  ledger.py put <key> <record_id>
  ledger.py remove <key>
  ledger.py list                 # 输出全部 JSON
"""
import argparse
import json
import os
import pathlib
import sys

DEFAULT_PATH = pathlib.Path.home() / ".citybox-dev" / "lifecycle-ledger.json"


def load(path):
    if path.exists():
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            return {}
    return {}


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, path)


def main():
    ap = argparse.ArgumentParser(description="lifecycle ledger")
    ap.add_argument("cmd", choices=["get", "put", "remove", "list"])
    ap.add_argument("key", nargs="?")
    ap.add_argument("record_id", nargs="?")
    ap.add_argument("--path", type=pathlib.Path, default=DEFAULT_PATH)
    a = ap.parse_args()
    data = load(a.path)
    if a.cmd == "get":
        print(data.get(a.key, ""))
    elif a.cmd == "put":
        if not a.key or not a.record_id:
            sys.exit("put requires <key> <record_id>")
        data[a.key] = a.record_id
        save(a.path, data)
        print(a.record_id)
    elif a.cmd == "remove":
        data.pop(a.key, None)
        save(a.path, data)
    elif a.cmd == "list":
        print(json.dumps(data, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()