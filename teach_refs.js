/* 网课参考索引（teach_refs.js）——「还没懂？看老师讲这段」
 *
 * 作用：教学过程中学生卡住时，作品用「标签」认出当前是哪个考点，
 * 给出对应网课的分 P 外链（B 站），点开就到那一节。
 * 标签 = TEACH_REFS 的 key（考点 id）+ aliases（知识点别名，用来匹配 AI 返回的自由文本 kp）。
 *
 * 数据边界：
 *   - 只存外链（bvid / 分 P / 可选秒 t），不内嵌视频、不下载、不抄逐字稿；
 *   - 只收录已在 B 站 view 接口核对存在、且分 P 标题匹配的片段（verified / checkedAt）；
 *   - t（秒）只有核对过才写；没核对就留 0 → 链接只到分 P，脚本不编秒数；
 *   - 失效/断网/表里没有的考点：只是不显示链接，不影响做题/提示/检验/掌握度。
 *
 * 链接规则：https://www.bilibili.com/video/{bvid}?p={分P}（t>0 时追加 &t=秒）。
 * 数据来源核对日期：2026-12-18（宋浩老师官方 高数 2.0 / 线代 3.0）。
 */
var TEACH_REFS = {
  /* ===== 高等数学：宋浩《高等数学》全程教学视频 2.0版 BV1CAxaeHEeH ===== */
  equiv_inf: {
    subject: "高等数学", name: "等价无穷小替换",
    aliases: ["等价无穷小", "等价无穷小替换", "等价无穷小代换", "无穷小的比较"],
    videos: [{
      platform: "bilibili", bvid: "BV1CAxaeHEeH", p: 12, t: 0,
      title: "《高等数学》全程教学视频 2.0版【宋浩老师】", author: "宋浩老师官方",
      part: "11 无穷小的比较 等价无穷小替换",
      note: "对应「无穷小的比较 · 等价无穷小替换」整节",
      verified: true, checkedAt: "2026-12-18"
    }]
  },
  lhopital: {
    subject: "高等数学", name: "洛必达法则与未定式",
    aliases: ["洛必达", "洛必达法则", "未定式"],
    videos: [{
      platform: "bilibili", bvid: "BV1CAxaeHEeH", p: 30, t: 0,
      title: "《高等数学》全程教学视频 2.0版【宋浩老师】", author: "宋浩老师官方",
      part: "29 洛必达法则",
      note: "对应「洛必达法则」整节",
      verified: true, checkedAt: "2026-12-18"
    }]
  },
  chain_rule: {
    subject: "高等数学", name: "复合函数链式求导",
    aliases: ["复合函数求导", "复合函数链式求导", "链式求导", "链式法则"],
    videos: [{
      platform: "bilibili", bvid: "BV1CAxaeHEeH", p: 22, t: 0,
      title: "《高等数学》全程教学视频 2.0版【宋浩老师】", author: "宋浩老师官方",
      part: "21 复合函数求导",
      note: "对应「复合函数求导」整节",
      verified: true, checkedAt: "2026-12-18"
    }]
  },
  int_sub: {
    subject: "高等数学", name: "第一类换元（凑微分）",
    aliases: ["第一类换元", "第一换元积分法", "第一换元", "凑微分"],
    videos: [{
      platform: "bilibili", bvid: "BV1CAxaeHEeH", p: 40, t: 0,
      title: "《高等数学》全程教学视频 2.0版【宋浩老师】", author: "宋浩老师官方",
      part: "39 第一换元积分法",
      note: "对应「第一换元积分法（凑微分）」整节",
      verified: true, checkedAt: "2026-12-18"
    }]
  },
  def_nl: {
    subject: "高等数学", name: "牛顿–莱布尼茨公式计算定积分",
    aliases: ["牛顿-莱布尼茨公式", "牛顿莱布尼茨公式", "牛顿-莱布尼茨", "牛顿莱布尼兹", "微积分基本定理", "变上限积分"],
    videos: [{
      platform: "bilibili", bvid: "BV1CAxaeHEeH", p: 48, t: 0,
      title: "《高等数学》全程教学视频 2.0版【宋浩老师】", author: "宋浩老师官方",
      part: "47 牛顿-莱布尼兹定理",
      note: "对应「牛顿-莱布尼兹定理」整节",
      verified: true, checkedAt: "2026-12-18"
    }]
  },
  extremum: {
    subject: "高等数学", name: "极值与闭区间最值",
    aliases: ["极值", "最值", "闭区间最值", "极值与最值", "极值和最值"],
    exclude: ["多元", "条件极值", "拉格朗日", "隐函数"],
    videos: [
      {
        platform: "bilibili", bvid: "BV1CAxaeHEeH", p: 34, t: 0,
        title: "《高等数学》全程教学视频 2.0版【宋浩老师】", author: "宋浩老师官方",
        part: "33 极值",
        note: "对应「极值」整节",
        verified: true, checkedAt: "2026-12-18"
      },
      {
        platform: "bilibili", bvid: "BV1CAxaeHEeH", p: 35, t: 0,
        title: "《高等数学》全程教学视频 2.0版【宋浩老师】", author: "宋浩老师官方",
        part: "34 最值",
        note: "对应「最值」整节",
        verified: true, checkedAt: "2026-12-18"
      }
    ]
  },

  /* ===== 线性代数：宋浩《线性代数》教学视频 3.0版 BV1d7wAzsE8V ===== */
  det_calc: {
    subject: "线性代数", name: "行列式的计算（对角线 / 降阶）",
    aliases: ["行列式的计算", "行列式计算", "行列式降阶", "降阶法", "对角线法则", "行列式"],
    exclude: ["性质", "展开", "范德蒙德", "克莱姆"],
    videos: [{
      platform: "bilibili", bvid: "BV1d7wAzsE8V", p: 5, t: 0,
      title: "《线性代数》教学视频 3.0版｜宋浩老师", author: "宋浩老师官方",
      part: "1.5 行列式的计算",
      note: "对应「行列式的计算」整节",
      verified: true, checkedAt: "2026-12-18"
    }]
  },
  mat_mul: {
    subject: "线性代数", name: "矩阵乘法与可乘条件",
    aliases: ["矩阵乘法", "矩阵的乘法", "矩阵可乘条件", "可乘条件", "矩阵乘法与可乘条件"],
    videos: [{
      platform: "bilibili", bvid: "BV1d7wAzsE8V", p: 9, t: 0,
      title: "《线性代数》教学视频 3.0版｜宋浩老师", author: "宋浩老师官方",
      part: "2.2 矩阵的乘法",
      note: "对应「矩阵的乘法」整节",
      verified: true, checkedAt: "2026-12-18"
    }]
  },
  eig_calc: {
    subject: "线性代数", name: "特征值与特征向量的求法",
    aliases: ["特征值", "特征向量", "特征值与特征向量", "特征值和特征向量"],
    videos: [{
      platform: "bilibili", bvid: "BV1d7wAzsE8V", p: 28, t: 0,
      title: "《线性代数》教学视频 3.0版｜宋浩老师", author: "宋浩老师官方",
      part: "5.1 特征值与特征向量的定义与求法",
      note: "对应「特征值与特征向量的定义与求法」整节",
      verified: true, checkedAt: "2026-12-18"
    }]
  },
  sys_nonhomo: {
    subject: "线性代数", name: "非齐次方程组解的判定",
    aliases: ["非齐次", "非齐次方程组", "非齐次线性方程组", "线性方程组解的判定", "方程组解的判定", "解的判定"],
    videos: [{
      platform: "bilibili", bvid: "BV1d7wAzsE8V", p: 25, t: 0,
      title: "《线性代数》教学视频 3.0版｜宋浩老师", author: "宋浩老师官方",
      part: "4.2 线性方程组解的判定",
      note: "对应「线性方程组解的判定」整节",
      verified: true, checkedAt: "2026-12-18"
    }]
  }
};

