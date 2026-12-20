/* 网课参考索引（teach_refs）——用户说"还没看懂"时，给对应知识点的网课链接（优先 B 站）。
 * 数据来源：2026-12-20 用 B 站 view 接口核对过的五门课的分P目录：
 *   《高等数学》全程教学视频 2.0版【宋浩老师】 BV1CAxaeHEeH（149 P）
 *   《线性代数》教学视频 3.0版｜宋浩老师        BV1d7wAzsE8V（39 P）
 *   同济《大学物理》（全）含配套讲义          BV16t411u7p2（171 P）
 *   天津大学《无机化学》完整版公开课          BV19DN16YEt1（89 P）
 *   高等数学视频第140讲：5-6.1 傅里叶级数(1)  BV1Mq4y117JJ（1 P）
 * 边界：只存外链（bvid + 分P + 可选秒 t），不嵌视频、不抄逐字稿；
 *   t 只有人工核对过才写，没核对就留 0 → 定位到分P，不编秒数（数据/诚实红线）。
 * 匹配：atom id 精确 → 名称/别名归一化精确 → 别名包含（最长优先，支持 exclude）。
 * 与桌面后端 app.py 的 TEACH_REFS 同源（由同一份目录生成，条目一致）。
 */
var TEACH_REFS = {
 "domain": {
  "subject": "高等数学",
  "name": "函数定义域、值域与函数概念",
  "aliases": [
   "函数定义域、值域与函数概念",
   "函数定义域",
   "定义域",
   "函数的概念"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 3,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "2 函数",
    "dur": 3941,
    "note": "对应「2 函数」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "parity": {
  "subject": "高等数学",
  "name": "奇偶性、单调性、有界性与周期性",
  "aliases": [
   "奇偶性、单调性、有界性与周期性",
   "奇偶性",
   "函数的奇偶性",
   "单调性周期性有界性"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 3,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "2 函数",
    "dur": 3941,
    "note": "对应「2 函数」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "seq_limit": {
  "subject": "高等数学",
  "name": "数列极限与收敛性",
  "aliases": [
   "数列极限与收敛性",
   "数列极限",
   "收敛数列"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 5,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "4 数列的极限",
    "dur": 3130,
    "note": "对应「4 数列的极限」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 6,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "5 收敛数列的性质",
    "dur": 1583,
    "note": "对应「5 收敛数列的性质」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "squeeze": {
  "subject": "高等数学",
  "name": "夹逼准则与无穷小×有界量",
  "aliases": [
   "夹逼准则与无穷小×有界量",
   "夹逼准则",
   "夹逼定理"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 11,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "10 极限存在准则第一第二重要极限",
    "dur": 2539,
    "note": "对应「10 极限存在准则第一第二重要极限」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "inf_order": {
  "subject": "高等数学",
  "name": "无穷小阶的比较",
  "aliases": [
   "无穷小阶的比较",
   "无穷小的比较",
   "无穷小阶"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 12,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "11 无穷小的比较 等价无穷小替换",
    "dur": 3007,
    "note": "对应「11 无穷小的比较 等价无穷小替换」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "equiv_inf": {
  "subject": "高等数学",
  "name": "等价无穷小替换",
  "aliases": [
   "等价无穷小替换",
   "等价无穷小",
   "等价无穷小代换",
   "无穷小的比较"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 12,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "11 无穷小的比较 等价无穷小替换",
    "dur": 3007,
    "note": "对应「11 无穷小的比较 等价无穷小替换」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "imp_limit_e": {
  "subject": "高等数学",
  "name": "重要极限 1^∞ 与 e",
  "aliases": [
   "重要极限 1^∞ 与 e",
   "重要极限",
   "第二个重要极限",
   "1的无穷次方"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 11,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "10 极限存在准则第一第二重要极限",
    "dur": 2539,
    "note": "对应「10 极限存在准则第一第二重要极限」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "imp_limit_sin": {
  "subject": "高等数学",
  "name": "重要极限 sin x / x",
  "aliases": [
   "重要极限 sin x / x",
   "两个重要极限",
   "sinx/x 极限"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 11,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "10 极限存在准则第一第二重要极限",
    "dur": 2539,
    "note": "第一第二重要极限（含 sin x/x 与 e 的引入）",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "lhopital": {
  "subject": "高等数学",
  "name": "洛必达法则与未定式",
  "aliases": [
   "洛必达法则与未定式",
   "洛必达",
   "洛必达法则",
   "未定式"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 30,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "29 洛必达法则",
    "dur": 3460,
    "note": "对应「29 洛必达法则」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "deriv_def": {
  "subject": "高等数学",
  "name": "导数定义的差商极限",
  "aliases": [
   "导数定义的差商极限",
   "导数定义",
   "差商极限"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 17,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "16 导数的定义",
    "dur": 2840,
    "note": "对应「16 导数的定义」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "limit_direct": {
  "subject": "高等数学",
  "name": "0/0 与 ∞/∞ 有理式化简求极限",
  "aliases": [
   "0/0 与 ∞/∞ 有理式化简求极限",
   "极限运算法则",
   "有理式求极限",
   "0/0型极限"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 10,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "9 极限运算法则",
    "dur": 2652,
    "note": "对应「9 极限运算法则」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "limit_concept": {
  "subject": "高等数学",
  "name": "极限概念、性质与综合判断",
  "aliases": [
   "极限概念、性质与综合判断",
   "极限概念",
   "函数极限的性质",
   "极限存在性"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 7,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "6 函数极限定义",
    "dur": 3432,
    "note": "对应「6 函数极限定义」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 8,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "7 函数极限的性质",
    "dur": 1177,
    "note": "对应「7 函数极限的性质」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "cont_concept": {
  "subject": "高等数学",
  "name": "连续性的概念、性质与判定",
  "aliases": [
   "连续性的概念、性质与判定",
   "连续性概念",
   "连续的定义"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 13,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "12 连续",
    "dur": 1227,
    "note": "对应「12 连续」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "cont_disc": {
  "subject": "高等数学",
  "name": "间断点类型与个数判定",
  "aliases": [
   "间断点类型与个数判定",
   "间断点",
   "间断点类型"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 14,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "13 间断点",
    "dur": 1658,
    "note": "对应「13 间断点」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "cont_define": {
  "subject": "高等数学",
  "name": "补充定义 / 分段参数使连续",
  "aliases": [
   "补充定义 / 分段参数使连续",
   "补充定义",
   "分段函数连续"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 13,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "12 连续",
    "dur": 1227,
    "note": "对应「12 连续」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 15,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "14 连续函数运算 反函数复合函数的连续",
    "dur": 1779,
    "note": "对应「14 连续函数运算 反函数复合函数的连续」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "zero_theorem": {
  "subject": "高等数学",
  "name": "零点定理与介值定理",
  "aliases": [
   "零点定理与介值定理",
   "零点定理",
   "介值定理",
   "闭区间连续函数性质"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 16,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "15 闭区间连续函数的性质",
    "dur": 1372,
    "note": "对应「15 闭区间连续函数的性质」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "rationalize": {
  "subject": "高等数学",
  "name": "根式有理化求极限",
  "aliases": [
   "根式有理化求极限",
   "根式有理化",
   "有理化求极限"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 10,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "9 极限运算法则",
    "dur": 2652,
    "note": "对应「9 极限运算法则」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "cont_lim": {
  "subject": "高等数学",
  "name": "利用连续性求极限",
  "aliases": [
   "利用连续性求极限",
   "连续函数求极限",
   "连续性求极限"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 15,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "14 连续函数运算 反函数复合函数的连续",
    "dur": 1779,
    "note": "对应「14 连续函数运算 反函数复合函数的连续」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "continuity": {
  "subject": "高等数学",
  "name": "连续性与间断点分类",
  "aliases": [
   "连续性与间断点分类",
   "连续性与间断点",
   "连续与间断"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 13,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "12 连续",
    "dur": 1227,
    "note": "对应「12 连续」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 14,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "13 间断点",
    "dur": 1658,
    "note": "对应「13 间断点」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "limit_one_side": {
  "subject": "高等数学",
  "name": "左右极限与极限存在性",
  "aliases": [
   "左右极限与极限存在性",
   "左右极限",
   "单侧极限"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 7,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "6 函数极限定义",
    "dur": 3432,
    "note": "对应「6 函数极限定义」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "deriv_geo": {
  "subject": "高等数学",
  "name": "切线与法线",
  "aliases": [
   "切线与法线",
   "切线方程",
   "法线方程",
   "导数几何意义"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 18,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "17 导数几何含义",
    "dur": 790,
    "note": "对应「17 导数几何含义」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "log_deriv": {
  "subject": "高等数学",
  "name": "对数求导法与幂指函数",
  "aliases": [
   "对数求导法与幂指函数",
   "对数求导",
   "对数求导法",
   "幂指函数求导"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 25,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "24 隐函数求导对数求导",
    "dur": 2116,
    "note": "对应「24 隐函数求导对数求导」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "implicit": {
  "subject": "高等数学",
  "name": "隐函数求导",
  "aliases": [
   "隐函数求导",
   "隐函数求导法"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 25,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "24 隐函数求导对数求导",
    "dur": 2116,
    "note": "对应「24 隐函数求导对数求导」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "parametric": {
  "subject": "高等数学",
  "name": "参数方程求导",
  "aliases": [
   "参数方程求导",
   "参数方程"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 26,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "25 参数方程求导",
    "dur": 1355,
    "note": "对应「25 参数方程求导」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "higher_deriv": {
  "subject": "高等数学",
  "name": "高阶导数",
  "aliases": [
   "高阶导数",
   "二阶导数"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 24,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "23高阶导数",
    "dur": 1936,
    "note": "对应「23高阶导数」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "deriv_diff": {
  "subject": "高等数学",
  "name": "微分的概念、计算与近似",
  "aliases": [
   "微分的概念、计算与近似",
   "微分",
   "全微分近似",
   "微分近似计算"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 27,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "26 微分",
    "dur": 1933,
    "note": "对应「26 微分」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 28,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "27 微分在近似计算应用",
    "dur": 1094,
    "note": "对应「27 微分在近似计算应用」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "chain_rule": {
  "subject": "高等数学",
  "name": "复合函数链式求导",
  "aliases": [
   "复合函数链式求导",
   "复合函数求导",
   "链式求导",
   "链式法则"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 22,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "21 复合函数求导",
    "dur": 1317,
    "note": "对应「21 复合函数求导」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "product_rule": {
  "subject": "高等数学",
  "name": "乘积与商的求导法则",
  "aliases": [
   "乘积与商的求导法则",
   "乘积求导",
   "商的求导",
   "求导法则"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 23,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "22 基本求导法则与公式",
    "dur": 721,
    "note": "对应「22 基本求导法则与公式」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "deriv_concept": {
  "subject": "高等数学",
  "name": "导数概念、可导性与综合判断",
  "aliases": [
   "导数概念、可导性与综合判断",
   "导数的概念",
   "可导性"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 17,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "16 导数的定义",
    "dur": 2840,
    "note": "对应「16 导数的定义」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 19,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "18 可导与连续关系",
    "dur": 739,
    "note": "对应「18 可导与连续关系」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "deriv_basic": {
  "subject": "高等数学",
  "name": "基本初等函数求导公式",
  "aliases": [
   "基本初等函数求导公式",
   "求导公式",
   "基本求导公式",
   "基本初等函数求导"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 20,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "19 求导公式",
    "dur": 1433,
    "note": "对应「19 求导公式」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "deriv_cont": {
  "subject": "高等数学",
  "name": "可导与连续的关系",
  "aliases": [
   "可导与连续的关系",
   "可导与连续",
   "可导和连续的关系"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 19,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "18 可导与连续关系",
    "dur": 739,
    "note": "对应「18 可导与连续关系」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "rolle": {
  "subject": "高等数学",
  "name": "罗尔中值定理",
  "aliases": [
   "罗尔中值定理",
   "罗尔定理",
   "微分中值定理"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 29,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "28 微分中值定理",
    "dur": 2331,
    "note": "对应「28 微分中值定理」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "lagrange": {
  "subject": "高等数学",
  "name": "拉格朗日与柯西中值定理",
  "aliases": [
   "拉格朗日与柯西中值定理",
   "拉格朗日中值定理",
   "柯西中值定理",
   "拉格朗日"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 29,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "28 微分中值定理",
    "dur": 2331,
    "note": "对应「28 微分中值定理」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "asymptote": {
  "subject": "高等数学",
  "name": "曲线的渐近线",
  "aliases": [
   "曲线的渐近线",
   "渐近线",
   "水平渐近线",
   "铅直渐近线",
   "斜渐近线"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 36,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "35 函数图形的绘制",
    "dur": 1562,
    "note": "对应「35 函数图形的绘制」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "concavity": {
  "subject": "高等数学",
  "name": "凹凸性与拐点",
  "aliases": [
   "凹凸性与拐点",
   "凹凸性",
   "拐点",
   "凹凸区间"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 33,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "32 凸凹性拐点",
    "dur": 2542,
    "note": "对应「32 凸凹性拐点」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "extremum": {
  "subject": "高等数学",
  "name": "极值与闭区间最值",
  "aliases": [
   "极值与闭区间最值",
   "极值",
   "最值",
   "闭区间最值",
   "极值与最值",
   "极值和最值"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 34,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "33 极值",
    "dur": 1962,
    "note": "对应「33 极值」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 35,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "34 最值",
    "dur": 738,
    "note": "对应「34 最值」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ],
  "exclude": [
   "多元",
   "条件极值",
   "拉格朗日",
   "隐函数"
  ]
 },
 "monotone": {
  "subject": "高等数学",
  "name": "单调性与单调区间",
  "aliases": [
   "单调性与单调区间",
   "单调性",
   "单调区间"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 32,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "31 函数单调性",
    "dur": 1797,
    "note": "对应「31 函数单调性」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "mvt_concept": {
  "subject": "高等数学",
  "name": "导数应用：单调性、不等式、泰勒与综合判断",
  "aliases": [
   "导数应用：单调性、不等式、泰勒与综合判断",
   "泰勒公式",
   "泰勒展开",
   "单调性不等式"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 31,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "30 泰勒公式",
    "dur": 2694,
    "note": "对应「30 泰勒公式」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 32,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "31 函数单调性",
    "dur": 1797,
    "note": "对应「31 函数单调性」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "int_concept": {
  "subject": "高等数学",
  "name": "原函数与不定积分概念",
  "aliases": [
   "原函数与不定积分概念",
   "原函数",
   "不定积分",
   "不定积分的定义"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 38,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "37 不定积分的定义",
    "dur": 2409,
    "note": "对应「37 不定积分的定义」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 39,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "38 不定积分的性质",
    "dur": 1153,
    "note": "对应「38 不定积分的性质」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "int_basic": {
  "subject": "高等数学",
  "name": "基本积分公式表",
  "aliases": [
   "基本积分公式表",
   "基本积分公式",
   "积分公式表",
   "不定积分的性质"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 39,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "38 不定积分的性质",
    "dur": 1153,
    "note": "对应「38 不定积分的性质」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "int_sub": {
  "subject": "高等数学",
  "name": "第一类换元（凑微分）",
  "aliases": [
   "第一类换元（凑微分）",
   "第一类换元",
   "第一换元积分法",
   "第一换元",
   "凑微分"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 40,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "39 第一换元积分法",
    "dur": 3240,
    "note": "对应「39 第一换元积分法」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "int_sub2": {
  "subject": "高等数学",
  "name": "第二类换元（三角 / 根式代换）",
  "aliases": [
   "第二类换元（三角 / 根式代换）",
   "第二类换元",
   "第二换元积分法",
   "三角代换"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 41,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "40 第二换元积分法",
    "dur": 3709,
    "note": "对应「40 第二换元积分法」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "int_part": {
  "subject": "高等数学",
  "name": "分部积分法",
  "aliases": [
   "分部积分法",
   "分部积分"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 42,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "41 分部积分法",
    "dur": 2953,
    "note": "对应「41 分部积分法」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "int_rational": {
  "subject": "高等数学",
  "name": "有理函数积分与部分分式",
  "aliases": [
   "有理函数积分与部分分式",
   "有理函数积分",
   "部分分式"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 43,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "42 有理函数的积分（上集）",
    "dur": 2597,
    "note": "对应「42 有理函数的积分（上集）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 44,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "43 有理函数的积分（下集）",
    "dur": 2833,
    "note": "对应「43 有理函数的积分（下集）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "def_prop": {
  "subject": "高等数学",
  "name": "定积分性质、概念与综合判断",
  "aliases": [
   "定积分性质、概念与综合判断",
   "定积分的定义",
   "定积分的性质"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 45,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "44 定积分的定义",
    "dur": 2158,
    "note": "对应「44 定积分的定义」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 46,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "45 定积分的性质",
    "dur": 2239,
    "note": "对应「45 定积分的性质」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "def_varupper": {
  "subject": "高等数学",
  "name": "变上限积分及其求导",
  "aliases": [
   "变上限积分及其求导",
   "变上限积分",
   "积分上限函数",
   "变上限积分求导"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 47,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "46 变上限积分函数",
    "dur": 2471,
    "note": "对应「46 变上限积分函数」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "def_nl": {
  "subject": "高等数学",
  "name": "牛顿–莱布尼茨公式计算定积分",
  "aliases": [
   "牛顿–莱布尼茨公式计算定积分",
   "牛顿-莱布尼茨公式",
   "牛顿莱布尼茨公式",
   "牛顿-莱布尼茨",
   "牛顿-莱布尼兹",
   "微积分基本定理"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 48,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "47 牛顿-莱布尼兹定理",
    "dur": 2329,
    "note": "对应「47 牛顿-莱布尼兹定理」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "def_sub": {
  "subject": "高等数学",
  "name": "定积分的换元与分部",
  "aliases": [
   "定积分的换元与分部",
   "定积分的换元",
   "定积分换元法",
   "定积分分部积分"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 49,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "48 定积分的换元法（上集）",
    "dur": 2580,
    "note": "对应「48 定积分的换元法（上集）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 50,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "49 定积分的换元法（下集）",
    "dur": 2505,
    "note": "对应「49 定积分的换元法（下集）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 51,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "50 定积分分部积分法",
    "dur": 1681,
    "note": "对应「50 定积分分部积分法」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "def_sym": {
  "subject": "高等数学",
  "name": "奇偶函数在对称区间上的积分",
  "aliases": [
   "奇偶函数在对称区间上的积分",
   "对称区间积分",
   "奇偶函数积分",
   "定积分对称性"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 46,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "45 定积分的性质",
    "dur": 2239,
    "note": "对应「45 定积分的性质」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "def_improper": {
  "subject": "高等数学",
  "name": "反常积分的敛散性",
  "aliases": [
   "反常积分的敛散性",
   "反常积分",
   "广义积分",
   "无穷限积分"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 52,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "51 无穷限的反常积分",
    "dur": 2122,
    "note": "对应「51 无穷限的反常积分」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 53,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "52 无界函数的反常积分",
    "dur": 3246,
    "note": "对应「52 无界函数的反常积分」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "app_area": {
  "subject": "高等数学",
  "name": "平面图形的面积",
  "aliases": [
   "平面图形的面积",
   "平面图形面积",
   "定积分求面积"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 54,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "53 定积分应用（求面积）",
    "dur": 1864,
    "note": "对应「53 定积分应用（求面积）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 56,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "55 定积分应用（求面积-极坐标）",
    "dur": 574,
    "note": "对应「55 定积分应用（求面积-极坐标）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "app_volume": {
  "subject": "高等数学",
  "name": "旋转体体积（圆盘 / 垫圈 / 柱壳）",
  "aliases": [
   "旋转体体积（圆盘 / 垫圈 / 柱壳）",
   "旋转体体积",
   "柱壳法",
   "圆盘法"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 57,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "56 求旋转体的体积",
    "dur": 1816,
    "note": "对应「56 求旋转体的体积」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 58,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "57 壳法求旋转体的体积",
    "dur": 865,
    "note": "对应「57 壳法求旋转体的体积」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "app_arc": {
  "subject": "高等数学",
  "name": "平面曲线弧长",
  "aliases": [
   "平面曲线弧长",
   "弧长"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 60,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "59 定积分应用（求平面曲线的弧长）",
    "dur": 1936,
    "note": "对应「59 定积分应用（求平面曲线的弧长）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "ode_concept": {
  "subject": "高等数学",
  "name": "微分方程的阶、通解与解的结构",
  "aliases": [
   "微分方程的阶、通解与解的结构",
   "微分方程基本概念",
   "微分方程的阶",
   "通解与特解"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 61,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "60 微分方程的基本概念",
    "dur": 1901,
    "note": "对应「60 微分方程的基本概念」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "ode_sep": {
  "subject": "高等数学",
  "name": "可分离变量微分方程",
  "aliases": [
   "可分离变量微分方程",
   "可分离变量",
   "可分离变量的微分方程"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 62,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "61 可分离变量的微分方程",
    "dur": 1726,
    "note": "对应「61 可分离变量的微分方程」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "ode_linear1": {
  "subject": "高等数学",
  "name": "一阶线性微分方程",
  "aliases": [
   "一阶线性微分方程",
   "一阶线性"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 64,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "63 一阶线性微分方程",
    "dur": 2634,
    "note": "对应「63 一阶线性微分方程」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "ode_2const": {
  "subject": "高等数学",
  "name": "二阶常系数齐次线性方程",
  "aliases": [
   "二阶常系数齐次线性方程",
   "二阶常系数齐次",
   "常系数齐次线性微分方程"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 67,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "66 二阶常系数齐次线性微分方程（理论）",
    "dur": 2498,
    "note": "对应「66 二阶常系数齐次线性微分方程（理论）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 68,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "67 二阶常系数齐次线性微分方程（做题）",
    "dur": 1075,
    "note": "对应「67 二阶常系数齐次线性微分方程（做题）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "ode_2nonhomo": {
  "subject": "高等数学",
  "name": "二阶非齐次线性方程的解结构",
  "aliases": [
   "二阶非齐次线性方程的解结构",
   "二阶非齐次",
   "常系数非齐次",
   "非齐次线性微分方程"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 69,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "68 常系数非齐次线性微分方程（观察法）",
    "dur": 595,
    "note": "对应「68 常系数非齐次线性微分方程（观察法）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "ode_ivp": {
  "subject": "高等数学",
  "name": "初值问题求特解",
  "aliases": [
   "初值问题求特解",
   "初值问题",
   "特解"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 61,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "60 微分方程的基本概念",
    "dur": 1901,
    "note": "对应「60 微分方程的基本概念」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_vec_basic": {
  "subject": "高等数学",
  "name": "向量概念与线性运算",
  "aliases": [
   "向量概念与线性运算",
   "向量概念",
   "向量的线性运算",
   "空间直角坐标系"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 70,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "69 向量 线性运算 空间直角坐标系 向量模",
    "dur": 4412,
    "note": "对应「69 向量 线性运算 空间直角坐标系 向量模」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_vec_dot": {
  "subject": "高等数学",
  "name": "数量积",
  "aliases": [
   "数量积",
   "点乘",
   "方向余弦"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 71,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "70 方向角 方向余弦 数量积 向量积",
    "dur": 3790,
    "note": "对应「70 方向角 方向余弦 数量积 向量积」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_vec_cross": {
  "subject": "高等数学",
  "name": "向量积",
  "aliases": [
   "向量积",
   "叉乘"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 71,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "70 方向角 方向余弦 数量积 向量积",
    "dur": 3790,
    "note": "对应「70 方向角 方向余弦 数量积 向量积」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_vec_plane": {
  "subject": "高等数学",
  "name": "平面方程",
  "aliases": [
   "平面方程",
   "平面的方程"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 72,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "71 曲面方程 平面方程 直线方程",
    "dur": 5885,
    "note": "对应「71 曲面方程 平面方程 直线方程」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_vec_line": {
  "subject": "高等数学",
  "name": "空间直线方程",
  "aliases": [
   "空间直线方程",
   "直线方程"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 72,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "71 曲面方程 平面方程 直线方程",
    "dur": 5885,
    "note": "对应「71 曲面方程 平面方程 直线方程」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_vec_pos": {
  "subject": "高等数学",
  "name": "平面与直线的位置关系",
  "aliases": [
   "平面与直线的位置关系",
   "位置关系"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 72,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "71 曲面方程 平面方程 直线方程",
    "dur": 5885,
    "note": "对应「71 曲面方程 平面方程 直线方程」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_vec_dist": {
  "subject": "高等数学",
  "name": "距离问题",
  "aliases": [
   "距离问题",
   "点到平面的距离"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 72,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "71 曲面方程 平面方程 直线方程",
    "dur": 5885,
    "note": "对应「71 曲面方程 平面方程 直线方程」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_vec_surface": {
  "subject": "高等数学",
  "name": "旋转曲面与柱面",
  "aliases": [
   "旋转曲面与柱面",
   "旋转曲面",
   "柱面",
   "曲面方程"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 74,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "72 曲面基本问题 旋转曲面 柱面",
    "dur": 2927,
    "note": "对应「72 曲面基本问题 旋转曲面 柱面」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_vec_quad": {
  "subject": "高等数学",
  "name": "二次曲面识别",
  "aliases": [
   "二次曲面识别",
   "二次曲面",
   "曲面识别"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 74,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "72 曲面基本问题 旋转曲面 柱面",
    "dur": 2927,
    "note": "对应「72 曲面基本问题 旋转曲面 柱面」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mv_limit": {
  "subject": "高等数学",
  "name": "多元函数的极限与连续",
  "aliases": [
   "多元函数的极限与连续",
   "多元函数极限",
   "多元函数的概念",
   "多元函数连续"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 75,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "73 平面点集 多元函数概念 极限 连续",
    "dur": 2484,
    "note": "对应「73 平面点集 多元函数概念 极限 连续」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mv_partial": {
  "subject": "高等数学",
  "name": "偏导数",
  "aliases": [
   "偏导数",
   "偏导数的定义"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 76,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "偏导数",
    "dur": 2077,
    "note": "对应「偏导数」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mv_high": {
  "subject": "高等数学",
  "name": "高阶偏导数",
  "aliases": [
   "高阶偏导数",
   "二阶偏导数"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 77,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "高阶偏导数",
    "dur": 1112,
    "note": "对应「高阶偏导数」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mv_total": {
  "subject": "高等数学",
  "name": "全微分与可微性",
  "aliases": [
   "全微分与可微性",
   "全微分",
   "可微性"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 78,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "全微分",
    "dur": 2243,
    "note": "对应「全微分」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mv_chain": {
  "subject": "高等数学",
  "name": "多元复合函数求导",
  "aliases": [
   "多元复合函数求导",
   "多元复合函数链式法则"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 79,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "多元复合函数求导",
    "dur": 4051,
    "note": "对应「多元复合函数求导」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mv_implicit": {
  "subject": "高等数学",
  "name": "隐函数求导",
  "aliases": [
   "隐函数求导",
   "多元隐函数求导",
   "隐函数方程组求导"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 81,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "隐函数求导",
    "dur": 2439,
    "note": "对应「隐函数求导」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mv_dir": {
  "subject": "高等数学",
  "name": "方向导数与梯度",
  "aliases": [
   "方向导数与梯度",
   "方向导数",
   "梯度"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 85,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "方向导数与梯度",
    "dur": 6598,
    "note": "对应「方向导数与梯度」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mv_tanplane": {
  "subject": "高等数学",
  "name": "曲面的切平面与法线",
  "aliases": [
   "曲面的切平面与法线",
   "曲面的切平面",
   "法线方程",
   "切平面与法线"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 84,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "曲面的切平面和法线",
    "dur": 1786,
    "note": "对应「曲面的切平面和法线」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mv_tanline": {
  "subject": "高等数学",
  "name": "空间曲线的切线与法平面",
  "aliases": [
   "空间曲线的切线与法平面",
   "空间曲线切线",
   "法平面",
   "切线与法平面"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 83,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "空间曲线的切线和法平面",
    "dur": 1136,
    "note": "对应「空间曲线的切线和法平面」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mv_extremum": {
  "subject": "高等数学",
  "name": "多元函数极值与综合应用",
  "aliases": [
   "多元函数极值与综合应用",
   "多元函数极值",
   "无条件极值"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 86,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "多元函数的极值",
    "dur": 2115,
    "note": "对应「多元函数的极值」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mv_cond": {
  "subject": "高等数学",
  "name": "条件极值",
  "aliases": [
   "条件极值",
   "拉格朗日乘数法"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 86,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "多元函数的极值",
    "dur": 2115,
    "note": "对应「多元函数的极值」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mi_concept": {
  "subject": "高等数学",
  "name": "重积分的概念、性质与反常积分",
  "aliases": [
   "重积分的概念、性质与反常积分",
   "二重积分的概念",
   "二重积分的性质"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 87,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "二重积分的定义与性质",
    "dur": 2142,
    "note": "对应「二重积分的定义与性质」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mi_cart": {
  "subject": "高等数学",
  "name": "直角坐标下的二重积分",
  "aliases": [
   "直角坐标下的二重积分",
   "直角坐标二重积分",
   "二重积分直角坐标"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 88,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "二重积分｜直角坐标",
    "dur": 5321,
    "note": "对应「二重积分｜直角坐标」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mi_polar": {
  "subject": "高等数学",
  "name": "极坐标下的二重积分",
  "aliases": [
   "极坐标下的二重积分",
   "极坐标二重积分",
   "二重积分极坐标"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 89,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "二重积分｜极坐标",
    "dur": 3165,
    "note": "对应「二重积分｜极坐标」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mi_triple": {
  "subject": "高等数学",
  "name": "三重积分",
  "aliases": [
   "三重积分",
   "三重积分的计算"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 91,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "三重积分",
    "dur": 5428,
    "note": "对应「三重积分」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mi_sym": {
  "subject": "高等数学",
  "name": "重积分的对称性",
  "aliases": [
   "重积分的对称性",
   "重积分对称性",
   "二重积分对称性"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 87,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "二重积分的定义与性质",
    "dur": 2142,
    "note": "对应「二重积分的定义与性质」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mi_geom": {
  "subject": "高等数学",
  "name": "面积与体积",
  "aliases": [
   "面积与体积",
   "重积分的应用",
   "多重积分应用"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 140,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "【黑板】多重积分的应用",
    "dur": 2494,
    "note": "对应「【黑板】多重积分的应用」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mi_surface": {
  "subject": "高等数学",
  "name": "曲面面积",
  "aliases": [
   "曲面面积",
   "重积分求曲面面积"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 140,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "【黑板】多重积分的应用",
    "dur": 2494,
    "note": "对应「【黑板】多重积分的应用」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mi_centroid": {
  "subject": "高等数学",
  "name": "质心",
  "aliases": [
   "质心",
   "形心",
   "重心"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 140,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "【黑板】多重积分的应用",
    "dur": 2494,
    "note": "对应「【黑板】多重积分的应用」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mi_inertia": {
  "subject": "高等数学",
  "name": "转动惯量",
  "aliases": [
   "转动惯量",
   "惯性矩"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 140,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "【黑板】多重积分的应用",
    "dur": 2494,
    "note": "对应「【黑板】多重积分的应用」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_ci_arc": {
  "subject": "高等数学",
  "name": "对弧长的曲线积分",
  "aliases": [
   "对弧长的曲线积分",
   "第一类曲线积分",
   "第一型曲线积分"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 92,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "第一二曲线积分",
    "dur": 5767,
    "note": "对应「第一二曲线积分」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_ci_coord": {
  "subject": "高等数学",
  "name": "对坐标的曲线积分",
  "aliases": [
   "对坐标的曲线积分",
   "第二类曲线积分",
   "第二型曲线积分"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 92,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "第一二曲线积分",
    "dur": 5767,
    "note": "对应「第一二曲线积分」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_ci_green": {
  "subject": "高等数学",
  "name": "格林公式",
  "aliases": [
   "格林公式",
   "格林公式应用"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 94,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "格林公式&积分与路径无关条件",
    "dur": 3385,
    "note": "对应「格林公式&积分与路径无关条件」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_ci_path": {
  "subject": "高等数学",
  "name": "路径无关与全微分",
  "aliases": [
   "路径无关与全微分",
   "路径无关",
   "积分与路径无关",
   "全微分求积"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 94,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "格林公式&积分与路径无关条件",
    "dur": 3385,
    "note": "对应「格林公式&积分与路径无关条件」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_si_area": {
  "subject": "高等数学",
  "name": "对面积的曲面积分",
  "aliases": [
   "对面积的曲面积分",
   "第一类曲面积分",
   "第一型曲面积分"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 95,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "对面积的曲面积分",
    "dur": 3017,
    "note": "对应「对面积的曲面积分」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_si_coord": {
  "subject": "高等数学",
  "name": "对坐标的曲面积分",
  "aliases": [
   "对坐标的曲面积分",
   "第二类曲面积分",
   "第二型曲面积分"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 96,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "对坐标的曲面积分",
    "dur": 4740,
    "note": "对应「对坐标的曲面积分」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_si_gauss": {
  "subject": "高等数学",
  "name": "高斯公式",
  "aliases": [
   "高斯公式",
   "散度定理"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 98,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "高斯公式与斯托克斯公式",
    "dur": 4816,
    "note": "对应「高斯公式与斯托克斯公式」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_si_stokes": {
  "subject": "高等数学",
  "name": "斯托克斯公式",
  "aliases": [
   "斯托克斯公式",
   "旋度"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 98,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "高斯公式与斯托克斯公式",
    "dur": 4816,
    "note": "对应「高斯公式与斯托克斯公式」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_se_concept": {
  "subject": "高等数学",
  "name": "级数的概念与性质",
  "aliases": [
   "级数的概念与性质",
   "常数项级数",
   "级数的概念",
   "级数的性质"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 99,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "常数项级数的概念与性质",
    "dur": 2784,
    "note": "对应「常数项级数的概念与性质」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_se_pos": {
  "subject": "高等数学",
  "name": "正项级数判敛",
  "aliases": [
   "正项级数判敛",
   "正项级数",
   "级数敛散性"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 100,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "常数项级数的敛散性判断",
    "dur": 6515,
    "note": "对应「常数项级数的敛散性判断」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_se_alt": {
  "subject": "高等数学",
  "name": "交错级数与条件收敛",
  "aliases": [
   "交错级数与条件收敛",
   "交错级数",
   "条件收敛",
   "莱布尼茨判别法"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 100,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "常数项级数的敛散性判断",
    "dur": 6515,
    "note": "对应「常数项级数的敛散性判断」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 146,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "【黑板】交错级数",
    "dur": 1570,
    "note": "对应「【黑板】交错级数」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_se_radius": {
  "subject": "高等数学",
  "name": "幂级数的收敛半径",
  "aliases": [
   "幂级数的收敛半径",
   "收敛半径"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 101,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "幂级数（1）",
    "dur": 4553,
    "note": "对应「幂级数（1）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_se_domain": {
  "subject": "高等数学",
  "name": "幂级数的收敛域",
  "aliases": [
   "幂级数的收敛域",
   "收敛域"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 101,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "幂级数（1）",
    "dur": 4553,
    "note": "对应「幂级数（1）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_se_sum": {
  "subject": "高等数学",
  "name": "和函数",
  "aliases": [
   "和函数",
   "幂级数求和"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 102,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "幂级数（2）",
    "dur": 4679,
    "note": "对应「幂级数（2）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 148,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "【黑板】幂级数求和函数",
    "dur": 2880,
    "note": "对应「【黑板】幂级数求和函数」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_se_taylor": {
  "subject": "高等数学",
  "name": "泰勒展开与级数应用",
  "aliases": [
   "泰勒展开与级数应用",
   "泰勒展开",
   "泰勒公式",
   "泰勒级数",
   "函数的幂级数展开",
   "幂级数展开"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 103,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "函数的幂级数展开",
    "dur": 4159,
    "note": "对应「函数的幂级数展开」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 149,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "【黑板】函数的幂级数展开",
    "dur": 2386,
    "note": "对应「【黑板】函数的幂级数展开」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_vec_mixed": {
  "subject": "高等数学",
  "name": "混合积与共面",
  "aliases": [
   "混合积与共面",
   "混合积",
   "向量共面"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 71,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "70 方向角 方向余弦 数量积 向量积",
    "dur": 3790,
    "note": "对应「70 方向角 方向余弦 数量积 向量积」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_vec_proj": {
  "subject": "高等数学",
  "name": "投影直线与投影平面",
  "aliases": [
   "投影直线与投影平面",
   "投影直线",
   "投影平面",
   "平面与直线的投影"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 72,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "71 曲面方程 平面方程 直线方程",
    "dur": 5885,
    "note": "对应「71 曲面方程 平面方程 直线方程」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_vec_curve": {
  "subject": "高等数学",
  "name": "空间曲线及其投影",
  "aliases": [
   "空间曲线及其投影",
   "空间曲线",
   "空间曲线投影",
   "曲面与空间曲线"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 72,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "71 曲面方程 平面方程 直线方程",
    "dur": 5885,
    "note": "空间曲线及其投影：曲面方程（P72）与曲面基本问题（P74）",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 74,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "72 曲面基本问题 旋转曲面 柱面",
    "dur": 2927,
    "note": "空间曲线及其投影：曲面方程（P72）与曲面基本问题（P74）",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_mi_general": {
  "subject": "高等数学",
  "name": "重积分综合",
  "aliases": [
   "重积分综合",
   "二重积分综合",
   "多重积分综合"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 88,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "二重积分｜直角坐标",
    "dur": 5321,
    "note": "重积分综合：直角坐标 / 极坐标 / 三重积分按需回看",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 89,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "二重积分｜极坐标",
    "dur": 3165,
    "note": "重积分综合：直角坐标 / 极坐标 / 三重积分按需回看",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 91,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "三重积分",
    "dur": 5428,
    "note": "重积分综合：直角坐标 / 极坐标 / 三重积分按需回看",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_se_general": {
  "subject": "高等数学",
  "name": "级数综合",
  "aliases": [
   "级数综合",
   "无穷级数综合",
   "常数项级数与幂级数"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 100,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "常数项级数的敛散性判断",
    "dur": 6515,
    "note": "级数综合：常数项级数判敛 + 幂级数两讲",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 101,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "幂级数（1）",
    "dur": 4553,
    "note": "级数综合：常数项级数判敛 + 幂级数两讲",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1CAxaeHEeH",
    "p": 102,
    "t": 0,
    "title": "《高等数学》全程教学视频 2.0版【宋浩老师】",
    "author": "宋浩老师官方",
    "part": "幂级数（2）",
    "dur": 4679,
    "note": "级数综合：常数项级数判敛 + 幂级数两讲",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "a2_se_fourier": {
  "subject": "高等数学",
  "name": "傅里叶级数",
  "aliases": [
   "傅里叶级数",
   "傅里叶展开",
   "周期为2π的傅里叶级数"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1Mq4y117JJ",
    "p": 1,
    "t": 0,
    "title": "高等数学视频第140讲（精选）：5-6.1 傅里叶级数(1)。详细讲解标准形式的傅里叶级数的推导过程，并给出几个典型算例，条理清晰，通俗易懂。",
    "author": "大学数学不难学",
    "part": "5-6.1 周期为2派的傅里叶级数",
    "dur": 2034,
    "note": "对应「5-6.1 周期为2派的傅里叶级数」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "det_calc": {
  "subject": "线性代数",
  "name": "行列式的计算（对角线 / 降阶）",
  "aliases": [
   "行列式的计算（对角线 / 降阶）",
   "行列式的计算",
   "行列式计算",
   "行列式降阶",
   "降阶法",
   "对角线法则",
   "行列式"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 5,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "1.5 行列式的计算",
    "dur": 3719,
    "note": "对应「1.5 行列式的计算」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ],
  "exclude": [
   "性质",
   "展开",
   "范德蒙德",
   "克莱姆"
  ]
 },
 "det_prop": {
  "subject": "线性代数",
  "name": "行列式的性质与展开定理",
  "aliases": [
   "行列式的性质与展开定理",
   "行列式的性质",
   "行列式按行展开",
   "行列式展开定理"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 3,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "1.3 行列式的性质",
    "dur": 3842,
    "note": "对应「1.3 行列式的性质」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 4,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "1.4 行列式按行（列）展开",
    "dur": 3970,
    "note": "对应「1.4 行列式按行（列）展开」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "det_adj": {
  "subject": "线性代数",
  "name": "伴随矩阵与 |A*|",
  "aliases": [
   "伴随矩阵与 |A*|",
   "伴随矩阵",
   "方阵的伴随矩阵"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 13,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "2.3 方阵的伴随矩阵",
    "dur": 2275,
    "note": "对应「2.3 方阵的伴随矩阵」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "det_kA": {
  "subject": "线性代数",
  "name": "数乘、乘积、逆、转置的行列式",
  "aliases": [
   "数乘、乘积、逆、转置的行列式",
   "方阵的行列式",
   "数乘的行列式",
   "乘积的行列式"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 12,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "2.3 方阵的行列式",
    "dur": 972,
    "note": "对应「2.3 方阵的行列式」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "mat_concept": {
  "subject": "线性代数",
  "name": "矩阵概念、特殊矩阵与综合判断",
  "aliases": [
   "矩阵概念、特殊矩阵与综合判断",
   "矩阵的概念",
   "特殊矩阵"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 7,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "2.1 矩阵的概念",
    "dur": 1134,
    "note": "对应「2.1 矩阵的概念」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "mat_mul": {
  "subject": "线性代数",
  "name": "矩阵乘法与可乘条件",
  "aliases": [
   "矩阵乘法与可乘条件",
   "矩阵乘法",
   "矩阵的乘法",
   "矩阵可乘条件",
   "可乘条件"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 9,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "2.2 矩阵的乘法",
    "dur": 2294,
    "note": "对应「2.2 矩阵的乘法」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "mat_pow": {
  "subject": "线性代数",
  "name": "方阵的幂与多项式",
  "aliases": [
   "方阵的幂与多项式",
   "方阵的幂",
   "矩阵的幂"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 10,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "2.2 方阵的幂",
    "dur": 1600,
    "note": "对应「2.2 方阵的幂」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "mat_trans": {
  "subject": "线性代数",
  "name": "矩阵转置及其运算律",
  "aliases": [
   "矩阵转置及其运算律",
   "矩阵转置",
   "转置矩阵",
   "对称矩阵"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 11,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "2.2 矩阵的转置 对称反对陈矩阵",
    "dur": 1345,
    "note": "对应「2.2 矩阵的转置 对称反对陈矩阵」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "inv_cond": {
  "subject": "线性代数",
  "name": "可逆的充要条件与判定",
  "aliases": [
   "可逆的充要条件与判定",
   "可逆的充要条件",
   "可逆的条件",
   "矩阵可逆"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 14,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "2.3 逆矩阵",
    "dur": 5105,
    "note": "对应「2.3 逆矩阵」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "inv_calc": {
  "subject": "线性代数",
  "name": "逆矩阵的具体求法",
  "aliases": [
   "逆矩阵的具体求法",
   "逆矩阵的求法",
   "初等行变换求逆",
   "求逆矩阵"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 16,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "2.4 初等行变换法求逆矩阵",
    "dur": 1493,
    "note": "对应「2.4 初等行变换法求逆矩阵」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 14,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "2.3 逆矩阵",
    "dur": 5105,
    "note": "对应「2.3 逆矩阵」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "inv_prop": {
  "subject": "线性代数",
  "name": "逆矩阵的性质与 |A⁻¹|",
  "aliases": [
   "逆矩阵的性质与 |A⁻¹|",
   "逆矩阵的性质",
   "逆矩阵"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 14,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "2.3 逆矩阵",
    "dur": 5105,
    "note": "对应「2.3 逆矩阵」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "rank_prop": {
  "subject": "线性代数",
  "name": "秩的定义、性质与初等变换",
  "aliases": [
   "秩的定义、性质与初等变换",
   "矩阵的秩",
   "秩的性质",
   "矩阵秩的定义"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 18,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "2.6 矩阵的秩",
    "dur": 4340,
    "note": "对应「2.6 矩阵的秩」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "rank_calc": {
  "subject": "线性代数",
  "name": "矩阵求秩（行阶梯形）",
  "aliases": [
   "矩阵求秩（行阶梯形）",
   "矩阵求秩",
   "行阶梯形求秩",
   "求矩阵的秩"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 18,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "2.6 矩阵的秩",
    "dur": 4340,
    "note": "对应「2.6 矩阵的秩」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "sys_nonhomo": {
  "subject": "线性代数",
  "name": "非齐次方程组解的判定",
  "aliases": [
   "非齐次方程组解的判定",
   "非齐次",
   "非齐次方程组",
   "非齐次线性方程组",
   "线性方程组解的判定",
   "方程组解的判定",
   "解的判定"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 25,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "4.2 线性方程组解的判定",
    "dur": 2320,
    "note": "对应「4.2 线性方程组解的判定」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "sys_homo": {
  "subject": "线性代数",
  "name": "齐次方程组有非零解的条件",
  "aliases": [
   "齐次方程组有非零解的条件",
   "齐次线性方程组",
   "齐次方程组有非零解",
   "齐次方程组"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 25,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "4.2 线性方程组解的判定",
    "dur": 2320,
    "note": "对应「4.2 线性方程组解的判定」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ],
  "exclude": [
   "非齐次"
  ]
 },
 "sys_structure": {
  "subject": "线性代数",
  "name": "线性方程组解的结构",
  "aliases": [
   "线性方程组解的结构",
   "方程组解的结构",
   "基础解系"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 26,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "4.3 线性方程组解的性质与结构",
    "dur": 3780,
    "note": "对应「4.3 线性方程组解的性质与结构」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 27,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "4.4 线性方程组解的求法",
    "dur": 2552,
    "note": "对应「4.4 线性方程组解的求法」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "vec_concept": {
  "subject": "线性代数",
  "name": "向量组的概念、性质与秩",
  "aliases": [
   "向量组的概念、性质与秩",
   "向量的概念",
   "向量的线性运算",
   "线性表示",
   "向量组的秩"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 19,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "3.1 向量的概念与线性运算",
    "dur": 815,
    "note": "对应「3.1 向量的概念与线性运算」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 20,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "3.2 向量的线性组合与线性表示",
    "dur": 1459,
    "note": "对应「3.2 向量的线性组合与线性表示」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "vec_dep": {
  "subject": "线性代数",
  "name": "向量组线性相关性的判定",
  "aliases": [
   "向量组线性相关性的判定",
   "向量组线性相关性",
   "线性相关性",
   "线性相关与线性无关"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 21,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "3.3 向量组的线性相关性",
    "dur": 5117,
    "note": "对应「3.3 向量组的线性相关性」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "eig_concept": {
  "subject": "线性代数",
  "name": "特征值与特征向量的概念性质",
  "aliases": [
   "特征值与特征向量的概念性质",
   "特征值与特征向量的概念",
   "特征值与特征向量"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 28,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "5.1 特征值与特征向量的定义与求法",
    "dur": 5281,
    "note": "对应「5.1 特征值与特征向量的定义与求法」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "eig_calc": {
  "subject": "线性代数",
  "name": "特征值与特征向量的求法",
  "aliases": [
   "特征值与特征向量的求法",
   "特征值",
   "特征向量",
   "特征值和特征向量"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 28,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "5.1 特征值与特征向量的定义与求法",
    "dur": 5281,
    "note": "对应「5.1 特征值与特征向量的定义与求法」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "eig_prop": {
  "subject": "线性代数",
  "name": "特征值的性质（迹、行列式、数乘）",
  "aliases": [
   "特征值的性质（迹、行列式、数乘）",
   "特征值的性质",
   "特征值与向量的性质",
   "迹与行列式"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 29,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "5.2 特征值与向量的性质",
    "dur": 4565,
    "note": "对应「5.2 特征值与向量的性质」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "eig_diag": {
  "subject": "线性代数",
  "name": "相似对角化与相似矩阵",
  "aliases": [
   "相似对角化与相似矩阵",
   "相似对角化",
   "相似矩阵",
   "矩阵的对角化",
   "对角化"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 30,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "5.3 相似矩阵的概念与性质",
    "dur": 2255,
    "note": "对应「5.3 相似矩阵的概念与性质」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 31,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "5.4 矩阵的对角化",
    "dur": 3014,
    "note": "对应「5.4 矩阵的对角化」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "quad_matrix": {
  "subject": "线性代数",
  "name": "二次型的矩阵表示",
  "aliases": [
   "二次型的矩阵表示",
   "二次型及矩阵表示",
   "二次型"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 34,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "6.1 二次型及矩阵表示",
    "dur": 3226,
    "note": "对应「6.1 二次型及矩阵表示」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "quad_inertia": {
  "subject": "线性代数",
  "name": "惯性指数与标准形",
  "aliases": [
   "惯性指数与标准形",
   "惯性指数",
   "标准形",
   "化二次型为标准形",
   "有定性"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 35,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "6.2 化二次型为标准形",
    "dur": 3207,
    "note": "对应「6.2 化二次型为标准形」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 36,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "6.3 有定性",
    "dur": 3597,
    "note": "对应「6.3 有定性」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "quad_posdef": {
  "subject": "线性代数",
  "name": "正定二次型的判定",
  "aliases": [
   "正定二次型的判定",
   "正定二次型",
   "正定矩阵",
   "有定性判定"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 36,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "6.3 有定性",
    "dur": 3597,
    "note": "对应「6.3 有定性」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "space_sub": {
  "subject": "线性代数",
  "name": "线性空间与子空间判定",
  "aliases": [
   "线性空间与子空间判定",
   "线性空间",
   "子空间",
   "向量空间的概念"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 37,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "7.1 向量空间的概念",
    "dur": 1044,
    "note": "对应「7.1 向量空间的概念」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "space_basis": {
  "subject": "线性代数",
  "name": "基、维数与过渡矩阵",
  "aliases": [
   "基、维数与过渡矩阵",
   "基与维数",
   "基维数坐标",
   "过渡矩阵",
   "坐标变换"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 38,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "7.2 基 维数 坐标",
    "dur": 1155,
    "note": "对应「7.2 基 维数 坐标」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 39,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "7.3 基与坐标变换",
    "dur": 1870,
    "note": "对应「7.3 基与坐标变换」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "space_transform": {
  "subject": "线性代数",
  "name": "线性变换及其矩阵表示",
  "aliases": [
   "线性变换及其矩阵表示",
   "线性变换",
   "坐标变换与过渡矩阵"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV1d7wAzsE8V",
    "p": 39,
    "t": 0,
    "title": "《线性代数》教学视频 3.0版｜宋浩老师",
    "author": "宋浩老师官方",
    "part": "7.3 基与坐标变换",
    "dur": 1870,
    "note": "对应「7.3 基与坐标变换」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "kin_vt": {
  "subject": "大学物理",
  "name": "匀变速速度公式 v = v₀ + at",
  "aliases": [
   "匀变速速度公式 v = v₀ + at",
   "匀变速直线运动",
   "速度公式",
   "v=v0+at"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 3,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第3讲 速度和加速度",
    "dur": 1017,
    "note": "对应「第3讲 速度和加速度」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "kin_s": {
  "subject": "大学物理",
  "name": "匀变速位移公式与刹车问题",
  "aliases": [
   "匀变速位移公式与刹车问题",
   "匀变速位移公式",
   "位移公式",
   "刹车问题"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 4,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第4讲 运动学的两类问题(1)",
    "dur": 506,
    "note": "对应「第4讲 运动学的两类问题(1)」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "kin_eq": {
  "subject": "大学物理",
  "name": "由运动方程求速度与加速度",
  "aliases": [
   "由运动方程求速度与加速度",
   "运动学两类问题",
   "由运动学方程求导"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 4,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第4讲 运动学的两类问题(1)",
    "dur": 506,
    "note": "对应「第4讲 运动学的两类问题(1)」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 5,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第4讲 运动学的两类问题(2)",
    "dur": 212,
    "note": "对应「第4讲 运动学的两类问题(2)」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "kin_avg": {
  "subject": "大学物理",
  "name": "平均速度与平均速率",
  "aliases": [
   "平均速度与平均速率",
   "平均速度",
   "平均速率"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 2,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第2讲 质点运动学",
    "dur": 970,
    "note": "对应「第2讲 质点运动学」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 3,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第3讲 速度和加速度",
    "dur": 1017,
    "note": "对应「第3讲 速度和加速度」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "proj_circle": {
  "subject": "大学物理",
  "name": "圆周运动的角量与线量",
  "aliases": [
   "圆周运动的角量与线量",
   "圆周运动",
   "角量",
   "线量",
   "角速度与线速度"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 7,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第6讲 圆周运动及其角量描述",
    "dur": 1025,
    "note": "对应「第6讲 圆周运动及其角量描述」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "proj_oblique": {
  "subject": "大学物理",
  "name": "斜抛运动的射程与飞行时间",
  "aliases": [
   "斜抛运动的射程与飞行时间",
   "斜抛运动",
   "抛体运动"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 3,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第3讲 速度和加速度",
    "dur": 1017,
    "note": "对应「第3讲 速度和加速度」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "proj_flat": {
  "subject": "大学物理",
  "name": "平抛运动的分解与计算",
  "aliases": [
   "平抛运动的分解与计算",
   "平抛运动"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 3,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第3讲 速度和加速度",
    "dur": 1017,
    "note": "对应「第3讲 速度和加速度」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "new_fma": {
  "subject": "大学物理",
  "name": "牛顿第二定律 F = ma",
  "aliases": [
   "牛顿第二定律 F = ma",
   "牛顿第二定律",
   "牛顿定律",
   "F=ma"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 9,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第1讲 牛顿定律",
    "dur": 605,
    "note": "对应「第1讲 牛顿定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "new_system": {
  "subject": "大学物理",
  "name": "连接体问题与整体法",
  "aliases": [
   "连接体问题与整体法",
   "连接体",
   "整体法",
   "隔离法"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 11,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第3讲 牛顿定律的应用",
    "dur": 813,
    "note": "对应「第3讲 牛顿定律的应用」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "new_incline": {
  "subject": "大学物理",
  "name": "斜面受力与下滑加速度",
  "aliases": [
   "斜面受力与下滑加速度",
   "斜面受力",
   "斜面下滑"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 11,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第3讲 牛顿定律的应用",
    "dur": 813,
    "note": "对应「第3讲 牛顿定律的应用」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "fric_static": {
  "subject": "大学物理",
  "name": "静摩擦力与最大静摩擦",
  "aliases": [
   "静摩擦力与最大静摩擦",
   "静摩擦力",
   "最大静摩擦"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 10,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第2讲 力学中常见的几种力",
    "dur": 1056,
    "note": "对应「第2讲 力学中常见的几种力」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "fric_slide": {
  "subject": "大学物理",
  "name": "滑动摩擦力与动摩擦因数",
  "aliases": [
   "滑动摩擦力与动摩擦因数",
   "滑动摩擦力",
   "动摩擦因数",
   "摩擦力"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 10,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第2讲 力学中常见的几种力",
    "dur": 1056,
    "note": "对应「第2讲 力学中常见的几种力」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "fric_weight": {
  "subject": "大学物理",
  "name": "超重与失重",
  "aliases": [
   "超重与失重",
   "超重",
   "失重"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 11,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第3讲 牛顿定律的应用",
    "dur": 813,
    "note": "对应「第3讲 牛顿定律的应用」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "imp_theorem": {
  "subject": "大学物理",
  "name": "动量定理",
  "aliases": [
   "动量定理",
   "冲量与动量变化"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 13,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第5讲 动量守恒定律",
    "dur": 974,
    "note": "对应「第5讲 动量守恒定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "imp_impulse": {
  "subject": "大学物理",
  "name": "冲量的定义与计算",
  "aliases": [
   "冲量的定义与计算",
   "冲量",
   "冲量的定义"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 13,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第5讲 动量守恒定律",
    "dur": 974,
    "note": "对应「第5讲 动量守恒定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "imp_momentum": {
  "subject": "大学物理",
  "name": "动量与动量增量",
  "aliases": [
   "动量与动量增量",
   "动量",
   "动量增量"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 13,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第5讲 动量守恒定律",
    "dur": 974,
    "note": "对应「第5讲 动量守恒定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "col_energy": {
  "subject": "大学物理",
  "name": "碰撞中的机械能损失",
  "aliases": [
   "碰撞中的机械能损失",
   "碰撞能量损失",
   "机械能损失"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 13,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第5讲 动量守恒定律",
    "dur": 974,
    "note": "对应「第5讲 动量守恒定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 14,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第6讲 功和能",
    "dur": 1010,
    "note": "对应「第6讲 功和能」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "col_elastic": {
  "subject": "大学物理",
  "name": "完全弹性碰撞",
  "aliases": [
   "完全弹性碰撞",
   "弹性碰撞"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 13,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第5讲 动量守恒定律",
    "dur": 974,
    "note": "对应「第5讲 动量守恒定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "col_inelastic": {
  "subject": "大学物理",
  "name": "完全非弹性碰撞与动量守恒",
  "aliases": [
   "完全非弹性碰撞与动量守恒",
   "完全非弹性碰撞",
   "非弹性碰撞",
   "动量守恒"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 13,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第5讲 动量守恒定律",
    "dur": 974,
    "note": "对应「第5讲 动量守恒定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "work_calc": {
  "subject": "大学物理",
  "name": "功的定义与计算",
  "aliases": [
   "功的定义与计算",
   "功的定义",
   "功的计算",
   "变力做功"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 14,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第6讲 功和能",
    "dur": 1010,
    "note": "对应「第6讲 功和能」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "work_power": {
  "subject": "大学物理",
  "name": "功率",
  "aliases": [
   "功率",
   "平均功率",
   "瞬时功率"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 14,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第6讲 功和能",
    "dur": 1010,
    "note": "对应「第6讲 功和能」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "work_theorem": {
  "subject": "大学物理",
  "name": "动能定理的应用",
  "aliases": [
   "动能定理的应用",
   "动能定理"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 14,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第6讲 功和能",
    "dur": 1010,
    "note": "对应「第6讲 功和能」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "pot_gravity": {
  "subject": "大学物理",
  "name": "重力势能与势能零点",
  "aliases": [
   "重力势能与势能零点",
   "重力势能",
   "势能零点"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 15,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第7讲 机械能守恒定律",
    "dur": 329,
    "note": "对应「第7讲 机械能守恒定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "pot_elastic": {
  "subject": "大学物理",
  "name": "弹性势能",
  "aliases": [
   "弹性势能",
   "弹簧势能"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 15,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第7讲 机械能守恒定律",
    "dur": 329,
    "note": "对应「第7讲 机械能守恒定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "pot_cons": {
  "subject": "大学物理",
  "name": "机械能守恒定律",
  "aliases": [
   "机械能守恒定律",
   "机械能守恒"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 15,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第7讲 机械能守恒定律",
    "dur": 329,
    "note": "对应「第7讲 机械能守恒定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "shm_concept": {
  "subject": "大学物理",
  "name": "简谐运动的判定与平衡位置",
  "aliases": [
   "简谐运动的判定与平衡位置",
   "简谐运动",
   "简谐运动判定",
   "简谐振动判定"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 36,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "振动学基础 第1讲 简谐运动的特征和描述",
    "dur": 747,
    "note": "对应「振动学基础 第1讲 简谐运动的特征和描述」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "shm_eq": {
  "subject": "大学物理",
  "name": "振动方程与振幅、角频率、相位",
  "aliases": [
   "振动方程与振幅、角频率、相位",
   "振动方程",
   "振幅",
   "角频率",
   "相位"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 37,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "振动学基础 第2讲 简谐运动的速度和加速度 相位",
    "dur": 907,
    "note": "对应「振动学基础 第2讲 简谐运动的速度和加速度 相位」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "shm_period": {
  "subject": "大学物理",
  "name": "简谐振动的周期与频率",
  "aliases": [
   "简谐振动的周期与频率",
   "简谐振动周期",
   "简谐振动频率"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 39,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "振动学基础 第4讲 简谐运动的动力学方程",
    "dur": 1303,
    "note": "对应「振动学基础 第4讲 简谐运动的动力学方程」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "shm_energy": {
  "subject": "大学物理",
  "name": "简谐振动的能量",
  "aliases": [
   "简谐振动的能量",
   "简谐运动能量"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 40,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "振动学基础 第5讲 简谐运动的能量",
    "dur": 659,
    "note": "对应「振动学基础 第5讲 简谐运动的能量」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "pend_period": {
  "subject": "大学物理",
  "name": "单摆周期公式",
  "aliases": [
   "单摆周期公式",
   "单摆周期",
   "单摆"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 39,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "振动学基础 第4讲 简谐运动的动力学方程",
    "dur": 1303,
    "note": "对应「振动学基础 第4讲 简谐运动的动力学方程」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "pend_factor": {
  "subject": "大学物理",
  "name": "单摆周期的影响因素",
  "aliases": [
   "单摆周期的影响因素",
   "单摆周期因素"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 39,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "振动学基础 第4讲 简谐运动的动力学方程",
    "dur": 1303,
    "note": "对应「振动学基础 第4讲 简谐运动的动力学方程」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "pend_syn": {
  "subject": "大学物理",
  "name": "振动的合成",
  "aliases": [
   "振动的合成",
   "振动合成",
   "简谐运动合成",
   "同方向同频率简谐运动合成"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 41,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "振动学基础 第6讲 同方向同频率简谐运动合成",
    "dur": 1438,
    "note": "对应「振动学基础 第6讲 同方向同频率简谐运动合成」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 42,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "振动学基础 第7讲 同方向不同频率简谐运动合成 拍",
    "dur": 614,
    "note": "对应「振动学基础 第7讲 同方向不同频率简谐运动合成 拍」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "rig_torque": {
  "subject": "大学物理",
  "name": "转动定律与力矩",
  "aliases": [
   "转动定律与力矩",
   "转动定律",
   "力矩",
   "刚体定轴转动定律"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 18,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第2讲 刚体定轴转动定律",
    "dur": 854,
    "note": "对应「第2讲 刚体定轴转动定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "rig_inertia": {
  "subject": "大学物理",
  "name": "转动惯量的计算",
  "aliases": [
   "转动惯量的计算",
   "转动惯量"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 19,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第3讲 刚体的转动惯量",
    "dur": 1064,
    "note": "对应「第3讲 刚体的转动惯量」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "rig_parallel": {
  "subject": "大学物理",
  "name": "平行轴定理",
  "aliases": [
   "平行轴定理",
   "平行轴定理（考点）"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 19,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第3讲 刚体的转动惯量",
    "dur": 1064,
    "note": "对应「第3讲 刚体的转动惯量」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "rig_angular": {
  "subject": "大学物理",
  "name": "角动量与角动量守恒",
  "aliases": [
   "角动量与角动量守恒",
   "角动量",
   "角动量守恒",
   "角动量定理"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 21,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第5讲 角动量定理及角动量守恒定律",
    "dur": 897,
    "note": "对应「第5讲 角动量定理及角动量守恒定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "cmp_multi": {
  "subject": "大学物理",
  "name": "多过程力学综合",
  "aliases": [
   "多过程力学综合",
   "力学综合"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 13,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第5讲 动量守恒定律",
    "dur": 974,
    "note": "对应「第5讲 动量守恒定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 14,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第6讲 功和能",
    "dur": 1010,
    "note": "对应「第6讲 功和能」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "cmp_energy_momentum": {
  "subject": "大学物理",
  "name": "动量与能量综合问题",
  "aliases": [
   "动量与能量综合问题",
   "动量与能量综合",
   "动量能量综合"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 13,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第5讲 动量守恒定律",
    "dur": 974,
    "note": "对应「第5讲 动量守恒定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 14,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "第6讲 功和能",
    "dur": 1010,
    "note": "对应「第6讲 功和能」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "gas_concept": {
  "subject": "大学物理",
  "name": "分子动理论基本概念",
  "aliases": [
   "分子动理论基本概念",
   "分子动理论",
   "气体动理论基本概念"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 64,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "气体动理论 第1讲 气体动理论的基本概念",
    "dur": 553,
    "note": "对应「气体动理论 第1讲 气体动理论的基本概念」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "gas_state": {
  "subject": "大学物理",
  "name": "理想气体状态方程与宏观量",
  "aliases": [
   "理想气体状态方程与宏观量",
   "理想气体状态方程",
   "状态方程"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 64,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "气体动理论 第1讲 气体动理论的基本概念",
    "dur": 553,
    "note": "对应「气体动理论 第1讲 气体动理论的基本概念」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 68,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "气体动理论 第5讲 理想气体的压强公式",
    "dur": 744,
    "note": "对应「气体动理论 第5讲 理想气体的压强公式」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "gas_energy": {
  "subject": "大学物理",
  "name": "自由度、能量均分与内能",
  "aliases": [
   "自由度、能量均分与内能",
   "能量均分",
   "自由度",
   "内能"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 71,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "气体动理论 第8讲 能量按自由度均分原理",
    "dur": 566,
    "note": "对应「气体动理论 第8讲 能量按自由度均分原理」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "gas_speed": {
  "subject": "大学物理",
  "name": "分子速率分布与特征速率",
  "aliases": [
   "分子速率分布与特征速率",
   "速率分布",
   "麦克斯韦速率分布",
   "三种统计速率",
   "最概然速率"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 65,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "气体动理论 第2讲 麦克斯韦速率分布",
    "dur": 599,
    "note": "对应「气体动理论 第2讲 麦克斯韦速率分布」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 66,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "气体动理论 第3讲 三个统计速率",
    "dur": 487,
    "note": "对应「气体动理论 第3讲 三个统计速率」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "gas_collision": {
  "subject": "大学物理",
  "name": "平均自由程与碰撞频率",
  "aliases": [
   "平均自由程与碰撞频率",
   "平均自由程",
   "平均碰撞频率"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 72,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "气体动理论 第9讲 气体分子的平均碰撞频率和平均自由程",
    "dur": 489,
    "note": "对应「气体动理论 第9讲 气体分子的平均碰撞频率和平均自由程」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "th_equilibrium": {
  "subject": "大学物理",
  "name": "热平衡与温度概念",
  "aliases": [
   "热平衡与温度概念",
   "热平衡",
   "温度概念",
   "平衡态"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 55,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "热力学基础 第1讲 热力学基本概念",
    "dur": 794,
    "note": "对应「热力学基础 第1讲 热力学基本概念」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "th_first": {
  "subject": "大学物理",
  "name": "热力学第一定律",
  "aliases": [
   "热力学第一定律",
   "热一律"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 56,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "热力学基础 第2讲 热力学第一定律",
    "dur": 704,
    "note": "对应「热力学基础 第2讲 热力学第一定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "th_capacity": {
  "subject": "大学物理",
  "name": "热容与摩尔热容",
  "aliases": [
   "热容与摩尔热容",
   "热容",
   "摩尔热容"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 57,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "热力学基础 第3讲 准静态过程中的等体过程",
    "dur": 309,
    "note": "对应「热力学基础 第3讲 准静态过程中的等体过程」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 58,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "热力学基础 第4讲 准静态过程中的等压过程",
    "dur": 311,
    "note": "对应「热力学基础 第4讲 准静态过程中的等压过程」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "th_process": {
  "subject": "大学物理",
  "name": "等值过程与绝热过程",
  "aliases": [
   "等值过程与绝热过程",
   "等值过程",
   "等体过程",
   "等温过程",
   "绝热过程"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 57,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "热力学基础 第3讲 准静态过程中的等体过程",
    "dur": 309,
    "note": "等体 / 等温 / 绝热过程（等压过程见热容条目的 P58）",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 59,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "热力学基础 第5讲 准静态过程中的等温过程",
    "dur": 974,
    "note": "等体 / 等温 / 绝热过程（等压过程见热容条目的 P58）",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 60,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "热力学基础 第6讲 准静态过程中的绝热过程",
    "dur": 754,
    "note": "等体 / 等温 / 绝热过程（等压过程见热容条目的 P58）",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "th_work": {
  "subject": "大学物理",
  "name": "气体做功的计算",
  "aliases": [
   "气体做功的计算",
   "气体做功",
   "体积功"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 56,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "热力学基础 第2讲 热力学第一定律",
    "dur": 704,
    "note": "对应「热力学基础 第2讲 热力学第一定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 58,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "热力学基础 第4讲 准静态过程中的等压过程",
    "dur": 311,
    "note": "对应「热力学基础 第4讲 准静态过程中的等压过程」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "th_cycle": {
  "subject": "大学物理",
  "name": "循环过程与热机效率",
  "aliases": [
   "循环过程与热机效率",
   "循环过程",
   "热机效率"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 61,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "热力学基础 第7讲 循环过程",
    "dur": 737,
    "note": "对应「热力学基础 第7讲 循环过程」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 62,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "热力学基础 第8讲 卡诺循环",
    "dur": 732,
    "note": "对应「热力学基础 第8讲 卡诺循环」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "th_carnot": {
  "subject": "大学物理",
  "name": "卡诺定理与制冷机",
  "aliases": [
   "卡诺定理与制冷机",
   "卡诺定理",
   "卡诺循环",
   "制冷机"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 62,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "热力学基础 第8讲 卡诺循环",
    "dur": 732,
    "note": "对应「热力学基础 第8讲 卡诺循环」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 63,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "热力学基础 第9讲 热力学第二定律",
    "dur": 857,
    "note": "对应「热力学基础 第9讲 热力学第二定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "th_second": {
  "subject": "大学物理",
  "name": "热力学第二定律的表述",
  "aliases": [
   "热力学第二定律的表述",
   "热力学第二定律",
   "热二律"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 63,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "热力学基础 第9讲 热力学第二定律",
    "dur": 857,
    "note": "对应「热力学基础 第9讲 热力学第二定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "th_entropy": {
  "subject": "大学物理",
  "name": "熵与熵增原理",
  "aliases": [
   "熵与熵增原理",
   "熵",
   "熵增原理",
   "克劳修斯熵"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 73,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "气体动理论 第10讲 熵与热力学第二定律",
    "dur": 422,
    "note": "对应「气体动理论 第10讲 熵与热力学第二定律」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV16t411u7p2",
    "p": 74,
    "t": 0,
    "title": "高清20普物《大学物理》（全）含配套讲义 同济大学",
    "author": "兄弟今天学习了没",
    "part": "气体动理论 第11讲 克劳修斯熵",
    "dur": 932,
    "note": "对应「气体动理论 第11讲 克劳修斯熵」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "chem_mole": {
  "subject": "大学化学",
  "name": "物质的量与化学计量",
  "aliases": [
   "物质的量与化学计量",
   "物质的量",
   "摩尔",
   "化学计量"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 2,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "2 1.2化学中的计量",
    "dur": 1717,
    "note": "对应「2 1.2化学中的计量」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 3,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "3 1.3化学反应中的质量关系",
    "dur": 796,
    "note": "对应「3 1.3化学反应中的质量关系」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "chem_solution": {
  "subject": "大学化学",
  "name": "溶液与浓度",
  "aliases": [
   "溶液与浓度",
   "溶液",
   "浓度",
   "溶液浓度"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 2,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "2 1.2化学中的计量",
    "dur": 1717,
    "note": "对应「2 1.2化学中的计量」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 13,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "13 3.1水的解离反应和溶液的酸碱性",
    "dur": 1739,
    "note": "对应「13 3.1水的解离反应和溶液的酸碱性」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "chem_thermo": {
  "subject": "大学化学",
  "name": "化学热力学与自发判断",
  "aliases": [
   "化学热力学与自发判断",
   "化学热力学",
   "吉布斯自由能",
   "自发判断",
   "反应方向"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 7,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "7 2.1化学反应方向和吉布斯自由能变（1）",
    "dur": 1976,
    "note": "对应「7 2.1化学反应方向和吉布斯自由能变（1）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 8,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "8 2.2化学反应方向和吉布斯自由能变（2）",
    "dur": 868,
    "note": "对应「8 2.2化学反应方向和吉布斯自由能变（2）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "chem_rate": {
  "subject": "大学化学",
  "name": "反应速率与活化能",
  "aliases": [
   "反应速率与活化能",
   "反应速率",
   "活化能",
   "化学反应速率"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 9,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "9 2.3化学反应速率（1）",
    "dur": 1516,
    "note": "对应「9 2.3化学反应速率（1）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 10,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "10 2.4化学反应速率（2）",
    "dur": 1866,
    "note": "对应「10 2.4化学反应速率（2）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "chem_equilibrium": {
  "subject": "大学化学",
  "name": "化学平衡移动与平衡常数",
  "aliases": [
   "化学平衡移动与平衡常数",
   "化学平衡",
   "平衡常数",
   "平衡移动"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 11,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "11 2.5化学反应限度",
    "dur": 2388,
    "note": "对应「11 2.5化学反应限度」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 12,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "12 2.6化学平衡的移动",
    "dur": 1996,
    "note": "对应「12 2.6化学平衡的移动」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "chem_acid": {
  "subject": "大学化学",
  "name": "酸碱电离与 pH",
  "aliases": [
   "酸碱电离与 pH",
   "酸碱电离",
   "酸碱平衡",
   "pH",
   "溶液的酸碱性"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 13,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "13 3.1水的解离反应和溶液的酸碱性",
    "dur": 1739,
    "note": "对应「13 3.1水的解离反应和溶液的酸碱性」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 14,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "14 3.2弱电解质的解离反应 1",
    "dur": 2391,
    "note": "对应「14 3.2弱电解质的解离反应 1」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "chem_redox": {
  "subject": "大学化学",
  "name": "氧化还原与化合价",
  "aliases": [
   "氧化还原与化合价",
   "氧化还原",
   "氧化还原反应",
   "化合价"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 20,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "20 4.1氧化还原反应的基本概念",
    "dur": 1278,
    "note": "对应「20 4.1氧化还原反应的基本概念」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 21,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "21 4.2氧化还原反应方程式的配平",
    "dur": 2041,
    "note": "对应「21 4.2氧化还原反应方程式的配平」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "chem_electro": {
  "subject": "大学化学",
  "name": "电化学与电池",
  "aliases": [
   "电化学与电池",
   "电化学",
   "电池",
   "电极电势",
   "原电池"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 22,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "22 4.3电极电势 1",
    "dur": 2011,
    "note": "对应「22 4.3电极电势 1」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 26,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "26 4.7氧化还原反应的方向和限度",
    "dur": 1900,
    "note": "对应「26 4.7氧化还原反应的方向和限度」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "chem_atomic": {
  "subject": "大学化学",
  "name": "原子结构与周期律",
  "aliases": [
   "原子结构与周期律",
   "原子结构",
   "周期律",
   "元素周期律"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 29,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "29 5.2原子结构的近代概念（1）",
    "dur": 1714,
    "note": "对应「29 5.2原子结构的近代概念（1）」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 33,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "33 5.6原子性质的周期性",
    "dur": 2890,
    "note": "对应「33 5.6原子性质的周期性」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "chem_bond": {
  "subject": "大学化学",
  "name": "化学键与分子极性",
  "aliases": [
   "化学键与分子极性",
   "化学键",
   "分子极性",
   "杂化轨道"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 34,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "34 6.1键参数",
    "dur": 611,
    "note": "对应「34 6.1键参数」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 35,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "35 6.2价键理论",
    "dur": 2093,
    "note": "对应「35 6.2价键理论」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 38,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "38 6.3杂化轨道理论",
    "dur": 1812,
    "note": "对应「38 6.3杂化轨道理论」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "chem_coord": {
  "subject": "大学化学",
  "name": "配合物与配位化学",
  "aliases": [
   "配合物与配位化学",
   "配合物",
   "配位化学",
   "配位化合物"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 45,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "45 8.1配合物的基本概念",
    "dur": 2092,
    "note": "对应「45 8.1配合物的基本概念」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 46,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "46 8.2配合物的化学键理论-价键理论",
    "dur": 2686,
    "note": "对应「46 8.2配合物的化学键理论-价键理论」整节",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 },
 "chem_misc": {
  "subject": "大学化学",
  "name": "化学综合判断",
  "aliases": [
   "化学综合判断",
   "化学综合",
   "化学常识",
   "综合判断"
  ],
  "videos": [
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 1,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "1 1.1绪论",
    "dur": 630,
    "note": "综合题跨章节：绪论与化学计量是基础，具体题按题目章节回看",
    "verified": true,
    "checkedAt": "2026-12-20"
   },
   {
    "platform": "bilibili",
    "bvid": "BV19DN16YEt1",
    "p": 2,
    "t": 0,
    "title": "《无机化学》【天津大学完整版公开课】配套宋天佑第五版上下册全章节精讲，原子结构、配位化学、元素化学专题深度授课，平衡计算、物质推断大题完整解析，化工化学大一期末",
    "author": "数据结构与算法",
    "part": "2 1.2化学中的计量",
    "dur": 1717,
    "note": "综合题跨章节：绪论与化学计量是基础，具体题按题目章节回看",
    "verified": true,
    "checkedAt": "2026-12-20"
   }
  ]
 }
};

function teachNorm(s){
  return String(s == null ? '' : s).replace(/[\s\u3000（）()·、，,：:．.\-_—–/／【】\[\]"'“”‘’]/g, '').toLowerCase();
}
function teachVideoUrl(v){
  if (!v || !v.bvid) return '';
  var url = 'https://www.bilibili.com/video/' + v.bvid;
  var qs = [];
  if (Number(v.p) > 0) qs.push('p=' + Number(v.p));
  if (Number(v.t) > 0) qs.push('t=' + Number(v.t));
  return url + (qs.length ? '?' + qs.join('&') : '');
}
function teachFmtTime(sec){
  sec = Math.max(0, Math.floor(Number(sec) || 0));
  var m = Math.floor(sec / 60), s = sec % 60;
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}
function teachStamp(v){
  if (!v) return '';
  var ps = Number(v.p) > 0 ? ('P' + Number(v.p)) : '';
  if (Number(v.t) > 0) return (ps ? ps + ' · ' : '') + teachFmtTime(v.t);
  return ps + (v.part ? ' · ' + v.part : '');
}
function teachRefOf(atom, kp, subject){
  atom = String(atom || '').trim(); kp = String(kp || '').trim(); subject = String(subject || '').trim();
  if (atom && TEACH_REFS[atom]) return [atom, TEACH_REFS[atom]];
  var texts = [atom, kp].filter(Boolean);
  if (!texts.length) return null;
  var ids = Object.keys(TEACH_REFS);
  for (var ti = 0; ti < texts.length; ti++) {
    var nt = teachNorm(texts[ti]); if (!nt) continue;
    for (var i = 0; i < ids.length; i++) {
      var e = TEACH_REFS[ids[i]];
      if (subject && e.subject && e.subject !== subject) continue;
      if (teachNorm(e.name) === nt) return [ids[i], e];
      var al = e.aliases || [];
      for (var j = 0; j < al.length; j++) if (teachNorm(al[j]) === nt) return [ids[i], e];
    }
  }
  for (var t2 = 0; t2 < texts.length; t2++) {
    var n2 = teachNorm(texts[t2]); if (!n2) continue;
    var best = null, bestLen = 0;
    for (var k = 0; k < ids.length; k++) {
      var e2 = TEACH_REFS[ids[k]];
      if (subject && e2.subject && e2.subject !== subject) continue;
      var ex = e2.exclude || [];
      var hitEx = false; for (var x = 0; x < ex.length; x++) if (n2.indexOf(teachNorm(ex[x])) >= 0) { hitEx = true; break; }
      if (hitEx) continue;
      var keys = [e2.name].concat(e2.aliases || []);
      for (var y = 0; y < keys.length; y++) {
        var nk = teachNorm(keys[y]);
        if (nk.length >= 2 && n2.indexOf(nk) >= 0 && nk.length > bestLen) { bestLen = nk.length; best = [ids[k], e2]; }
      }
    }
    if (best) return best;
  }
  return null;
}
function teachRefPayload(ref){
  if (!ref) return null;
  var rid = ref[0], e = ref[1], videos = [];
  (e.videos || []).slice(0, 3).forEach(function(v){
    var url = teachVideoUrl(v); if (!url) return;
    videos.push({ platform: v.platform || 'bilibili', bvid: v.bvid || '', p: Number(v.p) || 0, t: Number(v.t) || 0,
      url: url, stamp: teachStamp(v), title: v.title || '', author: v.author || '',
      part: v.part || '', note: v.note || '', dur: Number(v.dur) || 0,
      verified: !!v.verified, checkedAt: v.checkedAt || '' });
  });
  if (!videos.length) return null;
  return { atom: rid, subject: e.subject || '', name: e.name || '', tags: (e.aliases || []).slice(), videos: videos };
}
function teachRefFor(atom, kp, subject){ return teachRefPayload(teachRefOf(atom, kp, subject)); }
/* 一行安静的网课参考（放在提示卡 / 补讲 / 详解旁）。没命中返回空串，界面不留空行。 */
function teachRefHTML(atom, kp, subject, label){
  var p = teachRefFor(atom, kp, subject);
  if (!p || !p.videos || !p.videos.length) return '';
  var v = p.videos[0];
  var mins = v.dur ? Math.max(1, Math.round(v.dur / 60)) : 0;
  var meta = escS(p.name) + ' · ' + escS(v.stamp) + (mins ? '（约 ' + mins + ' 分钟）' : '');
  var more = p.videos.length > 1 ? '<span class="tr-more">共 ' + p.videos.length + ' 段可选</span>' : '';
  return '<div class="teach-ref" data-teachref="' + escS(p.atom) + '">' +
    '<span class="tr-ic">▶</span>' +
    '<span class="tr-body"><a class="tr-link" href="' + escS(v.url) + '" target="_blank" rel="noopener noreferrer">' +
      escS(label || '还没弄懂？看网课这一段') + ' ↗</a>' + more + '</span>' +
    '<span class="tr-meta">' + meta + ' · ' + escS(v.author || 'B站') + '</span></div>';
}
