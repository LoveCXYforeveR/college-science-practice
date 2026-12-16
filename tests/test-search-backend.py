#!/usr/bin/env python3
"""联网搜索后端回归（不联网、不依赖 Key）。

用 importlib 加载桌面版 app.py，mock 掉 _ai_request 与 urllib，验证：
  1. _should_web_search 触发规则（概念/来源/明说 触发；解题步骤不触发）
  2. ask_followup 触发时把参考资料拼进 prompt 并返回 sources
  3. 搜索失败静默降级，照常回答

跑法：python3 tests/test-search-backend.py
"""
import importlib.util
import json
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
    spec = importlib.util.spec_from_file_location("app_search_test", APP)
    mod = importlib.util.module_from_spec(spec)
    sys.modules["app_search_test"] = mod
    spec.loader.exec_module(mod)
    return mod


app = load()

print("\n=== 1. 触发判定 _should_web_search ===")
chk(app._should_web_search("傅里叶级数是什么") is True, "问概念 → 触发")
chk(app._should_web_search("拉普拉斯变换的定义") is True, "问定义 → 触发")
chk(app._should_web_search("这个公式哪来的") is True, "问来源 → 触发")
chk(app._should_web_search("2026年最新教材") is True, "问时效 → 触发")
chk(app._should_web_search("帮我搜一下费马引理") is True, "明说搜一下 → 触发")
chk(app._should_web_search("这一步为什么可以等价替换") is False, "问解题步骤 → 不触发")
chk(app._should_web_search("为什么想到用洛必达") is False, "问思路 → 不触发")
chk(app._should_web_search("怎么算这个积分") is False, "问怎么算 → 不触发")
chk(app._should_web_search("嗯") is False, "太短 → 不触发")
chk(app._should_web_search("") is False, "空 → 不触发")

print("\n=== 2. ask_followup：触发时拼参考资料并返回 sources ===")


class FakeResp:
    def __init__(self, data):
        self._d = data

    def read(self):
        return json.dumps(self._d).encode("utf-8")

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


seen = {}


def fake_ai_request(msgs, model, cfg=None):
    seen["last_user"] = msgs[-1]["content"]
    return {"answer": "据联网资料，傅里叶级数是一种展开。"}


saved = {
    "read_ai_config": app.read_ai_config,
    "read_ai_key": app.read_ai_key,
    "_ai_request": app._ai_request,
    "urlopen": None,
}
try:
    app.read_ai_config = lambda: {"mode": "cloud", "model": "deepseek-chat", "baseUrl": "https://api.deepseek.com/v1"}
    app.read_ai_key = lambda: "test-key"
    app._ai_request = fake_ai_request
    import urllib.request
    saved["urlopen"] = urllib.request.urlopen

    def fake_urlopen(req, timeout=12):
        seen["url"] = req.full_url
        body = json.loads(req.data.decode("utf-8"))
        seen["query"] = body.get("query")
        return FakeResp({"results": [
            {"title": "百科条目", "url": "https://example.com/wiki", "summary": "傅里叶级数是一种展开"},
            {"title": "教程", "url": "https://example.com/tut", "snippet": "短摘要"}
        ]})

    app.urllib.request.urlopen = fake_urlopen
    out = app.ask_followup({"question": "傅里叶级数是什么", "subject": "高等数学"})
    chk(out["answer"].startswith("据联网资料"), "回答了", out)
    chk(isinstance(out.get("sources"), list) and len(out["sources"]) == 2, "返回 2 条来源", out.get("sources"))
    chk(out["sources"][0]["url"] == "https://example.com/wiki", "来源 url 正确", out["sources"][0])
    chk("参考资料（来自联网搜索" in seen["last_user"], "参考资料拼进 prompt")
    chk("example.com/wiki" in seen["last_user"], "链接在 prompt 里")
    chk("不要冒充自己的知识" in seen["last_user"], "要求标明来自联网资料")
    chk(seen["query"] == "傅里叶级数是什么", "搜索词=学生的问题", seen.get("query"))

    print("\n=== 3. 不触发时不搜 ===")
    seen.clear()
    out2 = app.ask_followup({"question": "这一步为什么可以等价替换", "subject": "高等数学"})
    chk("url" not in seen, "没有调 Search API", seen.keys())
    chk("参考资料" not in seen.get("last_user", ""), "没有参考资料", seen.get("last_user", "")[:40])
    chk(out2.get("sources") == [], "sources 为空列表", out2.get("sources"))

    print("\n=== 4. 搜索失败静默降级 ===")
    def fail_urlopen(req, timeout=12):
        raise OSError("network down")

    app.urllib.request.urlopen = fail_urlopen
    out3 = app.ask_followup({"question": "傅里叶级数是什么", "subject": "高等数学"})
    chk(out3["answer"].startswith("据联网资料"), "搜索失败仍照常回答", out3.get("answer"))
    chk(out3.get("sources") == [], "sources 为空", out3.get("sources"))
finally:
    app.read_ai_config = saved["read_ai_config"]
    app.read_ai_key = saved["read_ai_key"]
    app._ai_request = saved["_ai_request"]
    if saved["urlopen"]:
        app.urllib.request.urlopen = saved["urlopen"]

print("\n" + ("✓ 全部通过（%d 项）" % ok if fail == 0 else "✗ 有 %d 项失败" % fail))
sys.exit(0 if fail == 0 else 1)