/* 识别用归一化：去空白、标点、连字符，统一小写。
   这样「牛顿–莱布尼茨」「牛顿-莱布尼兹」「牛顿莱布尼茨」都能对上。 */
function teachRefNorm(s){
  return String(s == null ? "" : s)
    .replace(/[\s\u3000（）()·、，,：:．.\-_—–/／【】\[\]"'“”‘’]/g, "")
    .toLowerCase();
}

/* 查表：query 可以是字符串（考点 id，或知识点文本），也可以是
   { atom: 考点id或名称, kp: 自由文本知识点, subject: 学科 }。
   命中优先级：key 精确 → 名称/别名归一化精确 → 别名包含（最长别名优先）。
   学科给了就只在该学科里找；带 exclude 的条目先排除干扰词（如「多元极值」）。 */
function teachRefOf(query){
  if (query == null || typeof TEACH_REFS === "undefined" || !TEACH_REFS) return null;
  var q = (typeof query === "string") ? { atom: query } : query;
  if (!q || typeof q !== "object") return null;
  var atom = String(q.atom || "").trim();
  var kp = String(q.kp || "").trim();
  var subj = String(q.subject || "").trim();
  if (atom && Object.prototype.hasOwnProperty.call(TEACH_REFS, atom)) return TEACH_REFS[atom];
  var texts = [atom, kp].filter(function(x){ return !!x; });
  if (!texts.length) return null;
  var id, i;
  /* 1) 归一化后精确命中 name / alias */
  for (i = 0; i < texts.length; i++) {
    var t = teachRefNorm(texts[i]);
    if (!t) continue;
    for (id in TEACH_REFS) {
      if (!Object.prototype.hasOwnProperty.call(TEACH_REFS, id)) continue;
      var e = TEACH_REFS[id];
      if (subj && e.subject && e.subject !== subj) continue;
      if (teachRefNorm(e.name) === t) return e;
      for (var a = 0; a < (e.aliases || []).length; a++) {
        if (teachRefNorm(e.aliases[a]) === t) return e;
      }
    }
  }
  /* 2) 包含匹配：别名出现在知识点文本里（最长别名优先，带干扰词排除） */
  for (i = 0; i < texts.length; i++) {
    var tt = teachRefNorm(texts[i]);
    if (!tt) continue;
    var best = null, bestLen = 0;
    for (id in TEACH_REFS) {
      if (!Object.prototype.hasOwnProperty.call(TEACH_REFS, id)) continue;
      var en = TEACH_REFS[id];
      if (subj && en.subject && en.subject !== subj) continue;
      var ex = en.exclude || [], blocked = false;
      for (var x = 0; x < ex.length; x++) {
        if (tt.indexOf(teachRefNorm(ex[x])) >= 0) { blocked = true; break; }
      }
      if (blocked) continue;
      var keys = [en.name].concat(en.aliases || []);
      for (var k = 0; k < keys.length; k++) {
        var kk = teachRefNorm(keys[k]);
        if (kk.length < 2) continue;
        if (tt.indexOf(kk) >= 0 && kk.length > bestLen) { bestLen = kk.length; best = en; }
      }
    }
    if (best) return best;
  }
  return null;
}

/* 拼外链：bvid + 分 P（+ 核对过的秒） */
function teachRefVideoURL(v){
  if (!v || !v.bvid) return "";
  var url = "https://www.bilibili.com/video/" + String(v.bvid);
  var qs = [];
  if (Number(v.p) > 0) qs.push("p=" + Math.floor(Number(v.p)));
  if (Number(v.t) > 0) qs.push("t=" + Math.floor(Number(v.t)));
  return url + (qs.length ? "?" + qs.join("&") : "");
}

/* 分:秒（只在有核对过的 t 时用） */
function teachRefFmtTime(sec){
  sec = Math.max(0, Math.floor(Number(sec) || 0));
  var m = Math.floor(sec / 60), s = sec % 60;
  return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
}

/* 给用户看的定位文字：有秒 →「P12 · 12:34」；没秒 →「P12 · 11 无穷小的比较 等价无穷小替换」 */
function teachRefStamp(v){
  if (!v) return "";
  var p = Number(v.p) > 0 ? ("P" + Math.floor(Number(v.p))) : "";
  if (Number(v.t) > 0) return (p ? p + " · " : "") + teachRefFmtTime(v.t);
  return p + (v.part ? " · " + v.part : "");
}
