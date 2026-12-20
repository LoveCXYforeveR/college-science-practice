#!/usr/bin/env python3
"""网课参考后端回归（不联网、不依赖 Key）。

用 importlib 加载桌面版 app.py，mock 掉 read_ai_config / _ai_request，验证：
  1. TEACH_REFS：201 个考点（高数 109 / 线代 28 / 大物 52 / 大化 12）、字段齐全、来源已核对、无编造秒数
  2. teach_ref_of：考点 id / 名称 / 别名 / 自由文本匹配；学科隔离；排除词；未知返回 None
  3. 链接与定位文字：分 P 直达；只有核对过的 t 才带 &t=；stamp 文案
  4. teach_ref_payload / teach_refs_list：给前端的 JSON 结构
  5. AI 讲解类端点自动附带 teachRef：solve_image / generate_solution / call_model /
     ask_followup / check_questions / remedy_lesson
  6. 路由存在：GET/POST /api/teach-refs
跑法：python3 tests/test-teach-refs-backend.py
"""
import base64
import importlib.util
import os
import re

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
        print("找不到 app.py:", APP)
        raise SystemExit(1)
    m = load()
    R = m.TEACH_REFS

    print("\n=== 1. 数据完整性 ===")
    chk(isinstance(R, dict), "TEACH_REFS 有定义")
    chk(len(R) == 201, "201 个考点", len(R))
    subjects = {}
    bad = []
    vids = 0
    with_secs = 0
    for rid, e in R.items():
        subjects[e.get("subject")] = subjects.get(e.get("subject"), 0) + 1
        if not e.get("subject") or not e.get("name"):
            bad.append(rid + " 缺 subject/name")
        if not isinstance(e.get("aliases"), list) or len(e.get("aliases")) < 2:
            bad.append(rid + " 识别标签不足")
        if not isinstance(e.get("videos"), list) or not e.get("videos"):
            bad.append(rid + " 没有视频")
            continue
        for i, v in enumerate(e["videos"]):
            vids += 1
            if v.get("platform") != "bilibili":
                bad.append("%s#%d platform 非 bilibili" % (rid, i))
            if not re.match(r"^BV[0-9A-Za-z]{9,12}$", str(v.get("bvid") or "")):
                bad.append("%s#%d bvid 非法" % (rid, i))
            if not isinstance(v.get("p"), int) or v.get("p") < 1:
                bad.append("%s#%d 分 P 非法" % (rid, i))
            if not v.get("title") or not v.get("author") or not v.get("part"):
                bad.append("%s#%d 缺 title/author/part" % (rid, i))
            if v.get("verified") is not True or not re.match(r"^\d{4}-\d{2}-\d{2}$", str(v.get("checkedAt") or "")):
                bad.append("%s#%d 未标注已核对" % (rid, i))
            t = v.get("t")
            if t != 0:
                if not isinstance(t, int) or t < 1:
                    bad.append("%s#%d 秒数非法" % (rid, i))
                else:
                    with_secs += 1
    chk(bad == [], "字段齐全、来源已核对、无非法秒数", bad)
    chk(subjects.get("高等数学") == 109 and subjects.get("线性代数") == 28 and
        subjects.get("大学物理") == 52 and subjects.get("大学化学") == 12,
        "高数 109 + 线代 28 + 大物 52 + 大化 12", subjects)
    chk(vids >= 201, "每个考点至少一段网课", vids)
    chk(with_secs == 0, "当前没有核对到秒的片段（t 全 0，只到分 P，不编秒数）", with_secs)

    print("\n=== 2. 标签识别 ===")
    cases = [
        ("考点 id 命中", ("equiv_inf", "", ""), True),
        ("中文考点名命中", ("", "等价无穷小替换", ""), True),
        ("自由文本含别名命中", ("", "这道题用等价无穷小代换更快", ""), True),
        ("lessons 全名命中（牛顿–莱布尼茨）", ("牛顿–莱布尼茨公式计算定积分", "", ""), True),
        ("lessons 全名命中（行列式）", ("行列式的计算（对角线 / 降阶）", "", ""), True),
        ("线代考点命中", ("", "矩阵乘法", "线性代数"), True),
        ("非齐次方程组命中", ("", "非齐次方程组解的判定", ""), True),
        ("学科不符不命中", ("", "等价无穷小替换", "线性代数"), False),
        ("多元极值被排除词挡住", ("", "多元函数的极值", "高等数学"), False),
        ("高数补齐：混合积命中", ("", "混合积与共面", "高等数学"), True),
        ("高数补齐：傅里叶级数命中", ("", "傅里叶级数", "高等数学"), True),
        ("线代补齐：线性变换命中", ("", "线性变换及其矩阵表示", "线性代数"), True),
        ("大物考点命中", ("", "牛顿第二定律", "大学物理"), True),
        ("大化考点命中", ("", "酸碱电离与pH", "大学化学"), True),
        ("未知知识点不命中", ("", "量子力学", "高等数学"), False),
        ("空值不命中", ("", "", ""), False),
    ]
    for label, args, want in cases:
        r = m.teach_ref_of(*args)
        chk((r is not None) == want, label, r[0] if r else None)
    chk(m.teach_ref_of("equiv_inf")[0] == "equiv_inf", "id 命中返回同一条目")
    chk(m.teach_ref_of("", "等价无穷小替换")[1]["name"] == "等价无穷小替换", "别名命中正确条目")
    chk(m.teach_ref_of("牛顿–莱布尼茨公式计算定积分")[0] == "def_nl", "牛顿-莱布尼茨命中 def_nl")
    chk(m.teach_ref_of("", "傅里叶级数", "高等数学")[0] == "a2_se_fourier", "傅里叶级数命中 a2_se_fourier")
    chk(m.teach_ref_of("", "牛顿第二定律", "大学物理")[0] == "new_fma", "大物：牛顿第二定律命中 new_fma")
    chk(m.teach_ref_of("", "配合物", "大学化学")[0] == "chem_coord", "大化：配合物命中 chem_coord")
    chk(m.teach_ref_of("", "牛顿第二定律", "高等数学") is None, "大物考点不串到高数")

    print("\n=== 3. 链接与定位文字 ===")
    chk(m.teach_video_url({"bvid": "BV1CAxaeHEeH", "p": 12, "t": 0}) ==
        "https://www.bilibili.com/video/BV1CAxaeHEeH?p=12", "分 P 直达链接",
        m.teach_video_url({"bvid": "BV1CAxaeHEeH", "p": 12, "t": 0}))
    chk(m.teach_video_url({"bvid": "BV1CAxaeHEeH", "p": 12, "t": 754}) ==
        "https://www.bilibili.com/video/BV1CAxaeHEeH?p=12&t=754", "有核对过的秒数才带 &t=")
    chk(m.teach_video_url({}) == "" and m.teach_video_url(None) == "", "无 bvid 返回空")
    chk(m._teach_fmt_time(65) == "01:05" and m._teach_fmt_time(754) == "12:34", "分:秒格式")
    chk(m.teach_stamp({"p": 12, "t": 0, "part": "11 无穷小的比较 等价无穷小替换"}) ==
        "P12 · 11 无穷小的比较 等价无穷小替换", "没秒时显示「P12 · 分P标题」")
    chk(m.teach_stamp({"p": 12, "t": 754, "part": "x"}) == "P12 · 12:34", "有秒时显示「P12 · 12:34」")

    print("\n=== 4. payload 与列表 ===")
    p = m.teach_ref_for("equiv_inf")
    chk(p and p["atom"] == "equiv_inf" and p["name"] == "等价无穷小替换", "payload 含 atom/name")
    chk(p and p["videos"] and p["videos"][0]["url"].endswith("BV1CAxaeHEeH?p=12"), "payload 含拼好的 url")
    chk(p and p["videos"][0]["stamp"].startswith("P12"), "payload 含 stamp")
    chk(p and "exclude" not in p, "payload 不暴露 exclude 内部字段")
    lst = m.teach_refs_list()
    chk(len(lst) == 201, "列表接口函数返回 201 条", len(lst))
    chk(all(len(x["videos"]) >= 1 and x["videos"][0]["url"].startswith("https://www.bilibili.com/video/BV")
            for x in lst), "列表里每条都带分 P 链接")
    chk(len({x["atom"] for x in lst}) == 201, "列表 atom 不重复")
    chk(p and p["videos"][0].get("dur", 0) > 0, "payload 带分P时长 dur")

    print("\n=== 5. AI 讲解类端点自动附带 teachRef ===")
    # 5.1 solve_image
    tiny_png = base64.b64encode(bytes.fromhex(
        "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8cfc0f01f0005000180"
        "84698c210000000049454e44ae426082")).decode("ascii")
    m._ai_request = lambda msgs, model, cfg=None: {
        "question": "求极限", "basic": ["步1"], "detailed": ["详1"],
        "kp": "等价无穷小替换", "subject": "高等数学", "confidence": "high",
    }
    r = m.solve_image("data:image/png;base64," + tiny_png)
    chk(r.get("teachRef") and r["teachRef"]["atom"] == "equiv_inf", "solve_image 附带 teachRef", r.get("teachRef"))
    chk(r.get("teachRef") and r["teachRef"]["videos"][0]["p"] == 12, "solve_image 的链接到 P12")
    m._ai_request = lambda msgs, model, cfg=None: {
        "question": "求极限", "basic": ["步1"], "detailed": ["详1"],
        "kp": "量子力学", "subject": "高等数学", "confidence": "high",
    }
    r2 = m.solve_image("data:image/png;base64," + tiny_png)
    chk(r2.get("teachRef") is None, "solve_image 未收录考点 → teachRef 为 None（不影响返回）")

    # 5.2 generate_solution
    m._ai_request = lambda msgs, model, cfg=None: {
        "stem": "求极限", "parts": [{"ask": "求值", "answer": "1",
                                     "steps": [{"t": "设", "b": "先算"}]}],
        "traps": [], "kp": "洛必达法则", "subject": "高等数学", "diff": 3, "confidence": "high",
    }
    r = m.generate_solution({"topic": "洛必达法则", "subject": "高等数学"})
    chk(r.get("teachRef") and r["teachRef"]["atom"] == "lhopital", "generate_solution 附带 teachRef")
    chk(r.get("teachRef") and r["teachRef"]["videos"][0]["p"] == 30, "generate_solution 链到 P30")

    # 5.3 call_model（生成详解）
    m._ai_request = lambda msgs, model, cfg=None: {
        "basic": ["步1"], "detailed": ["详1"], "similar": [],
    }
    r = m.call_model("求函数 f(x)=x^3-3x 的极值", "高等数学")
    chk(r.get("teachRef") and r["teachRef"]["atom"] == "extremum", "call_model 附带 teachRef（题干含极值）", r.get("teachRef"))
    chk(r.get("teachRef") and len(r["teachRef"]["videos"]) == 2, "极值条目给两个分 P（极值/最值）")

    # 5.4 ask_followup
    m._ai_request = lambda msgs, model, cfg=None: {"answer": "因为乘除因子可以直接换。"}
    r = m.ask_followup({"question": "这里为什么能替换？", "subject": "高等数学",
                        "kp": "等价无穷小替换", "stem": "求 lim sin3x/tan5x"})
    chk(r.get("answer") and r.get("teachRef") and r["teachRef"]["atom"] == "equiv_inf", "ask_followup 附带 teachRef")
    r = m.ask_followup({"question": "这题怎么入手？", "subject": "高等数学", "kp": "量子力学"})
    chk(r.get("answer") and r.get("teachRef") is None, "ask_followup 未收录考点 → teachRef None")

    # 5.5 check_questions
    m._ai_request = lambda msgs, model, cfg=None: {
        "items": [
            {"kind": "concept", "q": "等价无穷小能替换?" , "options": {"A": "能", "B": "不能"}, "answer": "A", "why": "乘除因子可换"},
            {"kind": "calc", "q": "lim sin2x/x", "options": {"A": "1", "B": "2"}, "answer": "B", "why": "~2x"},
        ]
    }
    r = m.check_questions({"kp": "等价无穷小替换", "subject": "高等数学", "context": "q"})
    chk(r.get("items") and len(r["items"]) == 2, "check_questions 仍返回 2 题")
    chk(r.get("teachRef") and r["teachRef"]["atom"] == "equiv_inf", "check_questions 附带 teachRef")

    # 5.6 remedy_lesson
    m._ai_request = lambda msgs, model, cfg=None: {
        "cause": "concept", "diagnosis": "错在系数", "lesson": "sin3x~3x 要带系数",
        "variant": {"q": "lim sin2x/x", "options": {"A": "1", "B": "2"}, "answer": "B", "why": "~2x"},
    }
    r = m.remedy_lesson({"question": "q", "subject": "高等数学", "kp": "等价无穷小替换",
                         "options": {"A": "1", "B": "2"}, "answer": "B", "userAnswer": "A"})
    chk(r.get("teachRef") and r["teachRef"]["atom"] == "equiv_inf", "remedy_lesson 附带 teachRef")

    print("\n=== 6. 路由注册 ===")
    src = open(APP, encoding="utf-8").read()
    chk(src.count('path == "/api/teach-refs"') == 2, "GET + POST /api/teach-refs 都已注册",
        src.count('path == "/api/teach-refs"'))
    chk("teach_refs_list()" in src and "teach_ref_for(atom, kp, subj)" in src, "路由调用对应函数")

    print("\n" + ("✓ 全部通过（%d 项）" % ok if fail == 0 else "✗ 有 %d 项失败（通过 %d）" % (fail, ok)))
    raise SystemExit(0 if fail == 0 else 1)


if __name__ == "__main__":
    main()
