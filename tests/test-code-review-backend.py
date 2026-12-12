#!/usr/bin/env python3
"""C 语言代码点评后端回归（不联网、不依赖 Key）。

用 importlib 加载桌面版 app.py，mock 掉 read_ai_config 与 _ai_request，
验证 code_review 的参数解析、字段白名单、截断与错误分支。

跑法：python3 tests/test-code-review-backend.py
（不接入 npm test：Windows 上 python 命令名不统一，可能让整条流水线挂掉）
"""
import importlib.util
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(ROOT, "..", "_desktop", "app.py")

ok = fail = 0


def chk(cond, label, extra=None):
    global ok, fail
    if cond:
        ok += 1
        print("  ✓", label)
    else:
        fail += 1
        print("  ✗", label, "→", extra)


def load():
    spec = importlib.util.spec_from_file_location("appmod", APP)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    m.read_ai_config = lambda: {"model": "test", "baseUrl": "x", "key": "k"}
    return m


def main():
    if not os.path.exists(APP):
        print("找不到 app.py：", APP)
        return 1
    m = load()

    print("=== 1. 空输入拒绝 ===")
    try:
        m.code_review({"task": "t"})
        chk(False, "空输入应报错")
    except ValueError as e:
        chk("思路" in str(e) or "代码" in str(e), "空输入报出可读错误", str(e))

    print("\n=== 2. 字段清洗 ===")
    m._ai_request = lambda msgs, model, cfg: {
        "understood": "读入n输出素数",
        "issue": {"line": "8", "code": "for(i=2;i<n;i++)", "kind": "瞎写",
                  "what": "上界写成 i<n", "why": "n本身是素数时进不来", "ask": "n=7 时呢？"},
        "next": "只改这一处",
        "confidence": "VERY-HIGH",
    }
    r = m.code_review({"task": "输出素数", "idea": "两层循环", "code": "int main(){}", "symptom": "输出0个"})
    chk(r["issue"]["line"] == 8, "行号转成整数", r["issue"]["line"])
    chk(r["issue"]["kind"] == "", "非法 kind 被清空", r["issue"]["kind"])
    chk(r["confidence"] == "medium", "非法 confidence 回落 medium", r["confidence"])
    chk(r["issue"]["ask"] == "n=7 时呢？", "反问保留")

    print("\n=== 3. 合法值透传 ===")
    m._ai_request = lambda msgs, model, cfg: {
        "understood": "x",
        "issue": {"line": 3, "code": "c", "kind": "boundary", "what": "w", "why": "y", "ask": "a"},
        "next": "n", "confidence": "low",
    }
    r2 = m.code_review({"code": "x"})
    chk(r2["issue"]["kind"] == "boundary", "合法 kind 保留")
    chk(r2["confidence"] == "low", "low 保留")

    print("\n=== 4. 模型返回空 → 报错而非空卡 ===")
    m._ai_request = lambda msgs, model, cfg: {}
    try:
        m.code_review({"idea": "x"})
        chk(False, "空返回应报错")
    except ValueError as e:
        chk(True, "空返回报了错", str(e))

    print("\n=== 5. 超长代码截断 ===")
    seen = {}

    def cap(msgs, model, cfg):
        seen["user"] = msgs[-1]["content"]
        return {"understood": "x", "issue": {"line": 0, "code": "", "kind": "", "what": "w", "why": "y", "ask": "a"},
                "next": "", "confidence": "high"}

    m._ai_request = cap
    m.code_review({"idea": "i", "code": "A" * 9000})
    chk("已截断" in seen["user"], "超长代码带截断标记")
    chk(len(seen["user"]) < 7000, "送入内容长度受控", len(seen["user"]))

    print("\n=== 6. prompt 带上三样输入 ===")
    seen2 = {}

    def cap2(msgs, model, cfg):
        seen2["sys"] = msgs[0]["content"]
        seen2["user"] = msgs[-1]["content"]
        return {"understood": "x", "issue": {"line": 0, "code": "", "kind": "", "what": "w", "why": "y", "ask": "a"},
                "next": "", "confidence": "high"}

    m._ai_request = cap2
    m.code_review({"task": "输出素数", "idea": "外层2到n", "code": "int x;", "symptom": "输出0个"})
    chk("输出素数" in seen2["user"], "题目带上")
    chk("外层2到n" in seen2["user"], "思路带上")
    chk("输出0个" in seen2["user"], "运行现象带上")
    chk("严禁输出完整" in seen2["sys"], "system prompt 含禁止代写硬约束")

    print("\n" + ("✓ 全部通过（%d 项）" % ok if fail == 0 else "✗ 有 %d 项失败" % fail))
    return 0 if fail == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
