#!/usr/bin/env python3
"""RAG 证据注入后端回归（不联网、不依赖 Key）。

用 importlib 加载桌面版 app.py，mock 掉 read_ai_config / _ai_request，
验证：
  1. clean_evidence：白名单类型、去 HTML、折叠空白、label/text 截断、最多 8 条、总长 ≤1500
  2. evidence_block：无依据返回空串；有依据拼出可引用依据段并带约束语
  3. 五个端点（remedy / check / ask / solution / similar）都把依据拼进 user prompt
  4. 不传 / 传脏 evidence 时行为与接入前一致（不注入、不报错）
  5. 证据段在任何情况下都不越过 1500 字，不把 HTML/脚本原样带进 prompt

跑法：python3 tests/test-rag-backend.py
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
    m._should_web_search = lambda q: False
    m._web_search = lambda q, n=3: []
    return m


def ev_pack(items=None, text=None):
    if items is None:
        items = [
            {"type": "atom", "label": "考点 极限·等价无穷小", "text": "sin x ~ x (x→0)"},
            {"type": "hint", "label": "提示 L1", "text": "等价无穷小替换只能用于乘除"},
            {"type": "course", "label": "网课 第3讲", "text": "BV1xx 分P 3"},
        ]
    d = {"atom": "equiv_inf", "subject": "高等数学", "items": items}
    if text is not None:
        d["text"] = text
    return d


def main():
    if not os.path.exists(APP):
        print("找不到 app.py：", APP)
        return 1
    m = load()

    print("=== 1. clean_evidence 清洗与白名单 ===")
    t, items = m.clean_evidence(ev_pack())
    chk(len(items) == 3, "合法三条都保留", len(items))
    chk(items[0]["type"] == "atom" and items[0]["label"].startswith("考点"), "字段保留")
    chk("[考点 极限·等价无穷小] sin x ~ x (x→0)" in t, "text 按 [label] text 拼行", t)
    d = {"type": "atom", "label": "<b>考</b>点<script>alert(1)</script>", "text": "<img src=x> 内容 <b>加粗</b>"}
    _, it2 = m.clean_evidence({"items": [d]})
    chk(len(it2) == 1, "一条脏数据仍保留（清洗后非空）")
    chk("<" not in it2[0]["label"] and "<" not in it2[0]["text"], "HTML 标签被去掉", it2[0])
    chk("alert(1)" not in it2[0]["label"], "脚本标签整体去掉")

    _, it3 = m.clean_evidence({"items": [
        {"type": "evil", "label": "坏类型", "text": "应被丢弃"},
        {"type": "atom", "label": "", "text": "缺 label 丢弃"},
        {"type": "atom", "label": "缺正文", "text": "   "},
        {"type": "prereq", "label": "好", "text": "保留"},
        "不是对象",
    ]})
    chk(len(it3) == 1 and it3[0]["type"] == "prereq", "非法类型 / 空字段 / 非对象都丢弃", it3)

    many = [{"type": "similar", "label": "同类题%d" % i, "text": "内容%d" % i} for i in range(20)]
    t4, it4 = m.clean_evidence({"items": many})
    chk(len(it4) == 8, "最多 8 条", len(it4))

    long_it = [{"type": "atom", "label": "长" * 100, "text": "字" * 1000} for _ in range(8)]
    t5, it5 = m.clean_evidence({"items": long_it})
    chk(all(len(x["label"]) <= 40 for x in it5), "label 截断到 40 字")
    chk(all(len(x["text"]) <= 260 for x in it5), "text 截断到 260 字")
    chk(len(t5) <= m.EVIDENCE_MAX_CHARS, "总长 ≤ %d" % m.EVIDENCE_MAX_CHARS, len(t5))

    t6, it6 = m.clean_evidence(None)
    chk(t6 == "" and it6 == [], "None → 空")
    t7, it7 = m.clean_evidence({"items": "不是数组"})
    chk(t7 == "" and it7 == [], "脏结构 → 空")
    t8, it8 = m.clean_evidence([{"type": "atom", "label": "L", "text": "T"}])
    chk(len(it8) == 1 and "[L] T" in t8, "直接传 list 也兼容")
    t9, it9 = m.clean_evidence({"text": "纯文本依据"})
    chk(len(it9) == 1 and "纯文本依据" in t9, "只有 text 时也收成一条")
    t10, _ = m.clean_evidence({"items": [{"type": "atom", "label": "缩\n进", "text": "多   空\n格"}]})
    chk("[缩 进] 多 空 格" in t10, "换行/多空格折叠成单空格", repr(t10))

    print("\n=== 2. evidence_block ===")
    chk(m.evidence_block(None) == "", "无依据返回空串")
    chk(m.evidence_block({"items": []}) == "", "空数组返回空串")
    blk = m.evidence_block(ev_pack())
    chk("【可引用依据" in blk, "带可引用依据标记")
    chk("不要编造未提供的来源" in blk, "带不编造约束")
    chk("sin x ~ x" in blk and blk.endswith("\n"), "内容在且以换行结尾")
    chk(m.evidence_block(ev_pack()) == blk, "同输入结果稳定")

    print("\n=== 3. 五个端点都注入依据 ===")
    seen = {}

    def cap(msgs, model, cfg=None):
        seen["sys"] = msgs[0]["content"]
        seen["user"] = msgs[-1]["content"]
        return seen["ret"]

    # 3.1 remedy
    seen["ret"] = {"cause": "execution", "diagnosis": "d", "lesson": "l", "variant": None}
    m._ai_request = cap
    m.remedy_lesson({"question": "求 lim sin3x/sin5x", "options": {"A": "3/5", "B": "5/3"},
                     "answer": "A", "userAnswer": "B", "subject": "高等数学", "kp": "等价无穷小",
                     "evidence": ev_pack()})
    chk("【可引用依据" in seen["user"] and "sin x ~ x" in seen["user"], "remedy：依据进 user")
    u = seen["user"]
    chk(u.index("【可引用依据") < u.index("请指出他错在哪"), "remedy：依据在任务指令之前")
    seen["ret"] = {"cause": "execution", "diagnosis": "d", "lesson": "l", "variant": None}
    m.remedy_lesson({"question": "q"})
    chk("【可引用依据" not in seen["user"], "remedy：不传 evidence 行为不变")

    # 3.2 check
    seen["ret"] = {"items": [{"kind": "concept", "q": "q1", "options": {"A": "对", "B": "错"},
                              "answer": "A", "why": "w"}]}
    m.check_questions({"kp": "等价无穷小", "subject": "高等数学", "evidence": ev_pack()})
    chk("【可引用依据" in seen["user"] and "sin x ~ x" in seen["user"], "check：依据进 user")
    chk(seen["user"].index("【可引用依据") < seen["user"].index("请出 2 道检验题"), "check：依据在指令之前")
    seen["ret"] = {"items": [{"kind": "concept", "q": "q1", "options": {"A": "对", "B": "错"},
                              "answer": "A", "why": "w"}]}
    m.check_questions({"kp": "x"})
    chk("【可引用依据" not in seen["user"], "check：不传 evidence 行为不变")

    # 3.3 ask
    seen["ret"] = {"answer": "因为等价无穷小只能乘除替换"}
    m.ask_followup({"stem": "求极限", "question": "为什么这里不能替换？", "subject": "高等数学",
                    "answer": "3/5", "evidence": ev_pack()})
    chk("【可引用依据" in seen["user"] and "等价无穷小替换只能用于乘除" in seen["user"], "ask：依据进上下文")
    chk(seen["user"].index("【可引用依据") < seen["user"].index("学生的问题："), "ask：依据在学生问题之前")
    seen["ret"] = {"answer": "ok"}
    m.ask_followup({"stem": "求极限", "question": "为什么？"})
    chk("【可引用依据" not in seen["user"], "ask：不传 evidence 行为不变")

    # 3.4 solution
    seen["ret"] = {"stem": "求极限", "parts": [{"ask": "a", "answer": "b", "steps": [{"t": "t", "b": "用等价无穷小"}]}],
                   "traps": [], "kp": "极限", "subject": "高等数学", "diff": 3, "confidence": "high"}
    m.generate_solution({"topic": "求极限", "mode": "solve", "subject": "高等数学", "evidence": ev_pack()})
    chk("【可引用依据" in seen["user"] and "BV1xx" in seen["user"], "solution：依据进 user")
    seen["ret"] = {"stem": "求极限", "parts": [{"ask": "a", "answer": "b", "steps": [{"t": "t", "b": "步骤"}]}],
                   "traps": [], "kp": "极限", "subject": "高等数学", "diff": 3, "confidence": "high"}
    m.generate_solution({"topic": "求极限", "subject": "高等数学"})
    chk("【可引用依据" not in seen["user"], "solution：不传 evidence 行为不变")

    # 3.5 similar
    seen["ret"] = {"question": "求 lim sin2x/x", "options": {"A": "1", "B": "2", "C": "0", "D": "不存在"},
                   "answer": "b", "explanation": "=2"}
    r = m.similar_question("求 lim sin3x/x", kp="等价无穷小", evidence=ev_pack())
    chk("【可引用依据" in seen["user"] and "sin x ~ x" in seen["user"], "similar：依据进 user")
    chk(seen["user"].index("【可引用依据") < seen["user"].index("请出一道考查同一最小知识点"), "similar：依据在指令之前")
    chk(r["answer"] == "B", "similar：返回结构不变")
    seen["ret"] = {"question": "求 lim sin2x/x", "options": {"A": "1", "B": "2", "C": "0", "D": "不存在"},
                   "answer": "B", "explanation": "=2"}
    m.similar_question("求 lim sin3x/x", kp="等价无穷小")
    chk("【可引用依据" not in seen["user"], "similar：不传 evidence 行为不变")

    print("\n=== 4. 脏证据不污染 prompt、不报错 ===")
    seen["ret"] = {"items": [{"kind": "concept", "q": "q1", "options": {"A": "对", "B": "错"},
                              "answer": "A", "why": "w"}]}
    m.check_questions({"kp": "x", "evidence": {"items": [{"type": "atom", "label": "<b>考点</b><script>x</script>",
                                                         "text": "<b>安全</b>"}]}})
    chk("<script" not in seen["user"] and "<b>" not in seen["user"], "prompt 里不出现标签")
    chk("安全" in seen["user"], "合法文本仍保留")
    m.check_questions({"kp": "x", "evidence": "乱传的字符串"})
    chk("【可引用依据" not in seen["user"], "非对象 evidence 忽略")

    print("\n" + ("✓ 全部通过（%d 项）" % ok if fail == 0 else "✗ 有 %d 项失败（通过 %d）" % (fail, ok)))
    return 0 if fail == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
