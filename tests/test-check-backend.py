#!/usr/bin/env python3
"""知识点检验后端回归（不联网、不依赖 Key）。

用 importlib 加载桌面版 app.py，mock 掉 read_ai_config 与 _ai_request，验证：
  1. 四个高数相关 prompt 都拼上了 MATH_TEX_SPEC 且旧「不要用 LaTeX」冲突语已清除
  2. AI_CHECK_SYSTEM 要求概念判断 + 计算/初值应用各 1 道、选项化、含公式规范
  3. check_questions：空输入拒绝、字段清洗（answer 必须在选项里 / 至少 2 选项 / 最多 2 道 /
     answer 转大写 / 非法 kind 按顺序降级）、无有效题报错、请求带上 kp/subject/context

跑法：python3 tests/test-check-backend.py
"""
import importlib.util
import os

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

    print("=== 1. 公式规范已接入四个高数 prompt ===")
    spec = m.MATH_TEX_SPEC
    chk("$...$" in spec and "$$...$$" in spec, "MATH_TEX_SPEC 含行内与独立公式")
    chk("\\frac{分子}{分母}" in spec, "含 \\frac{分子}{分母}", repr(spec[:80]))
    chk("禁止写斜杠" in spec, "明确禁止斜杠 a/b")
    chk("\\frac{\\pi}{2}" in spec, "积分上限示例写成 \\frac{\\pi}{2}")
    chk("\\int_{下限}^{上限}" in spec, "含积分限写法")
    chk("\\sqrt{...}" in spec and "\\cdot" in spec, "含 \\sqrt 与 \\cdot")
    chk("反斜杠必须双写" in spec, "提示 JSON 反斜杠必须双写")
    for name in ("AI_SYSTEM", "AI_SOLVE_SYSTEM", "AI_ASK_SYSTEM", "AI_SOLUTION_SYSTEM"):
        s = getattr(m, name)
        chk("\\frac{分子}{分母}" in s, name + " 含公式规范")
        chk("不要用 LaTeX" not in s and "普通文本" not in s, name + " 旧的普通文本/不要用 LaTeX 已清除", s[-200:])

    print("\n=== 2. AI_CHECK_SYSTEM 约束 ===")
    cs = m.AI_CHECK_SYSTEM
    chk("kind=concept" in cs and "kind=calc" in cs, "要求概念判断 + 计算应用")
    chk("一共 2 道" in cs, "限定 2 道")
    chk("不能照抄刚讲的原题" in cs, "禁止照抄原题")
    chk("answer 只能是 options 里的键" in cs, "答案必须对应选项")
    chk("\\frac{分子}{分母}" in cs, "检验题也遵守公式规范")

    print("\n=== 3. 空输入拒绝 ===")
    try:
        m.check_questions({})
        chk(False, "空输入应报错")
    except ValueError as e:
        chk("知识点" in str(e), "报出可读错误", str(e))

    print("\n=== 4. 字段清洗 ===")
    m._ai_request = lambda msgs, model, cfg: {
        "items": [
            {"kind": "concept", "q": "定积分是面积吗？", "options": {"A": "是", "B": "不是"},
             "answer": "b", "why": "可能是负的"},
            {"kind": "瞎写", "q": "∫_0^1 x dx = ?", "options": {"A": "1/2", "B": "1", "C": "2"},
             "answer": "A", "why": "x 的原函数是 x^2/2"},
            {"kind": "calc", "q": "第三道应被丢弃", "options": {"A": "x", "B": "y"}, "answer": "A", "why": ""},
        ]
    }
    r = m.check_questions({"kp": "定积分", "subject": "高等数学", "context": "定积分是带符号面积"})
    items = r["items"]
    chk(len(items) == 2, "最多保留 2 道", len(items))
    chk(items[0]["answer"] == "B", "answer 转大写", items[0]["answer"])
    chk(items[0]["kind"] == "concept", "第一道 kind 保留 concept")
    chk(items[1]["kind"] == "calc" or items[1]["kind"] == "concept", "非法 kind 被降级而不是原样透传", items[1]["kind"])
    chk(items[1]["q"].startswith("∫_0^1"), "第二道题干保留")

    print("\n=== 5. answer 不在选项里 / 选项不足 → 丢弃 ===")
    m._ai_request = lambda msgs, model, cfg: {
        "items": [
            {"kind": "concept", "q": "坏题：答案不在选项", "options": {"A": "是", "B": "否"}, "answer": "C", "why": ""},
            {"kind": "concept", "q": "坏题：只有 1 个选项", "options": {"A": "唯一"}, "answer": "A", "why": ""},
            {"kind": "calc", "q": "好题", "options": {"A": "1", "B": "2"}, "answer": "B", "why": "解析"},
        ]
    }
    r = m.check_questions({"kp": "x"})
    chk(len(r["items"]) == 1, "只保留可判分的那道", len(r["items"]))
    chk(r["items"][0]["q"] == "好题", "保留的是好题")
    chk(r["items"][0]["kind"] == "calc", "合法 kind=calc 原样保留", r["items"][0]["kind"])

    print("\n=== 6. 没有有效题 → 报错而不是返回空 ===")
    m._ai_request = lambda msgs, model, cfg: {"items": []}
    try:
        m.check_questions({"kp": "x"})
        chk(False, "空题应报错")
    except ValueError as e:
        chk("检验题" in str(e), "报了可读错误", str(e))

    print("\n=== 7. 请求里带上 kp / subject / context ===")
    seen = {}

    def cap(msgs, model, cfg):
        seen["sys"] = msgs[0]["content"]
        seen["user"] = msgs[-1]["content"]
        return {"items": [{"kind": "concept", "q": "q", "options": {"A": "对", "B": "错"}, "answer": "A", "why": "w"}]}

    m._ai_request = cap
    m.check_questions({"kp": "定积分", "subject": "高等数学", "context": "定积分是带符号面积"})
    chk("定积分" in seen["user"], "user 带知识点")
    chk("高等数学" in seen["user"], "user 带学科")
    chk("定积分是带符号面积" in seen["user"], "user 带刚讲内容")
    chk(seen["sys"] == m.AI_CHECK_SYSTEM, "system 用 AI_CHECK_SYSTEM")

    print("\n" + ("✓ 全部通过（%d 项）" % ok if fail == 0 else "✗ 有 %d 项失败（通过 %d）" % (fail, ok)))
    return 0 if fail == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
