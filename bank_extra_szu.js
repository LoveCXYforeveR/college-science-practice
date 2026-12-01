// 自动生成：SZU 期中复习资料 OCR 导入（单独声明，可整体移除）
// 源：C:/Users/L/Desktop/SZU期中复习资料24年下  工具：workbuddy-pdf --ocr + tesseract chi_sim
// 说明：OCR 噪声原样保留，atom 为尽力而为映射，需人工抽检修正。
var BANK_EXTRA_SZU = {
  "大学物理": [
    {
      "id": "phy_linear",
      "name": "直线运动",
      "questions": [
        {
          "type": "judge",
          "q": "设质点 t 时刻的位矢为 r = x i + y j，此时该质点的速率为 (dx/dt)² + (dy/dt)² 的平方根。（ A ）",
          "options": {
            "A": "正确",
            "B": "错误"
          },
          "answer": "A",
          "explanation": "",
          "src": "szu-ocr-phy"
        },
        {
          "type": "judge",
          "q": "质点做圆周运动时，它的加速度方向一定指向圆心。（ B ）",
          "options": {
            "A": "正确",
            "B": "错误"
          },
          "answer": "B",
          "explanation": "",
          "src": "szu-ocr-phy"
        },
        {
          "type": "single",
          "q": "一质点沿 x 轴运动，其速度与时间的关系为 v = 4 + t²（v 的单位为 m/s，t 的单位为 s），当 t = 0s 时，质点位于 x = 12 m 处，则质点的运动方程为（ C ）",
          "options": {
            "A": "x = 4t + (1/3)t³ − 12",
            "B": "x = 2t",
            "C": "x = 4t + (1/3)t³ + 12",
            "D": "x = 4t + (1/2)t²"
          },
          "answer": "C",
          "explanation": "",
          "src": "szu-ocr-phy"
        },
        {
          "type": "single",
          "q": "对一质点施以恒定合外力，则该质点（ D ）",
          "options": {
            "A": "沿着恒定合外力的方向运动",
            "B": "速率变得越来越大",
            "C": "一定做匀变速直线运动",
            "D": "速度变化的方向与恒定合外力的方向相同"
          },
          "answer": "D",
          "explanation": "",
          "src": "szu-ocr-phy"
        },
        {
          "type": "single",
          "q": "一物体（质点）沿固定的圆弧形光滑轨道由静止下滑, 在下滑过程中,（　）。",
          "options": {
            "A": "它的加速度方向永远指向圆心, 其速率保持不变",
            "B": "它受到的轨道的作用力的大小不断增加",
            "C": "它受到的合外力大小变化, 方向永远指向圆心",
            "D": "它受到的合外力大小不变, 其速率不断增加"
          },
          "answer": "B",
          "explanation": "下滑中速率增大, 向心加速度 $\\frac{v^{2}}{R}$ 增大；轨道支持力 $N=mg\\cos\\theta+\\frac{mv^{2}}{R}$ 随速率增大而增大。合外力还包含切向分量, 不指向圆心。",
          "src": "szu-ocr-phy"
        },
        {
          "type": "single",
          "q": "关于力矩, 下列说法中正确的是（　）。",
          "options": {
            "A": "对某一定轴的力矩大小与力的作用方向无关",
            "B": "对某一定轴的力矩大小与力的作用点位置无关",
            "C": "一对作用力和反作用力对同一轴的力矩之和不为零",
            "D": "对绕某一定轴转动刚体而言, 内力矩不改变刚体的角加速度"
          },
          "answer": "D",
          "explanation": "内力矩成对出现且对同一轴之和为零, 不改变刚体的角加速度；力矩大小与力的大小、方向及作用点都有关。",
          "src": "szu-ocr-phy"
        }
      ]
    },
    {
      "id": "phy_potential",
      "name": "势能与机械能守恒",
      "questions": [
        {
          "type": "judge",
          "q": "质点系机械能的改变与保守内力无关。（ A ）",
          "options": {
            "A": "正确",
            "B": "错误"
          },
          "answer": "A",
          "explanation": "",
          "src": "szu-ocr-phy"
        },
        {
          "type": "solve",
          "q": "六、计算题（18 分）质量为 m 的物体置于倾角为 30° 的固定斜面上，初始时刻以初速度 v₀ 从 A 点沿斜面下滑，到达 B 点时与轻质弹簧接触，弹簧被压缩至 C 点时物体相对斜面静止，此后在弹簧作用下再次沿斜面上滑。已知 AB = l₀，BC = l₀/3，摩擦力大小为所受重力的 1/4 倍，重力加速度为 g，初速度 v₀ = √(g l₀)，求弹簧的劲度系数 k 与弹簧恢复原长时物体相对 C 点沿斜面上滑的最大距离。",
          "options": {},
          "answer": "",
          "explanation": "以物体、地球、弹簧为系统，斜面支持力与摩擦力为外力，重力与弹性力为保守内力，以 C 点为重力势能零点。 A 点初态机械能 E_A = ½m v₀² + mg·(4l₀/3)·sin30° = ½m(g l₀) + (2/3)m g l₀ = (7/6)m g l₀。 C 点末态（静止）机械能 E_C = ½k(l₀/3)² = (1/18)k l₀²；摩擦力做功 W_f = −(1/4)mg·(4l₀/3) = −(1/3)m g l₀。 由功能原理 E_C = E_A + W_f 得 (1/18)k l₀² = (5/6)m g l₀，解得 k = 15mg/l₀。 设再次上滑至最高点时与 C 点距离为 l（沿斜面），此时 E_C = (1/18)k l₀² = (5/6)m g l₀，最高点机械能 E_D = mg·l·sin30° = (1/2)m g l，上滑摩擦做功 W_f' = −(1/4)mg·l。 由 E_D = E_C + W_f' 得 (1/2)m g l = (5/6)m g l₀ − (1/4)m g l，即 (3/4)l = (5/6)l₀，解得 l = (10/9)l₀。",
          "src": "szu-ocr-phy"
        }
      ]
    },
    {
      "id": "phy_rigid",
      "name": "刚体转动与角动量",
      "questions": [
        {
          "type": "judge",
          "q": "角动量的量纲为 LT⁻¹。（ B ）",
          "options": {
            "A": "正确",
            "B": "错误"
          },
          "answer": "B",
          "explanation": "",
          "src": "szu-ocr-phy"
        },
        {
          "type": "judge",
          "q": "对某个定轴转动刚体而言，内力矩不改变刚体的角速度。（ A ）",
          "options": {
            "A": "正确",
            "B": "错误"
          },
          "answer": "A",
          "explanation": "",
          "src": "szu-ocr-phy"
        },
        {
          "type": "judge",
          "q": "做定轴转动的刚体，其上各点的角速度都是相同的。（ A ）",
          "options": {
            "A": "正确",
            "B": "错误"
          },
          "answer": "A",
          "explanation": "",
          "src": "szu-ocr-phy"
        },
        {
          "type": "solve",
          "q": "五、计算题（14 分）半径为 r、转动惯量为 J 的定滑轮 A 可绕水平光滑轴 O 转动，轮上缠绕不能伸长的轻绳，绳一端系有质量为 m 的物体 B，B 可在倾角为 θ 的光滑固定斜面上滑动，求 B 的加速度大小与绳中张力大小。",
          "options": {},
          "answer": "",
          "explanation": "对物体 B 沿斜面方向由牛顿第二定律有 mg sinθ − T = ma；对定滑轮 A 由刚体定轴转动定律有 Tr = Jα；加速度与角加速度满足 a = rα。 联立解得 B 的加速度 a = [m r² / (m r² + J)] g sinθ，方向沿斜面向下；绳中张力 T = [J / (m r² + J)] m g sinθ。",
          "src": "szu-ocr-phy"
        },
        {
          "type": "single",
          "q": "影响刚体转动惯量的因素, 下列说法中**不正确**的是（　）。",
          "options": {
            "A": "与外力矩的作用大小有关",
            "B": "与刚体的几何形状有关",
            "C": "与转轴的位置有关",
            "D": "与刚体的体密度有关"
          },
          "answer": "A",
          "explanation": "转动惯量 $J=\\int r^{2}\\,dm$ 只取决于质量大小、质量分布（形状、密度）和转轴位置, 与外力矩无关。",
          "src": "szu-ocr-phy"
        },
        {
          "type": "single",
          "q": "均匀细棒 $OA$ 可绕垂直纸面的固定光滑轴 $O$ 转动。细棒从水平位置由静止开始自由下落, 摆动到竖直位置的过程中, 下述说法中正确的是（　）。",
          "options": {
            "A": "角速度从小到大, 角加速度不变",
            "B": "角速度从小到大, 角加速度从小到大",
            "C": "角速度从小到大, 角加速度从大到小",
            "D": "角速度不变, 角加速度不变"
          },
          "answer": "C",
          "explanation": "重力矩 $M=mg\\frac{L}{2}\\cos\\theta$ 随下摆角 $\\theta$ 增大而减小, 故角加速度 $\\alpha=\\frac{M}{J}$ 从大到小；而重力矩始终做正功, 角速度从小到大。",
          "src": "szu-ocr-phy"
        }
      ]
    },
    {
      "id": "phy_work",
      "name": "功与动能定理",
      "questions": [
        {
          "type": "judge",
          "q": "保守力做功只与系统的始末位置有关，而与其运动的路径无关。（ A ）",
          "options": {
            "A": "正确",
            "B": "错误"
          },
          "answer": "A",
          "explanation": "",
          "src": "szu-ocr-phy"
        },
        {
          "type": "judge",
          "q": "一对作用力和反作用力所做功的代数和一定为零。（ B ）",
          "options": {
            "A": "正确",
            "B": "错误"
          },
          "answer": "B",
          "explanation": "",
          "src": "szu-ocr-phy"
        },
        {
          "type": "single",
          "q": "一质量为 m = 1kg 的物体，在外力 F = bt i + ct j（其中 b、c 为常数）的作用下，由静止开始运动，则 t 时刻此力所做功的瞬时功率为（ D ）",
          "options": {
            "A": "bt + (1/2)ct²",
            "B": "bt + (1/3)ct²",
            "C": "bt² + (1/2)ct²",
            "D": "b²t + (1/2)c²t³"
          },
          "answer": "D",
          "explanation": "",
          "src": "szu-ocr-phy"
        },
        {
          "type": "single",
          "q": "若质量分别为 m₁ 和 m₂ 的两点间的距离由 r₁ 变为 r₂，已知引力常数为 G，则万有引力所作的功为（ A ）",
          "options": {
            "A": "Gm₁m₂(1/r₂ − 1/r₁)",
            "B": "Gm₁m₂(1/r₁ − 1/r₂)",
            "C": "Gm₁m₂(1/r₂² − 1/r₁²)",
            "D": "Gm₁m₂(1/r₁² − 1/r₂²)"
          },
          "answer": "A",
          "explanation": "",
          "src": "szu-ocr-phy"
        },
        {
          "type": "single",
          "q": "下列说法中正确的是（　）。",
          "options": {
            "A": "质点组总动量的改变与内力有关",
            "B": "质点组总动能的改变与内力做功无关",
            "C": "质点组机械能的改变与合外力做功无关",
            "D": "质点组机械能的改变与保守内力做功无关"
          },
          "answer": "D",
          "explanation": "保守内力的功已计入势能变化, 故机械能的改变只与非保守力（含外力与非保守内力）做功有关, 与保守内力做功无关。总动量改变只取决于外力；总动能的改变与内力做功有关。",
          "src": "szu-ocr-phy"
        }
      ]
    },
    {
      "id": "phy_impulse",
      "name": "动量定理与冲量",
      "questions": [
        {
          "type": "judge",
          "q": "质点所受合外力的冲量方向与质点动量变化的方向相同。（ A ）",
          "options": {
            "A": "正确",
            "B": "错误"
          },
          "answer": "A",
          "explanation": "",
          "src": "szu-ocr-phy"
        }
      ]
    },
    {
      "id": "phy_projectile",
      "name": "抛体运动与圆周运动",
      "questions": [
        {
          "type": "single",
          "q": "一质点在平面上做圆周运动，其瞬时速度为 v，瞬时速率为 v，某段时间内的平均速度为 v̄，平均速率为 v̄，它们之间的关系是（ D ）",
          "options": {
            "A": "|v| = v，|v̄| = v̄",
            "B": "|v| ≠ v，|v̄| = v̄",
            "C": "|v| ≠ v，|v̄| ≠ v̄",
            "D": "|v| = v，|v̄| ≠ v̄"
          },
          "answer": "D",
          "explanation": "",
          "src": "szu-ocr-phy"
        },
        {
          "type": "solve",
          "q": "三、计算题（16 分）一质点在半径为 r = 1m 的圆周上运动，其角坐标为 θ = 3 + t²，式中 θ 单位为 rad，t 的单位为 s。求 t = 1s 时角速度 ω 的大小，t = 2s 时法向加速度 aₙ 与切向加速度 aₜ 的大小，以及切向加速度大小恰好等于法向加速度大小时的角位置 θ。",
          "options": {},
          "answer": "",
          "explanation": "由 θ = 3 + t² 得角速度 ω = dθ/dt = 2t，故 t = 1s 时 ω = 2 rad·s⁻¹。 法向加速度 aₙ = rω² = 4rt²，t = 2s 时取 r = 1m 得 aₙ = 16 m·s⁻²；切向加速度 aₜ = rα = r·(dω/dt) = 2r = 2 m·s⁻²。 令 aₜ = aₙ，即 2r = 4rt²（r≠0），得 t = √2/2 s，此刻角位置 θ = 3 + t² = 3.5 rad。",
          "src": "szu-ocr-phy"
        },
        {
          "type": "single",
          "q": "质点做圆周运动时, 它的（　）。",
          "options": {
            "A": "切向加速度一定改变, 法向加速度也改变",
            "B": "切向加速度可能不变, 法向加速度一定改变",
            "C": "切向加速度可能不变, 法向加速度不变",
            "D": "切向加速度一定不变, 法向加速度不变"
          },
          "answer": "B",
          "explanation": "法向加速度 $a_n=\\frac{v^{2}}{R}$ 方向始终指向圆心, 随位置变化, 一定改变；切向加速度 $a_t=\\frac{dv}{dt}$ 在匀变速圆周运动中不变, 故只是「可能不变」。",
          "src": "szu-ocr-phy"
        }
      ]
    },
    {
      "id": "phy_friction",
      "name": "摩擦力与超重失重",
      "questions": [
        {
          "type": "single",
          "q": "一路面水平的公路，转弯处轨道半径为 R，汽车轮胎与路面间的摩擦因数为 μ，要使汽车不至于发生侧向打滑，汽车在该处的行驶速率（ B ）",
          "options": {
            "A": "不得小于 √(μgR)",
            "B": "不得大于 √(μgR)",
            "C": "必须等于 √(μgR)",
            "D": "由汽车的质量决定"
          },
          "answer": "B",
          "explanation": "",
          "src": "szu-ocr-phy"
        },
        {
          "type": "single",
          "q": "用水平力 $F_N$ 把一个物体压着靠在粗糙的竖直墙面上保持静止。当 $F_N$ 逐渐增大时, 物体所受的静摩擦力 $F_f$ 的大小（　）。",
          "options": {
            "A": "不为零, 但保持不变",
            "B": "随着水平力 $F_N$ 成正比地增大",
            "C": "随着水平力 $F_N$ 成反比地增大",
            "D": "先随着水平力 $F_N$ 增大, 达到某一最大值后, 保持不变"
          },
          "answer": "A",
          "explanation": "物体静止, 竖直方向重力与静摩擦力平衡: $F_f=mg$, 与 $F_N$ 无关；$F_N$ 只影响最大静摩擦力 $f_{max}=\\mu F_N$ 的上限, 只要不滑动, $F_f$ 就不变。",
          "src": "szu-ocr-phy"
        },
        {
          "type": "single",
          "q": "下列说法中正确的是（　）。",
          "options": {
            "A": "摩擦力做功与路径无关",
            "B": "保守力做正功, 系统内相应的势能增加",
            "C": "一对作用力和反作用力所做功的代数和必为零",
            "D": "质点运动经一闭合路径, 保守力对质点做的功为零"
          },
          "answer": "D",
          "explanation": "保守力沿任意闭合路径做功为零, 这是保守力的定义性性质；摩擦力做功与路径有关；保守力做正功时势能减少；作用力与反作用力的功之和一般不为零（作用点位移不同）。",
          "src": "szu-ocr-phy"
        }
      ]
    },
    {
      "id": "phy_newton2",
      "name": "牛顿运动定律与受力分析",
      "questions": [
        {
          "type": "solve",
          "q": "四、计算题（14 分）质量为 m 的小球从水中的 O 点开始竖直下落，t = 0 时刻初速率为 v₀，在水中所受浮力与重力大小相等，水的阻力为 F = −kv，k 为常数。以 O 点为原点、竖直向下为正方向建立 Oy 轴，求 t 时刻小球的速率与下落的距离 y。",
          "options": {},
          "answer": "",
          "explanation": "由牛顿第二定律 −kv = m dv/dt，分离变量积分得 ln(v/v₀) = −(k/m)t，故速率 v = v₀ e^(−(k/m)t)。 又由 v = dy/dt，积分得下落距离 y = ∫[0→t] v₀ e^(−(k/m)t′) dt′ = (m v₀/k)(1 − e^(−(k/m)t))。",
          "src": "szu-ocr-phy"
        }
      ]
    }
  ],
  "高等数学": [
    {
      "id": "gs_limit",
      "name": "函数与极限",
      "questions": [
        {
          "type": "single",
          "q": "## M 一一一& 深大帮帮君| 深圭大学期中禾试试卷 ## 3. 已知 y=Incose’ + vit cosx - CSC t | 开 / 间恩 M4 ABH A# 19006000 01-解 ; | pega ol RAG 26 课租名称高等数学 A() 招症 “Lo f 伟心 ( sinx)- 3esc3x col3r应 “ 圭 e Shi 只 , (6 分 , 每一大项 2 分 ) | | = - 「 tone’ - Sins. +3 esc 3x col 3x (15) | 医 : 2V1+ c05 x |园:二 77 _ 17 x a ral i x | | 注心 ; 谈将选择题答案用 2B 铣笔填凌到答题卡上 , 否则将视为无效作答。y =31 -1 i ie j 一、迹择题 ( 本题共 17 小题 , 每小题 3 分 , 漾分 1 分 , 每题只有一个答案oe a a ee ae dy : 秀 ot 符合要求 , 并把所埕项前的字母填涂到答题卡上》dy dt. tat _ 3+31 : dx dx (2-ry 2 (34) . | 1 R/C) HE UBIO, 1), M fins HEL) d zi WO Bhd (O ( + 四 D) (0 a刹 > 3431 3 a : dty diy’) * lat os 3 Re Rye thee) a 2-21“4(IC0 06 外 ot dt i (A) y=loy ~~ ) y=legz ( 〇 O pee D) a 2 2 r a = ( 切 i 3, 下列叙述书误月是 ( ). i ee eee er er ee i ee Cer] (",
          "options": {
            "A": "如果 lim /C3 存在 , 那么这极限唯一, : 知果 lim f(x)= A, 那 M>0#15>0, a : 5 求申方程 snCo)1 In0 - 驭 = x 所硫定的陀芸数仔 x=0 处的导数灵 | 。 J : (",
            "B": "MR lim f(x)= 4, 那么存在常数仁 >0 和 5> 0, 使得当 04z-xk<5 时 , 有解把方程两边同时对 z 求导 , 径 > 。跋 |fallsal 1 : ostmo+z 屹 + 万佩 - 一 44J) (",
            "C": "WH lim f(2) = 介昆在为的菲去心邻域内有厂口 > 0, 那么 4> 0 1 ;",
            "D": "知果 lim /(g) = 久且 <0, 那么存在常数 5>0, 当 04x-x SM, 有 /(z) <0当 x=0 时 , 则由原方程待 y=1.- (5 分 ), : a f £4. 下列函数中郾一个为 x 一 40 MENT代入上式御志 | , =.) | = 7 x x41 dr | a ("
          },
          "answer": "A",
          "explanation": "",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "知果 lim /(g) = 久且 <0, 那么存在常数 5>0, 当 04x-x SM, 有 /(z) <0当 x=0 时 , 则由原方程待 y=1.- (5 分 ), : a f £4. 下列函数中郾一个为 x 一 40 MENT代入上式御志 | , =.) | = 7 x x41 dr | a (",
          "options": {
            "A": "xsinx",
            "B": "xsinS (",
            "C": "goose (",
            "D": "二训郎( 高等改学 A (1)》期中考试试卷 A 卷第 1 页共 6 页"
          },
          "answer": "",
          "explanation": "",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "设 /(x) = 2“+ 弛 -2, 则当 x-y 0 时 , 有 ( (",
          "options": {
            "A": "SQ) 与 x 龙等价一穷小 (",
            "B": "/(x) 与 x 同阶但非等价无穷小 (",
            "C": "f(x) 是比 x 命阶的无究小 (",
            "D": "f(x) 足比 x 低阶的无穷小 6. 关于更线 y = -2 + 的洵近线忠况下列说汰正确伪和 ( ("
          },
          "answer": "",
          "explanation": "",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "f(x) 足比 x 低阶的无穷小 6. 关于更线 y = -2 + 的洵近线忠况下列说汰正确伪和 ( (",
          "options": {
            "A": "一条水平浙近线 , 没有钌 L 渐近或 (",
            "B": "两条水平渐近线 , 一条铁 T 渐近线、 (",
            "C": "一监水平涧近线 , 一命阜止渐近线 , (",
            "D": "两条水平渐近线 , 两条饭广添近经。 7. R 园 [ 子) rere 23 ("
          },
          "answer": "",
          "explanation": "",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "> 1 2 ee = ) 8 WA lin Tenel waned” +a} wt B 3 (9 0 D) 1 1 u 9. ttin( =) =( \\ veel l+x we Be (C1 D) e 10, 下列函数丨 , 在 (~-oo,+co)19 处万连统 :-: 函致龙〔x (A) polis x#-} (buy (8) / = - 仪胡的0, 工二一 | vitx-1 oo eed () /=1 vz x7 dy D) f(x)= fF an 0, xs0 11. 设 / = 乙 +4 -3x-1, WHR SC 〔《 ) . (",
          "options": {
            "A": "在 (0, 1) 内没有实根 : ~ (",
            "B": "在 (-1, 0) 内没有实根 : (",
            "C": "在 (-,0) 内有两个不吉的实根 : (",
            "D": "在 (0,+oo) 内有两个不同的实根。12, 已知 /(0)-2, 则 lim LG-= 切 -/G)- ( 3一。0 2h a 3丨 2 @ 一 ©! @) -1《命等数学 A (1) 期中考试试叶 A 卷 BIR 共 6 页F 13, 曲线 =e ~2tan xX2 在点 (0,1) 仁刊切线方程九 ( ("
          },
          "answer": "",
          "explanation": "",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "在 (0,+oo) 内有两个不同的实根。12, 已知 /(0)-2, 则 lim LG-= 切 -/G)- ( 3一。0 2h a 3丨 2 @ 一 ©! @) -1《命等数学 A (1) 期中考试试叶 A 卷 BIR 共 6 页F 13, 曲线 =e ~2tan xX2 在点 (0,1) 仁刊切线方程九 ( (",
          "options": {
            "A": "充分非必女 (B8) 光妇 (",
            "B": "y=-x+1 (CE y=x+1 _(",
            "D": "非充分干此罗 15. 函数 = nx (1- 义的双分加 ( (",
            "C": "乃妓非充分"
          },
          "answer": "",
          "explanation": "",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "已知函数 $f(x)=x^3-x$, $\\varphi(x)=\\sin 2x$, 则 $f\\left[\\varphi\\left(\\frac{\\pi}{12}\\right)\\right]$, $f\\{f[f(1)]\\}$ 分别为（　）。",
          "options": {
            "A": "$-\\frac{3}{8}\\,,\\ 1$",
            "B": "$\\frac{3}{8}\\,,\\ 0$",
            "C": "$-\\frac{3}{8}\\,,\\ 0$",
            "D": "$\\frac{3}{8}\\,,\\ 1$"
          },
          "answer": "C",
          "explanation": "$f[\\varphi(\\frac{\\pi}{12})]=\\varphi(\\frac{\\pi}{12})^3-\\varphi(\\frac{\\pi}{12})=(\\frac12)^3-\\frac12=-\\frac38$；$f\\{f[f(1)]\\}=f\\{f[0]\\}=f(0)=0$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "设 $f(x)=\\begin{cases}1+x,& x\\le 0\\\\ 2^x,& x>0\\end{cases}$, 则 $f(-2)$, $f(0)$, $f(2)$ 的值分别为（　）。",
          "options": {
            "A": "$-1\\,,\\ 0\\,,\\ 1$",
            "B": "$-1\\,,\\ 1\\,,\\ 4$",
            "C": "$\\frac14\\,,\\ 0\\,,\\ 1$",
            "D": "$\\frac14\\,,\\ 1\\,,\\ 4$"
          },
          "answer": "B",
          "explanation": "$f(-2)=1+(-2)=-1$；$f(0)=1+0=1$；$f(2)=2^2=4$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "已知 $f(x)$ 是线性函数, 且 $f(-1)=2$, $f(1)=-2$, 则 $f(x)=$（　）。",
          "options": {
            "A": "$-2x$",
            "B": "$2x$",
            "C": "$x-3$",
            "D": "$x+3$"
          },
          "answer": "A",
          "explanation": "设 $f(x)=kx+b$, 由 $f(-1)=2$, $f(1)=-2$ 得 $\\begin{cases}k+b=-2\\\\-k+b=2\\end{cases}$, 解得 $k=-2$, $b=0$, 故 $f(x)=-2x$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "设 $f(x)=p\\sin x+2q\\cos x+x^2$, 其中 $p,q$ 为常数, 已知 $f(2)=3$, 则 $f(-2)=$（　）。",
          "options": {
            "A": "$3$",
            "B": "$5$",
            "C": "$p\\sin2-4q\\cos2-4$",
            "D": "$8q\\cos2+5$"
          },
          "answer": "B",
          "explanation": "由 $f(2)=p\\sin2+4q\\cos2+4=3$ 得 $p\\sin2+4q\\cos2=-1$, 故 $f(-2)=-(p\\sin2+4q\\cos2)+4=5$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "利用绝对值记号, 将函数 $f(x)=\\begin{cases}x,& x\\le 0\\\\ 2x,& x>0\\end{cases}$ 用一个式子表示出来, $f(x)=$（　）。",
          "options": {
            "A": "$\\frac12(3x+|x|)$",
            "B": "$\\frac12(3x-|x|)$",
            "C": "$3x+|x|$",
            "D": "$3x-|x|$"
          },
          "answer": "A",
          "explanation": "当 $x\\le0$ 时 $|x|=-x$, 此时 $x=\\frac12(3x+|x|)$；当 $x>0$ 时 $|x|=x$, 此时 $x=\\frac12(3x+|x|)$, 故 $f(x)=\\frac12(3x+|x|)$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "设 $f(x)=\\arcsin\\sqrt{2-x}$, 则 $f(x)$ 的定义域用区间表示为（　）。",
          "options": {
            "A": "$[1,2]$",
            "B": "$(1,2)$",
            "C": "$[1,5]$",
            "D": "$[0,2]$"
          },
          "answer": "A",
          "explanation": "由 $\\begin{cases}2-x\\ge0\\\\ \\sqrt{2-x}\\le1\\end{cases}$ 解得 $1\\le x\\le 2$, 故定义域为 $[1,2]$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "若函数 $f(x)=\\sqrt{mx^2+mx+1}$ 的定义域为 $R$, 则实数 $m$ 的取值范围是（　）。",
          "options": {
            "A": "$0<m<4$",
            "B": "$0\\le m\\le 4$",
            "C": "$m\\ge4$",
            "D": "$0<m\\le4$"
          },
          "answer": "B",
          "explanation": "当 $m=0$ 时 $f(x)=1$, 定义域为 $R$；当 $m>0$ 且 $\\Delta=m^2-4m\\le0$ 时 $0<m\\le4$。综合得 $0\\le m\\le4$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "函数 $y=\\frac{\\lg(3-x)}{\\sqrt{|x|-1}}$ 的自然定义域为（　）。",
          "options": {
            "A": "$(-\\infty,-1)\\cup(1,3)$",
            "B": "$(-\\infty,1)\\cup(1,3)$",
            "C": "$(-\\infty,-1)\\cup(1,3]$",
            "D": "$(-1,1)\\cup(1,3)$"
          },
          "answer": "A",
          "explanation": "由 $3-x>0$ 且 $|x|-1>0$ 得定义域为 $1<x<3$ 或 $x<-1$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "设 $f(x)=2\\ln x$, $\\varphi(x)=\\arcsin x$, 则 $f[\\varphi(x)]$ 的定义域是（　）。",
          "options": {
            "A": "$(0,1]$",
            "B": "$(-1,1]$",
            "C": "$[0,1]$",
            "D": "$(-1,0)$"
          },
          "answer": "A",
          "explanation": "$f[\\varphi(x)]=2\\ln(\\arcsin x)$, 需 $\\arcsin x>0$ 且 $-1\\le x\\le1$, 解得 $0<x\\le1$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "函数 $y=\\sqrt{3-x}+\\arcsin\\frac{3-2x}{5}$ 的定义域为（　）。",
          "options": {
            "A": "$x\\in[-1,3]$",
            "B": "$x\\in[1,3]$",
            "C": "$x>3$ 或 $x<-1$",
            "D": "$x>3$ 或 $x<1$"
          },
          "answer": "A",
          "explanation": "由 $3-x\\ge0$ 且 $\\left|\\frac{3-2x}{5}\\right|\\le1$ 得 $x\\le3$ 且 $-1\\le x\\le4$, 故 $D=[-1,3]$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "下列函数的值域为 $(0,+\\infty)$ 的是（　）。",
          "options": {
            "A": "$y=x^{\\frac12}$",
            "B": "$y=\\left(\\frac15\\right)^{1-x}$",
            "C": "$y=\\sqrt{1-x^2}$",
            "D": "$y=x+\\frac1x\\ (x>0)$"
          },
          "answer": "B",
          "explanation": "$y=x^{1/2}$ 值域 $[0,+\\infty)$；$y=(\\frac15)^{1-x}$ 值域 $(0,+\\infty)$；$y=\\sqrt{1-x^2}$ 值域 $[0,1]$；$y=x+\\frac1x(x>0)$ 值域 $[2,+\\infty)$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "设 $f(x)=\\frac{1+x}{1-x}$, 则 $f(x)$ 的定义域及值域为（　）。",
          "options": {
            "A": "定义域 $(-\\infty,1)\\cup(1,+\\infty)$, 值域 $(-\\infty,-1)\\cup(-1,+\\infty)$",
            "B": "定义域 $(-\\infty,-1)\\cup(-1,+\\infty)$, 值域 $[-\\infty,-1)\\cup(-1,+\\infty)$",
            "C": "定义域 $(-\\infty,2)\\cup(2,+\\infty)$, 值域 $(-\\infty,-1)\\cup(-1,+\\infty)$",
            "D": "定义域 $(-\\infty,1)\\cup(1,+\\infty)$, 值域 $(-\\infty,+\\infty)$"
          },
          "answer": "A",
          "explanation": "当 $x\\ne1$ 时有定义, 定义域为 $(-\\infty,1)\\cup(1,+\\infty)$；又 $y=\\frac{2}{1-x}-1$, 故 $y\\ne-1$, 值域为 $(-\\infty,-1)\\cup(-1,+\\infty)$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "设 $f(x)=\\begin{cases}-x^3,& -3\\le x\\le0\\\\ x^3,& 0<x\\le2\\end{cases}$, 则此函数是（　）。",
          "options": {
            "A": "奇函数",
            "B": "偶函数",
            "C": "有界函数",
            "D": "周期函数"
          },
          "answer": "C",
          "explanation": "定义域关于原点不对称, 故非奇非偶；$x\\in[-3,0]$ 时 $f(x)\\in[-27,0]$, $x\\in(0,2]$ 时 $f(x)\\in(0,4]$, 故在定义域内有界；显然不是周期函数。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "函数 $f(x)=x\\sin x$（　）。",
          "options": {
            "A": "在 $(-\\infty,+\\infty)$ 内无界",
            "B": "在 $(-\\infty,+\\infty)$ 内有界",
            "C": "当 $x\\to\\infty$ 时为无穷大",
            "D": "当 $x\\to\\infty$ 时极限存在"
          },
          "answer": "A",
          "explanation": "取 $x=k\\pi$ 时 $f(x)=0$, 取 $x=2k\\pi+\\frac{\\pi}{2}$ 时 $f\\to\\infty$, 故无界；但 $x\\to\\infty$ 时既非无穷大, 极限也不存在。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "函数 $f(x)=\\frac{\\sqrt{1+x^2}+x-1}{\\sqrt{1+x^2}+x+1}$ $(x\\in R)$ 为（　）。",
          "options": {
            "A": "奇函数",
            "B": "偶函数",
            "C": "非奇非偶函数",
            "D": "无法确定"
          },
          "answer": "A",
          "explanation": "计算 $f(-x)+f(x)$ 得 0, 故 $f(-x)=-f(x)$, $f(x)$ 是奇函数。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "若下面命题中函数的定义域关于原点对称, 则正确的有（　）。(1) 两个偶函数的和是偶函数；(2) 两个奇函数的是奇函数；(3) 两个偶函数的乘积是偶函数；(4) 两个奇函数的乘积是奇函数；(5) 偶函数与奇函数的乘积是奇函数。",
          "options": {
            "A": "2 个",
            "B": "3 个",
            "C": "4 个",
            "D": "5 个"
          },
          "answer": "C",
          "explanation": "(1)(2)(3)(5) 正确；(4) 两个奇函数的乘积是偶函数, 不是奇函数。共 4 个。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "下列函数中为奇函数的是（　）。",
          "options": {
            "A": "$y=x^2\\tan(\\sin x)$",
            "B": "$y=x^2\\cos\\left(x+\\frac{\\pi}{4}\\right)$",
            "C": "$y=\\cos(\\arctan x)$",
            "D": "$y=\\sqrt{2^x}$"
          },
          "answer": "A",
          "explanation": "$f(-x)=(-x)^2\\tan(\\sin(-x))=-x^2\\tan(\\sin x)=-f(x)$, 故为奇函数。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "已知 $f(\\sin^2 x)=\\cos 2x+\\tan^2 x$, $0<x<1$, 则函数 $f(x)$ 的表达式为（　）。",
          "options": {
            "A": "$f(x)=-2x+\\frac{1}{1-x}$, $0<x<1$",
            "B": "$f(x)=2x-\\frac{1}{1-x}$, $0<x<1$",
            "C": "$f(x)=-2x+\\frac{1}{1-x}$, $x\\ne1$",
            "D": "$f(x)=2x-\\frac{1}{1-x}$, $x\\ne1$"
          },
          "answer": "A",
          "explanation": "$f(\\sin^2x)=1-2\\sin^2x+\\frac{1}{\\cos^2x}-1=1-2\\sin^2x+\\frac{1}{1-\\sin^2x}-1$, 令 $t=\\sin^2x\\in(0,1)$, 得 $f(x)=-2x+\\frac{1}{1-x}$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "设 $f(x)=\\sin x$, $f[\\varphi(x)]=1-x^2$, 则 $\\varphi(x)$ 及其定义域为（　）。",
          "options": {
            "A": "$\\arcsin(1-x^2)$，$[-\\sqrt2,\\sqrt2]$",
            "B": "$\\arcsin(1-x^2)$，$[-1,1]$",
            "C": "$\\arccos(1-x^2)$，$[-\\sqrt2,\\sqrt2]$",
            "D": "$\\arccos(1-x^2)$，$[-1,1]$"
          },
          "answer": "A",
          "explanation": "$f[\\varphi(x)]=1-x^2=\\sin\\varphi(x)$, 故 $\\varphi(x)=\\arcsin(1-x^2)$, 由 $|1-x^2|\\le1$ 得定义域 $[-\\sqrt2,\\sqrt2]$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "设函数 $y=f(x)=\\begin{cases}1+x,& x<2\\\\ x^2-1,& x\\ge2\\end{cases}$, 则其反函数 $y=f^{-1}(x)=$（　）。",
          "options": {
            "A": "$\\begin{cases}1-x,& x<3\\\\ (x+1)^2,& x\\ge3\\end{cases}$",
            "B": "$\\begin{cases}x-1,& x<3\\\\ \\sqrt{x+1},& x\\ge3\\end{cases}$",
            "C": "$\\begin{cases}1-x,& x<2\\\\ (x+1)^2,& x\\ge2\\end{cases}$",
            "D": "$\\begin{cases}x-1,& x<2\\\\ \\sqrt{x+1},& x\\ge2\\end{cases}$"
          },
          "answer": "B",
          "explanation": "当 $x<2$ 时由 $y=1+x$ 得 $x=y-1$, 其中 $y<3$；当 $x\\ge2$ 时由 $y=x^2-1$ 得 $x=\\sqrt{y+1}$, 其中 $y\\ge3$。故 $f^{-1}(x)=\\begin{cases}x-1,&x<3\\\\\\sqrt{x+1},&x\\ge3\\end{cases}$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "函数 $y=10^{x-1}-2$ 的反函数是（　）。",
          "options": {
            "A": "$y=1+\\lg(x+2)$",
            "B": "$y=1+\\lg(x-2)$",
            "C": "$y=1-\\ln(x+2)$",
            "D": "$y=1-\\lg(x+2)$"
          },
          "answer": "A",
          "explanation": "由 $y=10^{x-1}-2$ 求得 $x=1+\\lg(y+2)$, 故反函数为 $y=1+\\lg(x+2)$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "求极限 $\\lim\\limits_{n\\to\\infty}\\dfrac{1+2+3+\\cdots+(n-1)}{n^{2}}=$（　）。",
          "options": {
            "A": "$\\dfrac12$",
            "B": "$0$",
            "C": "$\\dfrac{\\pi}{6}$",
            "D": "$\\dfrac{\\pi^{2}}{8}$"
          },
          "answer": "A",
          "explanation": "$\\lim\\limits_{n\\to\\infty}\\dfrac{1+2+\\cdots+(n-1)}{n^{2}}=\\lim\\limits_{n\\to\\infty}\\dfrac{\\frac{(n-1)n}{2}}{n^{2}}=\\dfrac12$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "求极限 $\\lim\\limits_{n\\to\\infty}\\dfrac{(n+1)(n+2)(n+3)}{5n^{3}}=$（　）。",
          "options": {
            "A": "$\\dfrac15$",
            "B": "$0$",
            "C": "$\\dfrac65$",
            "D": "$\\dfrac35$"
          },
          "answer": "A",
          "explanation": "$\\lim\\limits_{n\\to\\infty}\\dfrac{(n+1)(n+2)(n+3)}{5n^{3}}=\\dfrac15\\lim\\limits_{n\\to\\infty}\\left(1+\\dfrac1n\\right)\\left(1+\\dfrac2n\\right)\\left(1+\\dfrac3n\\right)=\\dfrac15$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{n\\to\\infty}\\left(1+\\dfrac12+\\dfrac{1}{2^{2}}+\\cdots+\\dfrac{1}{2^{n}}\\right)=$（　）。",
          "options": {
            "A": "$\\dfrac52$",
            "B": "$\\infty$",
            "C": "$2\\sqrt2$",
            "D": "$2$"
          },
          "answer": "D",
          "explanation": "$\\lim\\limits_{n\\to\\infty}\\left(1+\\dfrac12+\\cdots+\\dfrac{1}{2^{n}}\\right)=\\lim\\limits_{n\\to\\infty}\\dfrac{1-\\frac{1}{2^{n+1}}}{1-\\frac12}=2$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{n\\to\\infty}\\left(\\dfrac{1}{n^{2}}+\\dfrac{2}{n^{2}}+\\cdots+\\dfrac{n}{n^{2}}\\right)=$（　）。",
          "options": {
            "A": "$0$",
            "B": "$2$",
            "C": "$1$",
            "D": "$\\dfrac12$"
          },
          "answer": "D",
          "explanation": "无穷多个小之和, 先变形再求极限：$\\lim\\limits_{n\\to\\infty}\\dfrac{1+2+\\cdots+n}{n^{2}}=\\lim\\limits_{n\\to\\infty}\\dfrac{\\frac12 n(n+1)}{n^{2}}=\\lim\\limits_{n\\to\\infty}\\dfrac12\\left(1+\\dfrac1n\\right)=\\dfrac12$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "数列极限 $\\lim\\limits_{n\\to\\infty}\\left(\\sqrt{n^{2}+n}-n\\right)$ 的值为（　）。",
          "options": {
            "A": "$0$",
            "B": "$\\dfrac12$",
            "C": "$1$",
            "D": "不存在"
          },
          "answer": "B",
          "explanation": "$\\lim\\limits_{n\\to\\infty}\\left(\\sqrt{n^{2}+n}-n\\right)=\\lim\\limits_{n\\to\\infty}\\dfrac{n}{\\sqrt{n^{2}+n}+n}=\\dfrac12$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{n\\to\\infty}\\left[\\dfrac{3}{1^{2}\\cdot2^{2}}+\\dfrac{5}{2^{2}\\cdot3^{2}}+\\cdots+\\dfrac{2n-1}{n^{2}(n-1)^{2}}\\right]=$（　）。",
          "options": {
            "A": "$0$",
            "B": "$1$",
            "C": "$2$",
            "D": "$\\infty$"
          },
          "answer": "B",
          "explanation": "裂项相消：$\\dfrac{2n-1}{n^{2}(n-1)^{2}}=\\dfrac{1}{(n-1)^{2}}-\\dfrac{1}{n^{2}}$, 故原式 $=\\lim\\limits_{n\\to\\infty}\\left[1-\\dfrac{1}{(n+1)^{2}}\\right]=1$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{n\\to\\infty}n\\left(\\dfrac{1}{n^{2}+\\pi}+\\dfrac{1}{n^{2}+2\\pi}+\\cdots+\\dfrac{1}{n^{2}+n\\pi}\\right)=$（　）。",
          "options": {
            "A": "$0$",
            "B": "$1$",
            "C": "$2$",
            "D": "不确定"
          },
          "answer": "B",
          "explanation": "由 $n\\cdot\\dfrac{n}{n^{2}+n\\pi}<n\\sum\\limits_{k=1}^{n}\\dfrac{1}{n^{2}+k\\pi}<n\\cdot\\dfrac{n}{n^{2}+\\pi}$ 及夹逼准则即得。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{n\\to\\infty}\\sqrt[n]{e^{\\frac1n}\\cdot e^{\\frac2n}\\cdots e^{\\frac{n-1}{n}}\\cdot e}=$（　）。",
          "options": {
            "A": "$1$",
            "B": "$\\sqrt{e}$",
            "C": "$e$",
            "D": "$e^{2}$"
          },
          "answer": "B",
          "explanation": "原式 $=\\lim\\limits_{n\\to\\infty}e^{\\frac{\\frac1n+\\frac2n+\\cdots+\\frac{n-1}{n}+1}{n}}=e^{\\lim\\limits_{n\\to\\infty}\\frac{1+2+\\cdots+n}{n^{2}}}=e^{\\frac12}=\\sqrt e$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{n\\to\\infty}\\dfrac{(n+2)^{3}+(2n+3)^{3}}{(n-1)(2n-1)(3n-2)}=$（　）。",
          "options": {
            "A": "$\\dfrac32$",
            "B": "$\\infty$",
            "C": "$\\dfrac43$",
            "D": "$1$"
          },
          "answer": "A",
          "explanation": "原式 $=\\lim\\limits_{n\\to\\infty}\\dfrac{\\left(1+\\frac2n\\right)^{3}+\\left(2+\\frac3n\\right)^{3}}{\\left(1-\\frac1n\\right)\\left(2-\\frac1n\\right)\\left(3-\\frac2n\\right)}=\\dfrac{1+8}{1\\cdot2\\cdot3}=\\dfrac32$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{x\\to\\infty}\\dfrac{x^{2}+x}{x^{4}-3x^{2}+1}=$（　）。",
          "options": {
            "A": "$0$",
            "B": "$\\infty$",
            "C": "$\\dfrac12$",
            "D": "$\\sqrt2$"
          },
          "answer": "A",
          "explanation": "分子分母同除以 $x^{4}$：$\\lim\\limits_{x\\to\\infty}\\dfrac{\\frac{1}{x^{2}}+\\frac{1}{x^{3}}}{1-\\frac{3}{x^{2}}+\\frac{1}{x^{4}}}=\\dfrac01=0$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{h\\to0}\\dfrac{(x+h)^{2}-x^{2}}{h}=$（　）。",
          "options": {
            "A": "$2x$",
            "B": "$0$",
            "C": "$x$",
            "D": "不存在"
          },
          "answer": "A",
          "explanation": "$\\lim\\limits_{h\\to0}\\dfrac{(x+h)^{2}-x^{2}}{h}=\\lim\\limits_{h\\to0}\\dfrac{2hx+h^{2}}{h}=\\lim\\limits_{h\\to0}(2x+h)=2x$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to2}\\dfrac{x^{2}-6x+8}{x^{2}-8x+12}$ 的值为（　）。",
          "options": {
            "A": "$0$",
            "B": "$1$",
            "C": "$\\dfrac12$",
            "D": "$2$"
          },
          "answer": "C",
          "explanation": "$\\lim\\limits_{x\\to2}\\dfrac{(x-2)(x-4)}{(x-2)(x-6)}=\\lim\\limits_{x\\to2}\\dfrac{x-4}{x-6}=\\dfrac{2-4}{2-6}=\\dfrac12$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to1}(x^{3}-6x^{2}+2x+1)=$（　）。",
          "options": {
            "A": "$-2$",
            "B": "$0$",
            "C": "$-1$",
            "D": "$-3$"
          },
          "answer": "A",
          "explanation": "$=(\\lim x)^{3}-6(\\lim x)^{2}+2\\lim x+1=1-6+2+1=-2$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to1}\\dfrac{4x-1}{x^{2}+2x-3}=$（　）。",
          "options": {
            "A": "$\\infty$",
            "B": "$0$",
            "C": "$1$",
            "D": "$-1$"
          },
          "answer": "A",
          "explanation": "$\\lim\\limits_{x\\to1}(x^{2}+2x-3)=0$, 商的法则不能用；又 $\\lim\\limits_{x\\to1}(4x-1)=3\\ne0$, 而 $\\lim\\limits_{x\\to1}\\dfrac{x^{2}+2x-3}{4x-1}=\\dfrac03=0$, 由无穷小与无穷大的关系得原式 $=\\infty$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to\\infty}\\dfrac{2x^{3}+3x^{2}+5}{7x^{3}+4x^{2}-1}=$（　）。",
          "options": {
            "A": "$\\dfrac27$",
            "B": "$\\dfrac17$",
            "C": "$\\dfrac72$",
            "D": "$7$"
          },
          "answer": "A",
          "explanation": "$x\\to\\infty$ 时为 $\\dfrac{\\infty}{\\infty}$ 型, 用 $x^{3}$ 除分子分母：$\\lim\\limits_{x\\to\\infty}\\dfrac{2+\\frac3x+\\frac{5}{x^{3}}}{7+\\frac4x-\\frac{1}{x^{3}}}=\\dfrac27$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{x\\to2}\\dfrac{x^{3}+2x^{2}}{(x-2)^{2}}=$（　）。",
          "options": {
            "A": "$\\infty$",
            "B": "$0$",
            "C": "$1$",
            "D": "$-1$"
          },
          "answer": "A",
          "explanation": "$\\lim\\limits_{x\\to2}\\dfrac{(x-2)^{2}}{x^{3}+2x^{2}}=\\dfrac0{16}=0$, 故原式 $=\\infty$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{x\\to1}\\left(\\dfrac{1}{1-x}-\\dfrac{3}{1-x^{3}}\\right)=$（　）。",
          "options": {
            "A": "$-1$",
            "B": "$0$",
            "C": "$1$",
            "D": "$\\infty$"
          },
          "answer": "A",
          "explanation": "通分得 $\\dfrac{1+x+x^{2}-3}{1-x^{3}}=\\dfrac{(x-1)(x+2)}{(1-x)(1+x+x^{2})}=-\\dfrac{x+2}{1+x+x^{2}}$, 取极限得 $-\\dfrac{3}{3}=-1$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "在某极限过程中, 若 $f(x)$ 有极限, $g(x)$ 无极限, 下列关于 $f(x)g(x)$ 说法正确的是（　）。",
          "options": {
            "A": "一定存在极限",
            "B": "一定不存在极限",
            "C": "不一定存在极限",
            "D": "无意义"
          },
          "answer": "C",
          "explanation": "不一定存在, 例如 $\\lim\\limits_{x\\to+\\infty}x$ 不存在而 $\\lim\\limits_{x\\to+\\infty}\\dfrac{1}{x^{2}}$ 存在。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "设 $\\lim\\limits_{x\\to x_0}f(x)=A$, $\\lim\\limits_{x\\to x_0}g(x)=\\infty$, 则下列极限式成立的是（　）。",
          "options": {
            "A": "$\\lim\\limits_{x\\to x_0}\\dfrac{f(x)}{g(x)}=0$",
            "B": "$\\lim\\limits_{x\\to x_0}\\dfrac{g(x)}{f(x)}=\\infty$",
            "C": "$\\lim\\limits_{x\\to x_0}f(x)g(x)=\\infty$",
            "D": "$\\lim\\limits_{x\\to x_0}f(x)^{g(x)}=\\infty$"
          },
          "answer": "A",
          "explanation": "若 $A=0$ 则 B、C、D 都不成立；$g(x)$ 为无穷大量, $\\dfrac{1}{g(x)}$ 为无穷小量, $f(x)$ 有界, 有界量与无穷小量之积仍是无穷小量, 故 $\\lim\\dfrac{f(x)}{g(x)}=0$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{x\\to1}\\left[\\ln(1+x)\\right]^{\\frac{1}{(x-1)^{2}}}=$（　）。",
          "options": {
            "A": "$\\infty$",
            "B": "$1$",
            "C": "$0$",
            "D": "$\\ln2$"
          },
          "answer": "C",
          "explanation": "$\\lim\\limits_{x\\to1}\\dfrac{1}{(x-1)^{2}}=\\infty$, 而 $\\lim\\limits_{x\\to1}\\ln(1+x)=\\ln2<1$, 由指数函数性质得原式 $=0$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{x\\to\\infty}\\dfrac{(2-x)^{3}(3+x)^{5}}{(6-x)^{8}}=$（　）。",
          "options": {
            "A": "$-1$",
            "B": "$1$",
            "C": "$\\dfrac{1}{2^{5}\\times3^{3}}$",
            "D": "不存在"
          },
          "answer": "A",
          "explanation": "分子分母同除 $x^{8}$：$\\lim\\limits_{x\\to\\infty}\\dfrac{\\left(\\frac2x-1\\right)^{3}\\left(\\frac3x+1\\right)^{5}}{\\left(\\frac6x-1\\right)^{8}}=\\dfrac{(-1)^{3}\\cdot1^{5}}{(-1)^{8}}=-1$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to0}\\dfrac{x-\\sin2x}{x+\\sin2x}=$（　）。",
          "options": {
            "A": "$-\\dfrac13$",
            "B": "$3$",
            "C": "$1$",
            "D": "不存在"
          },
          "answer": "A",
          "explanation": "原式 $=\\lim\\limits_{x\\to0}\\dfrac{1-\\frac{\\sin2x}{x}}{1+\\frac{\\sin2x}{x}}=\\lim\\limits_{x\\to0}\\dfrac{1-2\\frac{\\sin2x}{2x}}{1+2\\frac{\\sin2x}{2x}}=\\dfrac{1-2}{1+2}=-\\dfrac13$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{x\\to0}\\dfrac{5x+\\sin^{2}x-2x^{3}}{\\tan x+4x^{2}}=$（　）。",
          "options": {
            "A": "$5$",
            "B": "$\\dfrac54$",
            "C": "$0$",
            "D": "$1$"
          },
          "answer": "A",
          "explanation": "原式 $=\\lim\\limits_{x\\to0}\\dfrac{5+\\frac{\\sin^{2}x}{x}-2x^{2}}{\\frac{\\tan x}{x}+4x}=\\dfrac{5+0-0}{1+0}=5$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to+\\infty}\\left[\\cos\\sqrt{x+1}-\\cos\\sqrt{x}\\right]$ 的结果是（　）。",
          "options": {
            "A": "无穷大",
            "B": "$0$",
            "C": "$\\dfrac12$",
            "D": "不存在, 也不是无穷大"
          },
          "answer": "B",
          "explanation": "和差化积：$\\lim\\limits_{x\\to+\\infty}\\left(-2\\sin\\dfrac{\\sqrt{x+1}-\\sqrt x}{2}\\sin\\dfrac{\\sqrt{x+1}+\\sqrt x}{2}\\right)=0$（前者趋于 0, 后者有界）。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "当 $c\\ne0$ 时, $\\lim\\limits_{x\\to0}\\dfrac{\\sin(ax)-\\sin(bx)}{\\sin(cx)}=$（　）。",
          "options": {
            "A": "$\\dfrac{a-b}{c}$",
            "B": "$\\dfrac{b-a}{c}$",
            "C": "$\\dfrac{c-b}{a}$",
            "D": "$\\dfrac{a+b}{c}$"
          },
          "answer": "A",
          "explanation": "分子分母同乘 $abcx$ 并用 $\\lim\\limits_{x\\to0}\\dfrac{\\sin x}{x}=1$：$\\dfrac{\\frac{1}{bc}-\\frac{1}{ac}}{\\frac{1}{ab}}=\\dfrac{a-b}{c}$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{x\\to0}\\left(x\\sin x+2\\cos x\\right)=$（　）。",
          "options": {
            "A": "$0$",
            "B": "$1$",
            "C": "$2$",
            "D": "不确定"
          },
          "answer": "C",
          "explanation": "$\\lim\\limits_{x\\to0}(x\\sin x+2\\cos x)=\\lim\\limits_{x\\to0}x\\sin x+2\\lim\\limits_{x\\to0}\\cos x=2$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{x\\to0}\\dfrac{\\tan x-\\sin x}{x^{3}}=$（　）。",
          "options": {
            "A": "$0$",
            "B": "$1$",
            "C": "$2$",
            "D": "$\\dfrac12$"
          },
          "answer": "D",
          "explanation": "$\\lim\\limits_{x\\to0}\\dfrac{\\tan x-\\sin x}{x^{3}}=\\lim\\limits_{x\\to0}\\dfrac{1-\\cos x}{\\cos x\\cdot x^{2}}\\cdot\\dfrac{\\sin x}{x}=\\lim\\limits_{x\\to0}\\dfrac{\\frac12 x^{2}}{x^{2}}=\\dfrac12$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to+\\infty}\\left(\\sqrt{(x+p)(x+q)}-x\\right)=$（　）。",
          "options": {
            "A": "$\\dfrac{p+q}{2}$",
            "B": "$\\dfrac{p}{2}$",
            "C": "$\\dfrac{q}{2}$",
            "D": "$p+q$"
          },
          "answer": "A",
          "explanation": "分子有理化：$\\lim\\limits_{x\\to+\\infty}\\dfrac{(x+p)(x+q)-x^{2}}{\\sqrt{(x+p)(x+q)}+x}=\\dfrac{p+q}{2}$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to\\infty}\\dfrac{\\sqrt[3]{8x^{3}+6x^{2}+5x+1}}{3x-2}=$（　）。",
          "options": {
            "A": "$\\dfrac23$",
            "B": "$\\dfrac32$",
            "C": "$1$",
            "D": "$-1$"
          },
          "answer": "A",
          "explanation": "分子分母同除以绝对值最大项 $x$：$\\lim\\limits_{x\\to\\infty}\\dfrac{\\sqrt[3]{8+\\frac6x+\\frac{5}{x^{2}}+\\frac{1}{x^{3}}}}{3-\\frac2x}=\\dfrac{2}{3}$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to4}\\dfrac{\\sqrt{2x+1}-3}{\\sqrt{x-2}-\\sqrt2}=$（　）。",
          "options": {
            "A": "$\\dfrac{2\\sqrt2}{3}$",
            "B": "$\\dfrac{\\sqrt2}{3}$",
            "C": "$\\dfrac{4\\sqrt2}{3}$",
            "D": "$\\sqrt2$"
          },
          "answer": "A",
          "explanation": "分子分母分别有理化：$\\lim\\limits_{x\\to4}\\dfrac{(2x+1-9)(\\sqrt{x-2}+\\sqrt2)}{(x-2-2)(\\sqrt{2x+1}+3)}=2\\lim\\limits_{x\\to4}\\dfrac{\\sqrt{x-2}+\\sqrt2}{\\sqrt{2x+1}+3}=\\dfrac{2\\sqrt2}{3}$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{x\\to0}\\dfrac{\\sqrt{1+\\tan x}-\\sqrt{1-\\tan x}}{e^{x}-1}=$（　）。",
          "options": {
            "A": "$1$",
            "B": "$\\infty$",
            "C": "$0$",
            "D": "不存在"
          },
          "answer": "A",
          "explanation": "原极限 $=\\lim\\limits_{x\\to0}\\dfrac{2\\tan x}{(e^{x}-1)(\\sqrt{1+\\tan x}+\\sqrt{1-\\tan x})}$, 用等价无穷小 $\\tan x\\sim x$, $e^{x}-1\\sim x$ 得 $\\lim\\limits_{x\\to0}\\dfrac{2x}{x(\\sqrt{1+\\tan x}+\\sqrt{1-\\tan x})}=1$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to0}\\dfrac{\\tan x}{x}=$（　）。",
          "options": {
            "A": "$1$",
            "B": "$-1$",
            "C": "$0$",
            "D": "不存在"
          },
          "answer": "A",
          "explanation": "原式 $=\\lim\\limits_{x\\to0}\\dfrac{\\sin x}{x}\\cdot\\dfrac{1}{\\cos x}=1\\cdot1=1$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to0}\\dfrac{\\tan5x}{x}=$（　）。",
          "options": {
            "A": "$5$",
            "B": "$\\dfrac15$",
            "C": "$1$",
            "D": "$-1$"
          },
          "answer": "A",
          "explanation": "$\\lim\\limits_{x\\to0}\\dfrac{\\tan5x}{x}=\\lim\\limits_{x\\to0}\\dfrac{\\sin5x}{5x}\\cdot\\dfrac{5}{\\cos5x}=1\\cdot\\dfrac51=5$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to0}x\\cot x=$（　）。",
          "options": {
            "A": "$1$",
            "B": "$0$",
            "C": "$e$",
            "D": "不存在"
          },
          "answer": "A",
          "explanation": "$\\lim\\limits_{x\\to0}x\\cot x=\\lim\\limits_{x\\to0}\\dfrac{x}{\\sin x}\\cos x=\\dfrac11\\cdot1=1$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to0}\\dfrac{x-\\sin x}{x+\\sin x}=$（　）。",
          "options": {
            "A": "$0$",
            "B": "$1$",
            "C": "$-1$",
            "D": "无法确定"
          },
          "answer": "A",
          "explanation": "$\\lim\\limits_{x\\to0}\\dfrac{1-\\frac{\\sin x}{x}}{1+\\frac{\\sin x}{x}}=\\dfrac{1-1}{1+1}=0$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to0}\\dfrac{1-\\cos x}{x^{2}}=$（　）。",
          "options": {
            "A": "$\\dfrac12$",
            "B": "$1$",
            "C": "$2$",
            "D": "不存在"
          },
          "answer": "A",
          "explanation": "原式 $=\\lim\\limits_{x\\to0}\\dfrac{2\\sin^{2}\\frac x2}{x^{2}}=\\dfrac12\\left(\\lim\\limits_{x\\to0}\\dfrac{\\sin\\frac x2}{\\frac x2}\\right)^{2}=\\dfrac12$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to0}\\dfrac{1-\\cos2x}{x\\sin x}=$（　）。",
          "options": {
            "A": "$2$",
            "B": "$1$",
            "C": "$\\dfrac12$",
            "D": "不存在"
          },
          "answer": "A",
          "explanation": "$\\lim\\limits_{x\\to0}\\dfrac{2\\sin^{2}x}{x\\sin x}=2\\lim\\limits_{x\\to0}\\dfrac{\\sin x}{x}=2$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to0}\\dfrac{2\\arcsin x}{3x}=$（　）。",
          "options": {
            "A": "$\\dfrac32$",
            "B": "$\\dfrac23$",
            "C": "$2$",
            "D": "$3$"
          },
          "answer": "B",
          "explanation": "令 $t=\\arcsin x$, 则 $x=\\sin t$, $\\lim\\limits_{x\\to0}\\dfrac{2\\arcsin x}{3x}=\\dfrac23\\lim\\limits_{t\\to0}\\dfrac{t}{\\sin t}=\\dfrac23\\cdot1=\\dfrac23$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to\\pi}\\dfrac{\\sin x}{x-\\pi}=$（　）。",
          "options": {
            "A": "$1$",
            "B": "$0$",
            "C": "$-1$",
            "D": "$\\infty$"
          },
          "answer": "C",
          "explanation": "$\\lim\\limits_{x\\to\\pi}\\dfrac{\\sin x}{x-\\pi}=-\\lim\\limits_{x\\to\\pi}\\dfrac{\\sin(x-\\pi)}{x-\\pi}=-1$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to0}\\dfrac{\\tan x-\\sin x}{x}=$（　）。",
          "options": {
            "A": "$-1$",
            "B": "$1$",
            "C": "$0$",
            "D": "不存在"
          },
          "answer": "C",
          "explanation": "$\\lim\\limits_{x\\to0}\\dfrac{\\tan x-\\sin x}{x}=\\lim\\limits_{x\\to0}\\dfrac{\\sin x}{x}\\left(\\dfrac{1}{\\cos x}-1\\right)=0$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{x\\to0}\\dfrac{x^{2}\\sin\\frac2x}{\\tan x}$ 的值是（　）。",
          "options": {
            "A": "$1$",
            "B": "$2$",
            "C": "$0$",
            "D": "不存在"
          },
          "answer": "C",
          "explanation": "$\\left|\\sin\\frac2x\\right|\\le1$ 有界, 而 $\\dfrac{x^{2}}{\\tan x}\\to0$, 故极限为 0（无穷小乘有界量）。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "下列各式中正确的是（　）。",
          "options": {
            "A": "$\\lim\\limits_{x\\to\\infty}\\dfrac{\\sin x}{x}=1$",
            "B": "$\\lim\\limits_{x\\to\\infty}x\\sin\\dfrac1x=1$",
            "C": "$\\lim\\limits_{x\\to\\infty}\\left(1-\\dfrac1x\\right)^{x}=-e$",
            "D": "$\\lim\\limits_{x\\to\\infty}\\left(1+\\dfrac1x\\right)^{x}=-e$"
          },
          "answer": "B",
          "explanation": "$\\lim\\dfrac{\\sin x}{x}=0$；$\\lim\\limits_{x\\to\\infty}x\\sin\\dfrac1x=\\lim\\dfrac{\\sin(1/x)}{1/x}=1$；$\\lim\\left(1-\\frac1x\\right)^{x}=e^{-1}$；$\\lim\\left(1+\\frac1x\\right)^{x}=e$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{n\\to\\infty}2^{n}\\sin\\dfrac{x}{2^{n}}=$（　）$(x\\ne0)$。",
          "options": {
            "A": "$x$",
            "B": "$1$",
            "C": "$0$",
            "D": "$\\dfrac x2$"
          },
          "answer": "A",
          "explanation": "$\\lim\\limits_{n\\to\\infty}2^{n}\\sin\\dfrac{x}{2^{n}}=\\lim\\limits_{n\\to\\infty}\\dfrac{\\sin\\left(x/2^{n}\\right)}{x/2^{n}}\\cdot x=1\\cdot x=x$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to0}\\left(1+\\dfrac{x}{a}\\right)^{\\frac bx}$ $(a\\ne0,\\ b\\ne0)$ 的值为（　）。",
          "options": {
            "A": "$1$",
            "B": "$\\ln\\dfrac ba$",
            "C": "$e^{\\frac ba}$",
            "D": "$\\dfrac{be}{a}$"
          },
          "answer": "C",
          "explanation": "$\\lim\\limits_{x\\to0}\\left(1+\\dfrac xa\\right)^{\\frac bx}=\\lim\\limits_{x\\to0}\\left[\\left(1+\\dfrac xa\\right)^{\\frac ax}\\right]^{\\frac ba}=e^{\\frac ba}$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to\\infty}\\left(1-\\dfrac{1}{2x}\\right)^{\\frac x2}$ 的值为（　）。",
          "options": {
            "A": "$e$",
            "B": "$e^{-1}$",
            "C": "$e^{4}$",
            "D": "$e^{-\\frac14}$"
          },
          "answer": "D",
          "explanation": "$\\lim\\limits_{x\\to\\infty}\\left(1-\\dfrac1{2x}\\right)^{\\frac x2}=\\lim\\limits_{x\\to\\infty}\\left(1-\\dfrac1{2x}\\right)^{-2x\\cdot\\left(-\\frac14\\right)}=e^{-\\frac14}$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to0}(1-2x)^{\\frac1x}=$（　）。",
          "options": {
            "A": "$e^{-2}$",
            "B": "$e$",
            "C": "$e^{-1}$",
            "D": "不存在"
          },
          "answer": "A",
          "explanation": "$\\lim\\limits_{x\\to0}(1-2x)^{\\frac1x}=\\lim\\limits_{x\\to0}\\left[(1-2x)^{\\frac{1}{-2x}}\\right]^{-2}=e^{-2}$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "已知 $\\lim\\limits_{x\\to0}(1+kx)^{\\frac1x}=\\sqrt{e}$, 则 $k$ 的值为（　）。",
          "options": {
            "A": "$1$",
            "B": "$-1$",
            "C": "$\\dfrac12$",
            "D": "$2$"
          },
          "answer": "C",
          "explanation": "$\\lim\\limits_{x\\to0}(1+kx)^{\\frac1x}=\\lim\\limits_{x\\to0}(1+kx)^{\\frac{1}{kx}\\cdot k}=e^{k}=e^{\\frac12}$, 故 $k=\\dfrac12$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "下列极限中, 极限值为 $e$ 的是（　）。",
          "options": {
            "A": "$\\lim\\limits_{x\\to0}(1+x)^{-\\frac1x}$",
            "B": "$\\lim\\limits_{x\\to\\infty}\\left(1+\\dfrac1x\\right)^{-x}$",
            "C": "$\\lim\\limits_{x\\to0}(1-x)^{\\frac1x+2}$",
            "D": "$\\lim\\limits_{x\\to0}(1-x)^{-\\frac1x}$"
          },
          "answer": "D",
          "explanation": "A $=e^{-1}$；B $=e^{-1}$；C $=e^{-2}$；D $=e$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "极限 $\\lim\\limits_{x\\to0}\\dfrac{\\ln(x+a)-\\ln a}{x}$ $(a>0)$ 的值为（　）。",
          "options": {
            "A": "$0$",
            "B": "$1$",
            "C": "$a$",
            "D": "$\\dfrac1a$"
          },
          "answer": "D",
          "explanation": "原式 $=\\lim\\limits_{x\\to0}\\ln\\left(1+\\dfrac xa\\right)^{\\frac1x}=\\ln e^{\\frac1a}=\\dfrac1a$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{x\\to0}\\dfrac{\\ln(a+x)+\\ln(a-x)-2\\ln a}{x^{2}}=$（　）。",
          "options": {
            "A": "$-\\dfrac{1}{a^{2}}$",
            "B": "$-\\dfrac1a$",
            "C": "$\\dfrac{1}{a^{2}}$",
            "D": "$0$"
          },
          "answer": "A",
          "explanation": "原式 $=\\lim\\limits_{x\\to0}\\dfrac{\\ln\\left(1-\\frac{x^{2}}{a^{2}}\\right)}{x^{2}}=\\lim\\limits_{x\\to0}\\dfrac{-\\frac{x^{2}}{a^{2}}}{x^{2}}=-\\dfrac{1}{a^{2}}$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "$\\lim\\limits_{n\\to\\infty}\\left(\\dfrac{n-2}{n+1}\\right)^{n}=$（　）。",
          "options": {
            "A": "$e^{-3}$",
            "B": "$e^{3}$",
            "C": "$e^{-1}$",
            "D": "$e$"
          },
          "answer": "A",
          "explanation": "$\\lim\\limits_{n\\to\\infty}\\left(1-\\dfrac{3}{n+1}\\right)^{n}=\\lim\\limits_{n\\to\\infty}\\left(1-\\dfrac{3}{n+1}\\right)^{-\\frac{n+1}{3}\\cdot\\left(-\\frac{3n}{n+1}\\right)}=e^{-3}$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "设 $f_n(x)=1+x+\\dfrac{x^{2}}{2!}+\\cdots+\\dfrac{x^{n}}{n!}$, $n$ 为任意自然数, 求证方程 $f_n(x)f_{n+1}(x)=0$ 在实数范围内有唯一实根。",
          "options": {},
          "answer": "",
          "explanation": "当 $n=1$ 时 $f_1(x)=1+x$, 令 $f_1(x)=0$ 即 $1+x=0$ 有唯一实根 $x=-1$。只需证明 $f_{2k}(x)=0$ 无实根, $f_{2k+1}(x)=0$ 有唯一实根 $(k=1,2,\\cdots)$。(1) 当 $x\\ge0$ 时 $f_{2k}(x)=1+x+\\dfrac{x^{2}}{2!}+\\cdots+\\dfrac{x^{2k}}{2k!}\\ge1>0$；当 $x<0$ 时 $f_{2k}(x)=e^{x}-\\dfrac{e^{\\xi}}{(2k+1)!}x^{2k+1}>e^{x}>0\\ (x<\\xi<0)$, 所以 $f_{2k}(x)=0$ 无实根。(2) $f'_{2k+1}(x)=f_{2k}(x)>0$, 故在 $(-\\infty,+\\infty)$ 内 $f_{2k+1}(x)$ 单调增。又 $\\lim\\limits_{x\\to-\\infty}\\dfrac{f_{2k+1}(x)}{x^{2k+1}}=\\dfrac{1}{(2k+1)!}>0$, $\\lim\\limits_{x\\to-\\infty}x^{2k+1}=-\\infty$, 故 $\\lim\\limits_{x\\to-\\infty}f_{2k+1}(x)=-\\infty$；而 $\\lim\\limits_{x\\to+\\infty}x^{2k+1}=+\\infty$, 故 $\\lim\\limits_{x\\to+\\infty}f_{2k+1}(x)=+\\infty$, 所以 $f_{2k+1}(x)=0$ 在 $(-\\infty,+\\infty)$ 有唯一实根。从而得证。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "设函数 $F(x)=\\begin{cases}\\dfrac{f(x)}{x},& x\\ne0\\\\ f(0),& x=0\\end{cases}$, 其中 $f(x)$ 在 $x=0$ 处可导, $f'(0)\\ne0$, $f(0)=0$, 则 $x=0$ 是 $F(x)$ 的 ________ 间断点。",
          "options": {},
          "answer": "",
          "explanation": "第一类可去间断点。因为 $\\lim\\limits_{x\\to0}F(x)=\\lim\\limits_{x\\to0}\\dfrac{f(x)-f(0)}{x-0}=f'(0)$ 存在, 而 $F(0)=f(0)=0\\ne f'(0)$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "若 $f(x)=\\begin{cases}\\dfrac{\\int_0^{x}(e^{t^{2}}-1)\\,dt}{x^{2}},& x\\ne0\\\\ 0,& x=0\\end{cases}$, 求 $f'(0)$ 之值。",
          "options": {},
          "answer": "",
          "explanation": "$f'(0)=\\lim\\limits_{x\\to0}\\dfrac{f(x)-f(0)}{x-0}=\\lim\\limits_{x\\to0}\\dfrac{\\int_0^{x}(e^{t^{2}}-1)dt}{x^{3}}=\\lim\\limits_{x\\to0}\\dfrac{e^{x^{2}}-1}{3x^{2}}=\\dfrac13$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "设 $f(x)$ 在 $x=1$ 点附近有定义, 且在 $x=1$ 点可导, $f(1)=0$, $f'(1)=2$, 求 $\\lim\\limits_{x\\to0}\\dfrac{f(\\sin^{2}x+\\cos x)}{x^{2}+x\\tan x}$。",
          "options": {},
          "answer": "",
          "explanation": "原式 $=\\lim\\limits_{x\\to0}\\dfrac{f(\\sin^{2}x+\\cos x)-f(1)}{\\sin^{2}x+\\cos x-1}\\cdot\\dfrac{\\sin^{2}x+\\cos x-1}{x^{2}+x\\tan x}=f'(1)\\cdot\\lim\\limits_{x\\to0}\\dfrac{\\frac{\\sin^{2}x}{x^{2}}+\\frac{\\cos x-1}{x^{2}}}{1+\\frac{\\tan x}{x}}=\\dfrac12$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "设 $f(x)=e^{x}$。(1) 求满足 $f(x+h)-f(x)=hf'(x+\\theta h)\\ (0<\\theta<1)$ 的 $\\theta$（用 $x,h$ 表示）；(2) 求 $\\lim\\limits_{h\\to0}\\theta$。",
          "options": {},
          "answer": "",
          "explanation": "(1) $e^{x+h}-e^{x}=he^{x+\\theta h}$, 所以 $\\theta=\\dfrac1h\\ln\\dfrac{e^{h}-1}{h}$。(2) $\\lim\\limits_{h\\to0}\\theta=\\lim\\limits_{h\\to0}\\dfrac{\\ln|e^{h}-1|-\\ln|h|}{h}=\\lim\\limits_{h\\to0}\\dfrac{he^{h}-e^{h}+1}{h\\left(e^{h}-1\\right)}=\\lim\\limits_{h\\to0}\\dfrac{he^{h}-e^{h}+1}{h^{2}}=\\lim\\limits_{h\\to0}\\dfrac{he^{h}}{2h}=\\dfrac12$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "设 $\\lim\\limits_{x\\to0}\\dfrac{f(x)-f(0)}{x^{2}}=-1$, 则 $f(x)$ 在 $x=0$ 取得极大值还是极小值？说明原因。",
          "options": {},
          "answer": "",
          "explanation": "$\\because\\lim\\limits_{x\\to0}\\dfrac{f(x)-f(0)}{x^{2}}=-1$, 由极限的保号性有 $\\dfrac{f(x)-f(0)}{x^{2}}<0$, 故 $f(x)-f(0)<0$ 在 $x=0$ 的某邻域内成立, 由极值定义知 $x=0$ 是极大值点。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "设 $f(x)$ 有二阶连续导数, 当 $x\\to0$ 时, $F(x)=\\displaystyle\\int_0^{x}(x^{2}-t^{2})f''(t)\\,dt$ 的导数是 $x^{2}$ 的等价无穷小, 求 $f''(0)$。",
          "options": {},
          "answer": "",
          "explanation": "$F'(x)=\\left[x^{2}\\int_0^{x}f''(t)dt-\\int_0^{x}t^{2}f''(t)dt\\right]'=2x\\int_0^{x}f''(t)dt$。由 $\\lim\\limits_{x\\to0}\\dfrac{F'(x)}{x^{2}}=\\lim\\limits_{x\\to0}\\dfrac{2x\\int_0^{x}f''(t)dt}{x^{2}}=\\lim\\limits_{x\\to0}\\dfrac{2\\int_0^{x}f''(t)dt}{x}=\\lim\\limits_{x\\to0}\\dfrac{2f''(x)}{1}=1$, 又 $f$ 有二阶连续导数, 得 $f''(0)=\\lim\\limits_{x\\to0}f''(x)=\\dfrac12$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "设 $M=\\displaystyle\\int_{-\\frac{\\pi}{2}}^{\\frac{\\pi}{2}}\\dfrac{\\sin x\\cos^{4}x}{1+x^{2}}dx$, $N=\\displaystyle\\int_{-\\frac{\\pi}{2}}^{\\frac{\\pi}{2}}\\left(\\sin^{3}x+\\cos^{4}x\\right)dx$, $P=\\displaystyle\\int_{-\\frac{\\pi}{2}}^{\\frac{\\pi}{2}}\\left(x^{2}\\sin^{3}x-\\cos^{4}x\\right)dx$, 则（　）。",
          "options": {
            "A": "$M<N<P$",
            "B": "$P<N<M$",
            "C": "$P<M<N$",
            "D": "$N<M<P$"
          },
          "answer": "C",
          "explanation": "$M$ 的被积函数为奇函数, 故 $M=0$；$N$ 中 $\\sin^{3}x$ 为奇函数积分零, $N=\\int_{-\\pi/2}^{\\pi/2}\\cos^{4}x\\,dx=\\dfrac{3\\pi}{16}>0$；$P$ 中 $x^{2}\\sin^{3}x$ 为奇函数积零, $P=-\\int_{-\\pi/2}^{\\pi/2}\\cos^{4}x\\,dx=-\\dfrac{3\\pi}{16}<0$。故 $P<M<N$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "试证：$F(t)=\\displaystyle\\int_0^{\\pi}\\ln\\left(t^{2}+2t\\cos x+1\\right)dx$ 为偶函数。",
          "options": {},
          "answer": "",
          "explanation": "$F(-t)=\\int_0^{\\pi}\\ln\\left(t^{2}-2t\\cos x+1\\right)dx$, 令 $x=\\pi-u$, 则 $F(-t)=-\\int_{\\pi}^{0}\\ln\\left(t^{2}+2t\\cos u+1\\right)du=\\int_0^{\\pi}\\ln\\left(t^{2}+2t\\cos x+1\\right)dx=F(t)$, 故为偶函数。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "计算 $\\displaystyle\\int_{-\\frac{\\pi}{2}}^{\\frac{\\pi}{2}}\\dfrac{\\cos^{4}x}{1+e^{-x}}dx$。",
          "options": {},
          "answer": "",
          "explanation": "由 $\\int_{-a}^{a}f(x)dx=\\int_0^{a}\\left[f(x)+f(-x)\\right]dx$ 可得 $\\int_{-\\pi/2}^{\\pi/2}\\dfrac{\\cos^{4}x}{1+e^{-x}}dx=\\int_0^{\\pi/2}\\cos^{4}x\\,dx=\\dfrac34\\cdot\\dfrac12\\cdot\\dfrac{\\pi}{2}=\\dfrac{3\\pi}{16}$（其中 $\\frac{1}{1+e^{-x}}+\\frac{1}{1+e^{x}}=1$）。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "已知 $f(x)$ 在 $(0,+\\infty)$ 内有定义, 对一切正实数 $x,y$ 有 $f(xy)=yf(x)+xf(y)$, 且 $f(x)$ 在 $x=1$ 处可导, $f'(1)=1$。(1) 证明 $f(x)$ 在 $(0,+\\infty)$ 内任一点处可导；(2) 求出 $f(x)$ 的解析式。",
          "options": {},
          "answer": "",
          "explanation": "令 $x=y=1$ 得 $f(1)=0$, $f'(1)=\\lim\\limits_{\\Delta x\\to0}\\dfrac{f(1+\\Delta x)}{\\Delta x}=1$。取 $y=1+\\dfrac{\\Delta x}{x}$, 由函数方程有 $f(x+\\Delta x)=\\left(1+\\dfrac{\\Delta x}{x}\\right)f(x)+xf\\left(1+\\dfrac{\\Delta x}{x}\\right)$, 故 $f'(x)=\\lim\\limits_{\\Delta x\\to0}\\dfrac{f(x+\\Delta x)-f(x)}{\\Delta x}=\\dfrac{f(x)}{x}+1$, 即 $f(x)$ 在 $(0,+\\infty)$ 内任一点可导。解初值问题 $\\begin{cases}f'(x)-\\dfrac{f(x)}{x}=1\\\\ f(1)=0\\end{cases}$ 得 $f(x)=e^{\\int\\frac{dx}{x}}\\left[\\int 1\\cdot e^{-\\int\\frac{dx}{x}}dx+c\\right]=x(\\ln x+c)$, 由 $0=f(1)=c$ 得 $f(x)=x\\ln x$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "已知 $f(x)=\\displaystyle\\int_x^{x+1}\\sin\\left(e^{t}\\right)dt$, 证明：$e^{x}\\left|f(x)\\right|\\le2$。",
          "options": {},
          "answer": "",
          "explanation": "令 $u=e^{t}$, 则 $t=\\ln u$, $dt=\\dfrac1u du$, 所以 $f(x)=\\int_{e^{x}}^{e^{x+1}}\\dfrac{\\sin u}{u}du=-\\int_{e^{x}}^{e^{x+1}}\\dfrac1u d\\cos u=-\\left.\\dfrac{\\cos u}{u}\\right|_{e^{x}}^{e^{x+1}}-\\int_{e^{x}}^{e^{x+1}}\\dfrac{\\cos u}{u^{2}}du$。于是 $|f(x)|\\le\\dfrac{1}{e^{x+1}}+\\dfrac{1}{e^{x}}+\\int_{e^{x}}^{e^{x+1}}\\dfrac{1}{u^{2}}du=\\dfrac{2}{e^{x}}$, 即 $e^{x}|f(x)|\\le2$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "求极限 $\\lim\\limits_{n\\to\\infty}\\displaystyle\\int_0^{1}\\dfrac{x^{n}e^{x}}{e^{x}+1}dx$。",
          "options": {},
          "answer": "",
          "explanation": "由于 $0\\le\\dfrac{x^{n}e^{x}}{e^{x}+1}\\le x^{n}$, $x\\in[0,1]$, 故 $0\\le\\lim\\limits_{n\\to\\infty}\\int_0^{1}\\dfrac{x^{n}e^{x}}{e^{x}+1}dx\\le\\lim\\limits_{n\\to\\infty}\\int_0^{1}x^{n}dx=\\lim\\limits_{n\\to\\infty}\\dfrac{1}{n+1}=0$, 由夹逼准则原极限 $=0$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "求极限 $\\lim\\limits_{x\\to+\\infty}\\dfrac1x\\displaystyle\\int_0^{x}\\left(t-[t]\\right)dt$, 其中 $[t]$ 为不超过 $t$ 的最大整数。",
          "options": {},
          "answer": "",
          "explanation": "由 $0\\le t-[t]<1$ 得 $\\dfrac{1}{[x]+1}\\cdot\\dfrac{[x]}{2}=\\dfrac{\\int_0^{[x]}(t-[t])dt}{[x]+1}\\le\\dfrac{\\int_0^{x}(t-[t])dt}{x}\\le\\dfrac{\\int_0^{[x]+1}(t-[t])dt}{[x]}=\\dfrac{1}{[x]}\\cdot\\dfrac{[x]+1}{2}$, 两端极限均为 $\\dfrac12$, 故由夹逼准则原极限 $=\\dfrac12$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "高等数学 C(1)例 5 设 /f(x) 在 (-co,+co) 上有定义 , 证明 : (1) #y=f(x) 的图形关于直线 x =a (a>0) 对称 , 则 f(x+a) = f(a-x) ; (2) 若 = /f(x) 的图形关于直线 x=1,x=2 对称 , 则 f(x) 是周期的偶函数。分析 (1) 若 y= f(x) 的图形关于直线 x=d4 对称点为 (x,“) 与 (x。y) , 则X 三 2Q~XxX , Y=y > f(x)=f(2a-x)反之 , 若 f(2a-x)= f(x), Wy= fx) 关于直线 x=a 对称证 (1) 必要性 : VxeR, Fi f(x)=f(2a-x), I f(x+a)= f [2a-(x+a)] = f(a-x)充分性 : 若 VxeR, A f(xt+a)=f(a-x), , 则f(x) = flat(x-a)|= f[a-(x-",
          "options": {
            "A": "] = f(2a-x) (2) RRB f(x+ = f(—-x), f(x+2)=f2-x), , 刑f(x)=f[l+@-D] = f[I-@-D] = f(2-x) = f(x +2) f-x)= f[l-@tD] = f [I+ @ 4D] = £24) = fo) HA f(x) 是以 2 为周期的偶函数Y+ 一 - 丁的有界性例 6 判断函政 y解由 as+5 >2a5 , 有 x +2x+2=(x+1)“+1>2(x+1) , 则2x+2 |_|_2x+2 | _|2Cr+D| _ +2x+2| [(x+1? 41] |2(x4+1) 3. 2x+2 11 2x+2 刹 3 2 x°+2x42 2 2 x +2x4+2 2| 2例 7 设 2+L =1 (A>0,u>0), , 证明 : (1) A f(x) 是 [0,+oo) 的单减函数 , 则 (x)SAXf(ax)+ LAf(Lx) ; (2) 若 L 是 (0,+co) 的单减函数 , 则 (x)< f(Ax)+ f(x) ; (3) f(a+",
            "B": "< f("
          },
          "answer": "",
          "explanation": "",
          "src": "szu-ocr-gs-c"
        },
        {
          "type": "solve",
          "q": "高等数学 C(1)例 5 设 /f(x) 在 (-co,+co) 上有定义 ,",
          "options": {},
          "answer": "",
          "explanation": "(1) #y=f(x) 的图形关于直线 x =a (a>0) 对称 , 则 f(x+a) = f(a-x) ; (2) 若 = /f(x) 的图形关于直线 x=1,x=2 对称 , 则 f(x) 是周期的偶函数。分析 (1) 若 y= f(x) 的图形关于直线 x=d4 对称点为 (x,“) 与 (x。y) , 则X 三 2Q~XxX , Y=y > f(x)=f(2a-x)反之 , 若 f(2a-x)= f(x), Wy= fx) 关于直线 x=a 对称证 (1) 必要性 : VxeR, Fi f(x)=f(2a-x), I f(x+a)= f [2a-(x+a)] = f(a-x)充分性 : 若 VxeR, A f(xt+a)=f(a-x), , 则f(x) = flat(x-a)|= f[a-(x-",
          "src": "szu-ocr-gs-c"
        },
        {
          "type": "single",
          "q": "高等数学 C(1) (3) 4x=a+b, a=“, p=, il at+b a+b f(",
          "options": {
            "A": "+0)= 4极限存在的充要条件 : lim ( = A= lim f(x) (4) 极限的性质唯一性 : 若 lim f(x)= 4, Sl Ame保号性 : 若 lim f(x) =A, WUAE x, 的某邻域内A>0(A<0) > f(x)>0(f(x) <0): f(x) 20(f(x) <0) 二 4>0(450)有界性 : Fi lim f(x)= , 则在 x 的棠邻域内 ,/(x) 有界 2. 无穷小与无穷大C1) 定义 : 以 0 为极限的变量称无穷小量 ; 以 o 为极限的变量称无穷大量 ;同一极限",
            "B": "2 flat)第 2 章极限与连续$ 2.1 _ 极限 1. 极限的概念(1) 数列的极限 : Ys >0 ,3N ( 正整数 ) , 当 p> N 时 , 恒有 [r, - 刊 <8 limx,=4 “ 或 x 一 4 ( 一 oo)几何意义 : 在 (4-s, Ate) Zh, {x} ES AAD x ay (2) 函数的极限x 一吊的极限 : Vs >0,3X >0, 当门 > 爻时 , 恒有 |f(x) - 才 <s lim f(x)=A Kf (x) > A (x9)几何意义 : 在 (AX <x <X) ZH, f("
          },
          "answer": "",
          "explanation": "",
          "src": "szu-ocr-gs-c"
        },
        {
          "type": "single",
          "q": "高等数学 C(1)若 lim f(",
          "options": {
            "A": "= f(0), a~a', J fal) ~ f(a’) 4, RRS EIEN ( 设 lim f(x)= 4, limg(x)=",
            "B": "\" lim(1+ - 一厂lim(1+—\") [oo]公式 3: lim(L+aQ)“ =elme“ , 一般地 ,lim(1+Q)7 = elms 0 n<m公式 4: lim GAS 土一十 Gb _ |im 0X”) yy eb x\" 4b x beth eh x” |b OO n>m 6. 几个常用极限 (a > 0,a#<1) (1) lim¥a=1, lim¥Vn=1; (3) lime? =+o0, lime*=0; x 30* x30\". 1 “ 工lim arctan — = — C55 一 2. 1 兀lim arctan 一 = 一一x 2 x30\" (2) limx*=1, lim x = +oo ; x>0* X 一 +oo (4) lim In x = -oo ; x >0* 0 |gl<l 1 (6) lmg =) ‘Fl? es 1 g =1不存在 g = -1",
            "C": "_ 4 (B20) g(x) limg(x) B 5. 准则与公式 Cima=0, limB=0)准则 1: ( 夹逼定理 ) 若 p(x) < f(x) < y(x) , 则limg(x)=limy(x)=A 二 lim f(x) =4准则 2:, ( 单调有界数列必有极限 )若 (x,} 单调 , Alx|<M (〈《M >0 ) , 则 limx, 存在 ( {(x,} 收敛 )准则 3: ( 主部原则〉lim 24°) - lim Q ; lim 22L+0Ol200 - lim O11) +o()) B ©, +0,(%,) 0,(%,)公式 1: lim=2%=21 3 tim 59 图 ] _1 x30 xX 园0 lim(l+xJ P lim(1+ [ 目公式 2: es 1 二 > 1 =e lim( +"
          },
          "answer": "",
          "explanation": "",
          "src": "szu-ocr-gs-c"
        },
        {
          "type": "single",
          "q": "高等数学 C(1) 2x+Inx lim 22410, lim 22219 a广二 er x = err x = e解法 1 lim(l+ 与 + 一力 = lim (1+ nao n n 弋一 > 十 0解法 2 lim(l+ 与 + 不加 = him] 1+2-+0(29] = lim(1+2)\" _ e nn n n 历一 00 n n n->0 n例 9 求下列极限式的常数 a, 5,c 的值2",
          "options": {
            "A": "lim (1+ x) ~(ax + bx ) _ X 一 0 Vx‘ +3-[a+b(x-1)+e(x-1) | _0 2 (2) lim j xl (x-1) In(L+.x)—(ax+hx*) _ (1) lim 2 _ 2 C _ 2解 lim N+) (a+ bx\") _ ig! a—(a+2",
            "B": "x—2bx a= par x x90 2x(1+x) = Jim 1+25+25x _ 1 py = pe? x90 2 42x 2 2 ©) lim Vx LotecD+ce - ] _ x>l 尤一解设 f(r)J=vx*+3-[a+D(x-D+c(x-D2]|, 则tim AC9 tim LO) jim£@ _0 二 ty z ( z rt -0 m > = lim =lim xol(x-] -12%(x-1l) 1 2 => a=2, b=l, c=2 4 5. 利用拉格朗日中值定理求极限解题思路 _ 设 Co) 在 [x「,x] 上可导 , 则在变量 x 同一极限过程中F(%) =~ FDP - HH < 卡 < 吊例 10 求下列极限(1) lim 一一 (2) lim (sinyXYT_sinvX) x30 x-SINX 弋一 > 十 00 (1) lim “ —£_, x>0 八一 SIh 弋解法 1 UE f()=e', Wl f(t) Ze [sinx, x] 或 [x,sinx] 满足拉氏条件 , sinx lim - 一 = lime* =lime* =1 €&€(sinx, x) x>0 x-—siInx x0 < 一 0、、 65 一 e5nx “E* 一 e5nx cosX ,。 e* 一 eynx cos x解法 2 lim — = lim ———_—— = lim ——_.——— x90 X 一 SInX *°0 1|-—cosx x0 x /2 <!-- footer 28 -->"
          },
          "answer": "",
          "explanation": "",
          "src": "szu-ocr-gs-c"
        },
        {
          "type": "single",
          "q": "高等数学 C(1) -e\"+C, x<0解得 CL-1=1+C:,C,=CL-2, 故 jedx = er+CL-2 x20 Part 2 模拟试题高等数学 C(U 模拟试题 一、选择与填空题 ( 每题 3 分 , 共 18 分 ) 1. 当 x 一 0 时 ,x(x+sinx) 与 x 比较是 ( ) A . 同阶但不等价无穷小 B . 等价无穷小C . 高阶无穷小 D . 低阶无穷小 2. 曲线 y =x? -3x 上切线平行于 x 轴的点有 ( ) A.(0.0) B12) “C.CL2) D .(L-2) 3. 若 | f(x)dx=x’e*+e 则 f(x) = ( )",
          "options": {
            "A": "xe®",
            "B": "x2e*",
            "C": "2xe*",
            "D": "e*(2x-x’) 4 求极限 ]im C2 3)s= X 一 1 TO 5. 设 e 是 f(xo0 的原函数 , 则「xfCodx = 6 曲线 ye 的垂直渐近线是_ = 计算题 : ( 每题 6 分 , 共 48 分 ) 2 一 1. 求极限 lim 2 <3X+2 x3>2 XK2 一小 2. 求极限 lim(_1 _ - 4) x>0 sinx x 44"
          },
          "answer": "",
          "explanation": "",
          "src": "szu-ocr-gs-c"
        },
        {
          "type": "solve",
          "q": "高等数学 C(1)高等数学 C(U 模拟试题答案 一、选择与填空题 ( 每题 3 分 , 共 18 分 ) 1.A 2D 3.D 4.e4 5.xe*-e*+C 6.x=1 = 计算题 : 〔每题 6 分 , 共 48 分 ) 1. 求极限 lim 23 *2 m2? 4",
          "options": {},
          "answer": "",
          "explanation": "原式 =lim 22-3 x2 2x 1二一 (6 分 )] 分(4 分 )、 . 1 1 2. 求极限 lim( 一一 - 一 ) x>0 sInx Xx",
          "src": "szu-ocr-gs-c"
        },
        {
          "type": "solve",
          "q": "高等数学 C(1)一 ey -y = (6 分 )式一 C 一 5. 设 y =e/“ , 求",
          "options": {},
          "answer": "",
          "explanation": "y' =e! f(x) C2 分 ) yal OF (r+ 丫 (x)) 〈6 分 ) 6.1 y=2* sin’ x, dy",
          "src": "szu-ocr-gs-c"
        },
        {
          "type": "solve",
          "q": "高等数学 C(L) 1 求极限 lim 一一一 . (10 分 )一广弋=x? nist x[ILLxIn(+ 上",
          "options": {},
          "answer": "",
          "explanation": "lim =lime mc Y= lime. me x (4 分 )弋一 > 十 0 ( + 一厂飞一十 00 弋一 > 十 0因为I_1L-In0+0 1 lim x{1—xIn(1+4)} = lim C 工 = lim aaa —1+t _ jim “ 工二一xt x 0 t 10\" him 24 10° 2(1+t) 2 (9 分 ) x !所以 lim —“— =e? (10 分 )弋一 > 十 0 1 x (1+—) x 2. 求孕 , 订 ,... Abn. . 中的最大值 .(10 分",
          "src": "szu-ocr-gs-c"
        }
      ]
    },
    {
      "id": "gs_mvt",
      "name": "中值定理与导数应用",
      "questions": [
        {
          "type": "single",
          "q": "两条水平渐近线 , 两条饭广添近经。 7. R 园 [ 子) rere 23 (",
          "options": {
            "A": "polis x#-} (buy (8) / = - 仪胡的0, 工二一 | vitx-1 oo eed () /=1 vz x7 dy",
            "B": "- (",
            "C": "0",
            "D": "f(x)= fF an 0, xs0 11. 设 / = 乙 +4 -3x-1, WHR SC 〔《 ) . ("
          },
          "answer": "",
          "explanation": "",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "设 $f(x)$ 为定义在 $(-l,l)$ 内的奇函数, 若 $f(x)$ 在 $(0,l)$ 内单调增加, 则 $f(x)$ 在 $(-l,0)$ 内（　）。",
          "options": {
            "A": "单调增加",
            "B": "单调递减",
            "C": "先增加后递减",
            "D": "先递减后增加"
          },
          "answer": "A",
          "explanation": "任取 $x_1,x_2\\in(-l,0)$, $x_1<x_2$, 则 $-x_1,-x_2\\in(0,l)$ 且 $-x_2<-x_1$, 由奇函数得 $f(x_1)<f(x_2)$, 故也单调增加。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "函数 $f(x)=e^{-x}\\cos x$ 在 $[0,\\infty)$ 内是（　）。",
          "options": {
            "A": "奇函数",
            "B": "偶函数",
            "C": "单调函数",
            "D": "有界函数"
          },
          "answer": "D",
          "explanation": "$f(-x)=e^{x}\\cos x\\ne\\pm f(x)$, 故非奇非偶；由图像知无单调性；$|f(x)|\\le e^{-x}\\le1$, 故有界。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "证明题：设 $f(x)$ 可导, 试证 $f(x)$ 的两个零点之间一定有 $f(x)+f'(x)$ 的零点。",
          "options": {},
          "answer": "",
          "explanation": "设 $x_1,x_2$ 为 $f(x)$ 的两个零点, 构造辅助函数 $g(x)=e^{x}f(x)$, 则 $g(x_1)=g(x_2)=0$。从而可以对 $g(x)$ 在 $x_1,x_2$ 之间使用罗尔定理, 所以存在 $\\xi$ 在 $x_1,x_2$ 之间, 使得 $g'(\\xi)=0$, 也即 $e^{\\xi}\\left[f(\\xi)+f'(\\xi)\\right]=0$, 故 $f(\\xi)+f'(\\xi)=0$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "设 $f(x)$ 在 $(a,b)$ 内的点 $x_0$ 处取得最大值, 且 $|f''(x)|\\le K\\ (a\\le x\\le b)$。证明：$|f'(a)|+|f'(b)|\\le K(b-a)$。",
          "options": {},
          "answer": "",
          "explanation": "因 $x_0$ 是最大值点, $f'(x_0)=0$。在 $[a,x_0]$ 上对 $f'$ 应用拉格朗日定理：$f'(x_0)-f'(a)=f''(\\xi_1)(x_0-a)\\ (a<\\xi_1<x_0)$, 即 $f'(a)=f''(\\xi_1)(a-x_0)$, 故 $|f'(a)|\\le K(x_0-a)$；同样在 $[x_0,b]$ 上 $f'(b)=f''(\\xi_2)(b-x_0)\\ (x_0<\\xi_2<b)$, 故 $|f'(b)|\\le K(b-x_0)$。两式相加即得结论。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "在原点附近, 试用一个二次多项式近似代替函数 $f(x)=3+\\displaystyle\\int_0^{x}\\dfrac{1+\\sin t}{2+t^{2}}\\,dt$。",
          "options": {},
          "answer": "",
          "explanation": "$f(0)=3$；$f'(x)=\\dfrac{1+\\sin x}{2+x^{2}}$, $f'(0)=\\dfrac12$；$f''(x)=\\dfrac{(2+x^{2})\\cos x-2x(1+\\sin x)}{(2+x^{2})^{2}}$, $f''(0)=\\dfrac12$。故泰勒多项式近似为 $f(x)\\approx f(0)+\\dfrac{f'(0)}{1!}x+\\dfrac{f''(0)}{2!}x^{2}=3+\\dfrac12x+\\dfrac14x^{2}$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "讨论函数 $f(x)=\\dfrac{\\ln x}{x}$ 的单调性, 并证明 $e^{\\pi}>\\pi^{e}$。",
          "options": {},
          "answer": "",
          "explanation": "令 $f'(x)=\\dfrac{1-\\ln x}{x^{2}}=0$ 得 $x=e$。当 $x\\in(0,e)$ 时 $f'(x)>0$, $f(x)$ 单调增；当 $x\\in(e,+\\infty)$ 时 $f'(x)<0$, $f(x)$ 单调减。又 $\\pi>e$, 所以 $f(\\pi)<f(e)$, 即 $\\dfrac{\\ln\\pi}{\\pi}<\\dfrac{\\ln e}{e}$, 即 $e\\ln\\pi<\\pi\\ln e$, 故 $e^{\\pi}>\\pi^{e}$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "设函数 $f(x)$ 在 $[0,1]$ 上连续且单调递减, 证明对任意的 $q\\in[0,1]$, 有 $\\displaystyle\\int_0^{q}f(x)dx\\ge q\\int_0^{1}f(x)dx$。",
          "options": {},
          "answer": "",
          "explanation": "$\\int_0^{q}f(x)dx-q\\int_0^{1}f(x)dx=\\int_0^{q}f(x)dx-q\\left[\\int_0^{q}f(x)dx+\\int_q^{1}f(x)dx\\right]=(1-q)\\int_0^{q}f(x)dx-q\\int_q^{1}f(x)dx$。由积分中值定理 $=q(1-q)f(\\xi_1)-q(1-q)f(\\xi_2)$, 其中 $\\xi_1\\in[0,q]$, $\\xi_2\\in[q,1]$；因 $f$ 单调递减有 $f(\\xi_1)\\ge f(\\xi_2)$, 故上式 $\\ge0$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "高等数学 C(1) CD 若 g(7) = 广 (7)), 将和题改写为广 ($) =[ 广 (),C] 的形式 , 先证广 (5) = 茂中值定理代数式 , 并化为某中值定理的标准形式 , 从而引入辅助函数求解 : (2) 若命题可改写为广 ($)/8g「() =C 的形式 , 分别验证 f(x). g(x) 满足拉格朗日中值定理或柯西中值定理条件 , 比较两结论求解 : (3) 将等式中含 5 的因子与含 7 的因子分别移至等式两边 , 根据题意确定区间内点 x e(a, 5) , 分别对相应函数在 [a,x,] , [x,, 切上应用拉格朗日中值定理或柯西中值定理列方程 , 再将相应结论联立求解 GER, €e(a,x,), 7€(xb)) 。例 4 设 /(x) 在 [a, D] 上可导 , 且 /(a) = /(0) =1, 证明eLin+f'Ml=1. 7e(a.0)证即证 e’f(m)+e\"f'(n)= [e 一 (x)] 善 =e UE F(x) =e\" f(x)» WU F(x) tela, 5] 上满足拉格朗日中值定理的所有条件 , 37 (a, ) , 使得ZQJ-A0)-Fo 二 LQJ-eAX00 _ or prep) b-a b-a HF f(",
          "options": {
            "A": "= f(",
            "B": "=1, i <=\" er fl) +e\"f') Ht o(x)=e\", tela, ] 上运用拉格朗日中值定理有 one We, Ee("
          },
          "answer": "",
          "explanation": "",
          "src": "szu-ocr-gs-c"
        },
        {
          "type": "single",
          "q": "=1, i <=\" er fl) +e\"f') Ht o(x)=e\", tela, ] 上运用拉格朗日中值定理有 one We, Ee(",
          "options": {
            "A": "_at+b , f()- LM _ 丨 07) 5-a 27 in = b-a 2n Weg(x)=x°, HRS (x). g(x) 在 [a,5] 上可导 , 且 g「(x) 40, BMP理有至少存在一点 ] s(a, ) , 使得A(0)J-A(",
            "B": "— f("
          },
          "answer": "",
          "explanation": "",
          "src": "szu-ocr-gs-c"
        },
        {
          "type": "single",
          "q": "故 e\"f(mte'f(m=e > e[f(n)+ f=! PS “ 设函数 /(x) 在 [a, D] 上连续 , 在 (a, 5) 内可导 (a > 0), 证明 : 存在at+b 7 E(a, ) , 使得丫 (5) = “an 707证由拉格朗日中值定理知乙一 = f(€), e(a, ) , 再证f(b)— f(a) _at+b , f()- LM _ 丨 07) 5-a 27 in = b-a 2n Weg(x)=x°, HRS (x). g(x) 在 [a,5] 上可导 , 且 g「(x) 40, BMP理有至少存在一点 ] s(a, ) , 使得A(0)J-A(",
          "options": {
            "A": "f'n) _, £(",
            "B": "- f("
          },
          "answer": "",
          "explanation": "",
          "src": "szu-ocr-gs-c"
        },
        {
          "type": "solve",
          "q": "高等数学 C(1) CD 若 g(7) = 广 (7)), 将和题改写为广 ($) =[ 广 (),C] 的形式 , 先证广 (5) = 茂中值定理代数式 , 并化为某中值定理的标准形式 , 从而引入辅助函数求",
          "options": {},
          "answer": "",
          "explanation": "(2) 若命题可改写为广 ($)/8g「() =C 的形式 , 分别验证 f(x). g(x) 满足拉格朗日中值定理或柯西中值定理条件 , 比较两结论求",
          "src": "szu-ocr-gs-c"
        },
        {
          "type": "solve",
          "q": "故 e\"f(mte'f(m=e > e[f(n)+ f=! PS “ 设函数 /(x) 在 [a, D] 上连续 , 在 (a, 5) 内可导 (a > 0),",
          "options": {},
          "answer": "",
          "explanation": "存在at+b 7 E(a, ) , 使得丫 (5) = “an 707证由拉格朗日中值定理知乙一 = f(€), e(a, ) , 再证f(b)— f(a) _at+b , f()- LM _ 丨 07) 5-a 27 in = b-a 2n Weg(x)=x°, HRS (x). g(x) 在 [a,5] 上可导 , 且 g「(x) 40, BMP理有至少存在一点 ] s(a, ) , 使得A(0)J-A(",
          "src": "szu-ocr-gs-c"
        },
        {
          "type": "single",
          "q": "高等数学 C(1) C1) 将不等式移项使不为零的一边设为辅助函数 , 或恒等变形引出辅助函数 , 利用函数的单调性求证 , 当一阶导数不能判别时 , 可用二阶或更高阶导数判别 ; C2) 利用闭区间连续函数的有界和最值定理证明不等式 ; C3) 利用函数曲线的凹凸性的定义证明不等式C4) 将不等式的代数式部分写成某中值定理的标准形式 , 由此引出辅助函数并验证其满足相应中值定理 , 利用 a < & < 的恒等变形求解 ;例 6 _ 证明 : aq「 >b*, b>a>e分析 : 若由 a -5“ >0 作辅助函数 a -x“ > 0 , 证日芒年调伯有图难将不等式变形为 5lIna>alIn5 > 白问题归结为求 2 的单调性。Ina Inb证后 /Gg - 八 , f=! = “<0 (x>e), ww ood > > 一例 7 “ 证明 mbm as 46-2 (e<a<b<e’) e证法 1 即证 In’ b-In?a~(b-",
          "options": {
            "A": "证法 2 即证 e nt, 2 五 , 设 /(x) =In「 x 在 [a,D] 上应用拉格朗日中值定理得In? b-In?a _2Ing “(b-",
            "B": ">¢ ("
          },
          "answer": "",
          "explanation": "",
          "src": "szu-ocr-gs-c"
        },
        {
          "type": "single",
          "q": ">¢ (a) I 5 一公 5> In?a-a 二 In? b-In?a>— (ba)证法 2 即证 e nt, 2 五 , 设 /(x) =In「 x 在 [a,D] 上应用拉格朗日中值定理得In? b-In?a _2Ing “(b-",
          "options": {
            "A": "26",
            "B": "2 In x _ 20 mx) <9 (x>e), ox) > p(x) >p(e2) , 则X设 g(x) = 一 0 (x) = one Zine’ = 丈 , $e(a,5)C (e,e“) é e In25-In:a 4 (b-"
          },
          "answer": "",
          "explanation": "",
          "src": "szu-ocr-gs-c"
        },
        {
          "type": "solve",
          "q": "高等数学 C(1) C1) 将不等式移项使不为零的一边设为辅助函数 , 或恒等变形引出辅助函数 , 利用函数的单调性求证 , 当一阶导数不能判别时 , 可用二阶或更高阶导数判别 ; C2) 利用闭区间连续函数的有界和最值定理证明不等式 ; C3) 利用函数曲线的凹凸性的定义证明不等式C4) 将不等式的代数式部分写成某中值定理的标准形式 , 由此引出辅助函数并验证其满足相应中值定理 , 利用 a < & < 的恒等变形求解 ;例 6 _",
          "options": {},
          "answer": "",
          "explanation": "aq「 >b*, b>a>e分析 : 若由 a -5“ >0 作辅助函数 a -x“ > 0 , 证日芒年调伯有图难将不等式变形为 5lIna>alIn5 > 白问题归结为求 2 的单调性。Ina Inb证后 /Gg - 八 , f=! = “<0 (x>e), ww ood > > 一例 7 “ 证明 mbm as 46-2 (e<a<b<e’) e证法 1 即证 In’ b-In?a~(b-",
          "src": "szu-ocr-gs-c"
        },
        {
          "type": "solve",
          "q": "高等数学 C(1) lim e —e\"\"* cos’ x—e\"\"* sinx x0 x = lim(e* —e\"™ cos’ x +3e\"™ sin xcos x +e\" cos x) = 1 (2) lim (sinvx+1 ~sin Vx)解法 1 BE f(t) =sinVt , 显然当 x> 0 时 , +(0 在 [r,x+] 可导 , fim (sinvx+1 ~sinVx) - 势驿取 - & €(x,x+1)解法 2 lim (sinvx +1 ~sin Vx) = lim 20s VALVE 5 VR = lim 2cosYX+1+VXsin Eg x 一 +oo 2 2(vX 十 1 +x) 6. 利用导数证明恒等式解题思路 CL) Armee f(x) 在区间上的导数恒为零 , 则丫 (x) 必为常数 ; C2) 利用拉格朗日中值定理的推论求证。例 11",
          "options": {},
          "answer": "",
          "explanation": "“4x21, 2aretan x +aresin \"> =十弋式井 1 , 则2x +x? 1, 2 2x ] 2(1+ )-4x2 2 1+xX2 2(L-x2) x)=——4|1- (yp | OE 二一十一工一 < 一丨心十 B ca | (+x) + |l-x*] (4x)证 4 f(x) =2arctan x +arcsin 0 PUA f(x)=C, x21, Mf(v3)=2, i 2arctan x-+-aresin z - 7. 利用导数讨论方程的根及参数的范围解题思路(1) 将方程移项使右端为零 , 左端不为零部分设为辅助函数 , 再由参数的取值范围分别确定辅助函数的零点及个数 ; (2) 将方程移项使右端为常数 , 分别设左右两边为辅助函数 , 结合函数的性态讨论两曲线交点的个数及对应参数的取值范围。例 12 若 G 在 [0.l] 上可导 , 且 0<7(<1l, 在 (0.0 内广 ( BRA sel, iEW: f(x) =x 在 (0.1) 内有且仅有一实数。证存在性 : 设 pCr) = (x)-x, 则 p(x) 在 [0.l] 上可导 , 必连续 , 昆(0)=f(0)>0; g()=f()-1<0由零点定理有 0%) =f(%)—%) =O 力 (0.0)唯一性 : 分别用三种方法证明(1) f()4l1 > g(x)= 丫 (x)-1#0 => g(x) 在 (0,1) 内单调二 Xo 唯一。 <!-- footer 29 -->",
          "src": "szu-ocr-gs-c"
        },
        {
          "type": "solve",
          "q": "高等数学 C(1) … 存在 5e(0,D) , 使得 Q+ 马 zint+0) - rye (4 分 ) x-0 1+é 0<E<x 1 1火一一人一一 < 1 1+x 1+é即有一一 <In(l+x) <x 成立 (7 分 ) x | | | | | --- | --- | --- | | | | | | | | | | | | | | | | | | | | | 五、判定曲线 y =xe“ 的单调性、极值、凹向及拐点 .(10 分 )",
          "options": {},
          "answer": "",
          "explanation": ")=xe“ 的定义域为 (-oo0,+oo) (1 分 ) y' =e *-xe* =e *(1-x)后丫 =0, 得 x=1 G3 分 )] =-2e*+xe* 二 e“(X 一 2) (5 分 ) (8 分 )当 x=1 时 , 有极大值 /(0=e“ (9 分 )当 x=2 时 ,(2,2e“) , 拐点为 x = 2 (10 分 ) 六、某厂每批生产某种商品 x 单位的费用为 C(x) =5x+200 〔( 元 ), 得到的收益是R(x) =10x-0.01x? ( 元 ) 2: (10 分 ) ( 生产 10 个单位该商品的边际成本和边际收益 ; (2) 每批应生产多少单位时才能使利润最大 .",
          "src": "szu-ocr-gs-c"
        }
      ]
    },
    {
      "id": "gs_deriv",
      "name": "导数与微分",
      "questions": [
        {
          "type": "single",
          "q": "y=-x+1 (CE y=x+1 _(D) y=x-1 14. 设川 %)#0,/ ( 史任点 x=x 处许统 , 则八习在为处可导是 |/(x 在为处 of 导的oat. (A) 充分非必女 (B8) 光妇 (C) 乃妓非充分 D) 非充分干此罗 15. 函数 = nx (1- 义的双分加 ( (",
          "options": {
            "A": "ATCyz /(n) (",
            "B": "f(x) S() <!-- footer",
            "D": "S()s S(4) ( 高等数学 A (17〉期中考试试卷 A 卷第 3 页共 6 页 -->",
            "C": "S(x)2 S%) ("
          },
          "answer": "C",
          "explanation": "",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "若 $F(x)=\\displaystyle\\int_0^{x}(2t-x)f(t)\\,dt$, 其中 $f(x)$ 在区间 $(-1,1)$ 二阶可导且 $f'(x)>0$, 则（　）。",
          "options": {
            "A": "函数 $F(x)$ 必在 $x=0$ 处取得极大值",
            "B": "函数 $F(x)$ 必在 $x=0$ 处取得极小值",
            "C": "函数 $F(x)$ 在 $x=0$ 处没有极值, 但点 $(0,F(0))$ 为曲线 $y=F(x)$ 的拐点",
            "D": "函数 $F(x)$ 在 $x=0$ 处没有极值, 点 $(0,F(0))$ 也不是曲线 $y=F(x)$ 的拐点"
          },
          "answer": "C",
          "explanation": "把 $x$ 提出积分号：$F(x)=2\\int_0^{x}tf(t)dt-x\\int_0^{x}f(t)dt$, 求导得 $F'(x)=2xf(x)-\\int_0^{x}f(t)dt-xf(x)=xf(x)-\\int_0^{x}f(t)dt$, 且 $F'(0)=0$；再求导 $F''(x)=f(x)+xf'(x)-f(x)=xf'(x)$。因 $f'(x)>0$, $F''(x)$ 在 $x=0$ 两侧变号, 故 $(0,F(0))$ 是拐点；又 $F''$ 在 $0$ 两侧异号、$F'$ 不取极值, 所以 $F$ 在 $x=0$ 无极值。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "高等数学 C(1) (2) 三角函数的高阶导数 : 利用三角积化和差与倍角公式降低函数的次数 , FRAN (sinkx)’”, ,(cos)“ 的公式求解。例 13 求下列函数的 p 阶导数(1) y (c #0)解法 1 户英式陈法御a be-ad 1 4 be-ad一十一一二一十一一C C X+9Q/1C c C (n) y= 气不【目 4 厂 _ 0c-ad CDC2)..(C1Ln+DG+5J7 y = 2 C _be- =a vn “cn 7 qyn (bo—ad)c\"\"'n! (—I)\"nl(x+ 6 =(-l) ea解法 2 HAY” =Cy, (yr = 2 x x ab yay 86-ad V8 yn (yy Demad Jen C C cx+d (cx+d)\"\" (2) y=sinxsin2xsin3x解 y= = (cos 2x—cos4x)sin2x = (sin 2x+sin 4x —sin6x) 1 . X . X . na =_| 2” sin(2x +) + 4” sin(4x +) —6” sin cr 不 ) “ il EIEIO SIONS)第 4 章中值定理与导数的应用$ 4.1 微分中值定理 1. 罗尔定理 _ 若 ( tla ] 连续 , 在 (a, ) 内可导 , 且 /(",
          "options": {
            "A": "= f(",
            "B": ""
          },
          "answer": "",
          "explanation": "",
          "src": "szu-ocr-gs-c"
        }
      ]
    },
    {
      "id": "gs_continuity",
      "name": "无穷小与连续性",
      "questions": [
        {
          "type": "solve",
          "q": "设函数 $f(x)$ 连续, $g(x)=\\int_0^{1}f(xt)\\,dt$, 且 $\\lim\\limits_{x\\to0}\\dfrac{f(x)}{x}=A$, $A$ 为常数。求 $g'(x)$ 并讨论 $g'(x)$ 在 $x=0$ 处的连续性。",
          "options": {},
          "answer": "",
          "explanation": "由 $f(0)=0$ 知 $g(0)=0$。$x\\ne0$ 时作代换 $u=xt$：$g(x)=\\dfrac{\\int_0^{x}f(u)du}{x}$, 故 $g'(x)=\\dfrac{xf(x)-\\int_0^{x}f(u)du}{x^{2}}\\ (x\\ne0)$；$g'(0)=\\lim\\limits_{x\\to0}\\dfrac{\\int_0^{x}f(u)du}{x^{2}}=\\lim\\limits_{x\\to0}\\dfrac{f(x)}{2x}=\\dfrac A2$。又 $\\lim\\limits_{x\\to0}g'(x)=\\lim\\limits_{x\\to0}\\dfrac{xf(x)-\\int_0^{x}f(u)du}{x^{2}}=A-\\dfrac A2=\\dfrac A2=g'(0)$, 故 $g'(x)$ 在 $x=0$ 处连续。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "设 $f(x),g(x)$ 都在 $[a,b]$ 上连续, 且在 $(a,b)$ 内可微, 对于 $(a,b)$ 内的 $x$ 有 $g'(x)\\ne0$, 则在 $(a,b)$ 内至少存在一点 $\\xi$, 使 $\\dfrac{f'(\\xi)}{g'(\\xi)}=\\dfrac{f(\\xi)-f(a)}{g(b)-g(\\xi)}$。",
          "options": {},
          "answer": "",
          "explanation": "令 $\\varphi(x)=\\left[f(a)-f(x)\\right]\\left[g(b)-g(x)\\right]$。由已知 $\\varphi(x)$ 在 $[a,b]$ 上连续, 在 $(a,b)$ 内可微, 且 $\\varphi(a)=\\varphi(b)=0$, 由罗尔定理, 存在 $\\xi\\in(a,b)$ 使 $\\varphi'(\\xi)=0$, 即 $-f'(\\xi)\\left[g(b)-g(\\xi)\\right]+\\left[f(a)-f(\\xi)\\right]\\left[-g'(\\xi)\\right]=0$。由于对 $(a,b)$ 内的 $x$ 有 $g'(x)\\ne0$, 从而 $g(b)-g(\\xi)=g'(\\xi_1)(b-\\xi)\\ne0,\\ \\xi_1\\in(\\xi,b)$, 因而原式成立。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "设函数 $f(x)$ 在 $[0,1]$ 上连续, 在 $(0,1)$ 内可微, 且 $f(0)=f(1)=0$, $f\\left(\\dfrac12\\right)=1$。证明：(1) 存在 $\\xi\\in\\left(\\dfrac12,1\\right)$ 使得 $f(\\xi)=\\xi$；(2) 存在 $\\eta\\in(0,\\xi)$ 使得 $f'(\\eta)=f(\\eta)-\\eta+1$。",
          "options": {},
          "answer": "",
          "explanation": "(1) 设 $F(x)=f(x)-x$, 则 $F(x)$ 在 $[0,1]$ 上连续, 且 $F(1)=0-1<0$, $F\\left(\\dfrac12\\right)=1-\\dfrac12>0$, 由零点定理, 存在 $\\xi\\in\\left(\\dfrac12,1\\right)$ 使得 $f(\\xi)=\\xi$。(2) 设 $G(x)=\\left[f(x)-x\\right]e^{-x}$, 则 $G(x)$ 在 $[0,1]$ 上连续, 在 $(0,1)$ 内可微, 且 $G'(x)=\\left[f'(x)-1-f(x)+x\\right]e^{-x}$, $G(0)=G(\\xi)=0$, 由罗尔定理, 存在 $\\eta\\in(0,\\xi)$ 使得 $G'(\\eta)=0$, 即 $f'(\\eta)=f(\\eta)-\\eta+1$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "设 $y=f(x)$ 是区间 $[0,1]$ 上任一非负连续函数。(1) 证明存在 $x_0\\in(0,1)$, 使得在 $[0,x_0]$ 上以 $f(x_0)$ 为高的矩形面积等于在区间 $[x_0,1]$ 上以 $y=f(x)$ 为曲边的曲边梯形面积。(2) 设 $f(x)$ 在 $(0,1)$ 可导, 且 $f'(x)>-\\dfrac{2f(x)}{x}$, 证明 (1) 中的 $x_0$ 是唯一的。",
          "options": {},
          "answer": "",
          "explanation": "(1) 令 $g(x)=x\\int_x^{1}f(t)dt$, 因 $g(0)=0$, $g(1)=0$, 且 $g(x)$ 在 $[0,1]$ 上连续、在 $(0,1)$ 内可导, 由罗尔定理存在 $x_0\\in(0,1)$ 使 $g'(x_0)=\\int_{x_0}^{1}f(t)dt-x_0f(x_0)=0$, 即 $\\int_{x_0}^{1}f(t)dt=x_0f(x_0)$, 结论成立。(2) 由 $f'(x)>-\\dfrac{2f(x)}{x}$ 得 $2f(x)+xf'(x)>0$；而 $g'(x)=\\int_x^{1}f(t)dt-xf(x)$, 故 $g''(x)=-f(x)-f(x)-xf'(x)=-\\left[2f(x)+xf'(x)\\right]<0$, 即 $g'(x)$ 严格单调递减, 故零点唯一。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "设函数 $f(x)$ 在 $[0,1]$ 上有二阶连续导数, 且 $f(0)=f(1)=0$, 而 $f(x)\\ne0,\\ x\\in(0,1)$, 求证：$\\displaystyle\\int_0^{1}\\left|\\dfrac{f''(x)}{f(x)}\\right|dx\\ge4$。",
          "options": {},
          "answer": "",
          "explanation": "由已知存在 $c\\in(0,1)$ 使 $|f(c)|=\\max|f(x)|=M>0$, 故 $\\int_0^{1}\\left|\\dfrac{f''(x)}{f(x)}\\right|dx\\ge\\dfrac1M\\int_0^{1}|f''(x)|dx$。$f(x)$ 在 $[0,c]$ 上满足拉格朗日条件, 故 $f(c)-f(0)=f'(\\xi_1)c\\ (\\xi_1\\in(0,c))$, 即 $f'(\\xi_1)=\\dfrac Mc$；同理 $-f(c)=f(1)-f(c)=f'(\\xi_2)(1-c)\\ (\\xi_2\\in(c,1))$, 即 $f'(\\xi_2)=\\dfrac{-M}{1-c}$。于是 $\\int_0^{1}\\left|\\dfrac{f''(x)}{f(x)}\\right|dx\\ge\\dfrac1M\\left|\\int_{\\xi_1}^{\\xi_2}f''(x)dx\\right|=\\dfrac1M|f'(\\xi_2)-f'(\\xi_1)|=\\dfrac1M\\left|\\dfrac{-M}{1-c}-\\dfrac Mc\\right|=\\dfrac{1}{c(1-c)}\\ge4$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "设 $f(x)$ 在 $[0,1]$ 上有二阶连续导数, 且 $f(1)=f(0)$, $|f''(x)|\\le A$, 证明对一切 $x\\in[0,1]$, 有 $|f'(x)|\\le\\dfrac A2$。",
          "options": {},
          "answer": "",
          "explanation": "对一切 $x\\in(0,1)$ 分别在 $1$ 与 $0$ 处展开：$f(1)=f(x)+f'(x)(1-x)+\\dfrac{f''(\\xi_1)}{2}(1-x)^{2}\\ (x<\\xi_1<1)$；$f(0)=f(x)+f'(x)(0-x)+\\dfrac{f''(\\xi_2)}{2}(0-x)^{2}\\ (0<\\xi_2<x)$。由 $f(1)=f(0)$ 两式相减得 $f'(x)+\\dfrac{f''(\\xi_1)}{2}(1-x)^{2}-\\dfrac{f''(\\xi_2)}{2}x^{2}=0$, 即 $f'(x)=\\dfrac{f''(\\xi_2)}{2}x^{2}-\\dfrac{f''(\\xi_1)}{2}(1-x)^{2}$。由 $|f''(x)|\\le A$ 得 $|f'(x)|\\le\\dfrac A2\\left[x^{2}+(1-x)^{2}\\right]$, 而 $x^{2}+(1-x)^{2}=1-2x(1-x)\\le1$, 故 $|f'(x)|\\le\\dfrac A2\\ (x\\in(0,1))$, 端点处由连续性同样成立。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "设 $f''(x)$ 在 $[0,1]$ 上连续, 且 $f'(0)=f'(1)=0$。证明：存在 $\\xi\\in(0,1)$ 使得 $\\displaystyle\\int_0^{1}f(x)dx=\\dfrac12\\left[f(0)+f(1)\\right]+\\dfrac16f''(\\xi)$。",
          "options": {},
          "answer": "",
          "explanation": "将 $f(x)$ 分别在 $x_1=0$, $x_2=1$ 处展开：$f(x)=f(0)+\\dfrac12f''(\\xi_1)x^{2}\\ (0<\\xi_1<x)$ 与 $f(x)=f(1)+\\dfrac12f''(\\xi_2)(1-x)^{2}\\ (x<\\xi_2<1)$。两式分别积分后相加得 $\\int_0^{1}f(x)dx=\\dfrac12\\left[f(0)+f(1)\\right]+\\dfrac14\\int_0^{1}\\left[f''(\\xi_1)x^{2}+f''(\\xi_2)(x-1)^{2}\\right]dx$。由 $f''$ 连续存在最小值 $m$、最大值 $M$, 得 $\\dfrac32m\\le\\int_0^{1}\\left[f''(\\xi_1)x^{2}+f''(\\xi_2)(x-1)^{2}\\right]dx\\le\\dfrac32M$, 由介值定理存在 $\\xi$ 使 $f''(\\xi)=\\dfrac23\\int_0^{1}\\left[\\cdots\\right]dx$, 代回即得结论。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "设 $f(x)$ 在区间 $[-a,a]\\ (a>0)$ 上有二阶连续导数, 且 $f(0)=0$, 证明至少有一个 $\\eta\\in[-a,a]$, 使 $a^{3}f''(\\eta)=3\\displaystyle\\int_{-a}^{a}f(x)dx$。",
          "options": {},
          "answer": "",
          "explanation": "对任意 $x\\in[-a,a]$, $f(x)=f(0)+f'(0)x+\\dfrac{f''(\\xi)}{2!}x^{2}=f'(0)x+\\dfrac{f''(\\xi)}{2}x^{2}$（$\\xi$ 介于 $0$ 与 $x$ 之间）。积分得 $\\int_{-a}^{a}f(x)dx=\\int_{-a}^{a}\\left[f'(0)x+\\dfrac{f''(\\xi)}{2}x^{2}\\right]dx$, 其中 $\\int_{-a}^{a}f'(0)x\\,dx=0$, 故 $\\int_{-a}^{a}f(x)dx=\\dfrac12\\int_{-a}^{a}f''(\\xi)x^{2}dx$。因 $f''$ 连续, 设其最小、最大值分别为 $m,M$, 则 $\\dfrac13ma^{3}\\le\\dfrac12\\int_{-a}^{a}f''(\\xi)x^{2}dx\\le\\dfrac13Ma^{3}$, 即 $m\\le\\dfrac{3}{a^{3}}\\int_{-a}^{a}f(x)dx\\le M$, 由介值定理存在 $\\eta\\in[-a,a]$ 使 $f''(\\eta)=\\dfrac{3}{a^{3}}\\int_{-a}^{a}f(x)dx$, 即 $a^{3}f''(\\eta)=3\\int_{-a}^{a}f(x)dx$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "设 $f(x)$ 在 $[0,1]$ 上有连续导数, 且 $f(1)-f(0)=1$, 证明 $\\displaystyle\\int_0^{1}\\left[f'(x)\\right]^{2}dx\\ge1$。",
          "options": {},
          "answer": "",
          "explanation": "因为 $\\int_0^{1}\\left[f'(x)-1\\right]^{2}dx\\ge0$, 即 $\\int_0^{1}\\left[f'(x)\\right]^{2}dx-2\\int_0^{1}f'(x)dx+\\int_0^{1}dx\\ge0$, 得 $\\int_0^{1}\\left[f'(x)\\right]^{2}dx\\ge2\\int_0^{1}f'(x)dx-1=2\\left[f(1)-f(0)\\right]-1=1$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "solve",
          "q": "设 $f(x)$ 在区间 $[a,b]$ 上有二阶连续导数, $f''(x)\\le0\\ (a<b)$, 证明：$\\displaystyle\\int_a^{b}f(x)dx\\le(b-a)f\\left(\\dfrac{a+b}{2}\\right)$。",
          "options": {},
          "answer": "",
          "explanation": "对任意 $x\\in[a,b]$, 把 $f(x)$ 在 $x_0=\\dfrac{a+b}{2}$ 处展开：$f(x)=f\\left(\\dfrac{a+b}{2}\\right)+f'\\left(\\dfrac{a+b}{2}\\right)\\left(x-\\dfrac{a+b}{2}\\right)+\\dfrac{f''(\\xi)}{2}\\left(x-\\dfrac{a+b}{2}\\right)^{2}$。因 $f''(\\xi)\\le0$ 得 $f(x)\\le f\\left(\\dfrac{a+b}{2}\\right)+f'\\left(\\dfrac{a+b}{2}\\right)\\left(x-\\dfrac{a+b}{2}\\right)$。两边在 $[a,b]$ 上积分, 一次项积分为零, 故 $\\int_a^{b}f(x)dx\\le f\\left(\\dfrac{a+b}{2}\\right)(b-a)$。",
          "src": "szu-ocr-gs-a"
        },
        {
          "type": "single",
          "q": "高等数学 C(1) $ 2.2 函数的连续与间断 1. 连续的概念 ( 设 f(x) 在 U(x) 有定义 ) (1) 4i lim Ay =0, WU RR f (x) FE x = m 处连续(2) 若 lim f(x)= f(%) , 则称广 x) 在 x = x 处连续连续的三条件 : (xo) 由定义 ; lim XG =4= lim f(x): A= FO) (3) 若 lim f(x) = f(x) , 则称 /(x) 在 x= 处左连续 ; 若 lim f(x) = f(%)> NWR f(x) 在 x = x 处右连续 ; 若 f(x) 在 (a, 0) 内连续 , 在 x = a 处右连续 , 在 x = 0处左连续 , 则称 Cr) 在 [z, b] 上连续。 2. 间断点及其分类CD # f(x) 在 x 处不连续 , 则称点 x, If Co) 的间断点。 (2) 左右极限都存在的间断点称为第一类间断点 ( 跳跃间断和可去闭断 ;左右极限至少有一个不存在的间断点称为第二类间断点 ( 无穷间断和振荡闽断 ) 。 3. 初等函数的连续性(1) # f(x), g(x) 均在 x 处连续 , 则 (r)+g(x); f(r)g() ; a (e(x)#0) , 在 x 处也连续。 (2) 若 lim f(w)= f(a)» lim g(0 =a, 则 lim 广 [g(]=/(ao, 东lim 7[g]- 厂 Imgt| ( 交换符号次序 ) ; lim f[g(x)]= lim fw) ( 变量代换 )特别地 , 若 lim f(w) = fla), lim g(x)= g(%))=a> 则 lim /[g@)]= f[g)] (3) 若函数 = f(x) 在某区间上单值、单调、连续 , 则其反函数 = f(a) 4相应区间上也单值、单调、连续。4, 闭区间上连续函数的性质有界与最值定理 : f(x) tela, ] 上连续 , 则 f(a) tela, ] 上有界 , 旦必有最大值 ( 人 , = M ) 与最小值 ( 人 = 力。介值定理 : 若 Cr) 在 [z. ] 上连续 , 则对介于两端点之间的任意实数 c , 至少有一点 Ee[a,)], 使得 /($) =c, 或 vee[m M], 至少有一点 Ee[a, ], 使得f=零点定理 : 若 (r) 在 [z. b] ES, Af(",
          "options": {
            "A": "f(",
            "B": ", (84/6) =0。注意 : 基本初等函数在其定义区间内连续 ; 一切初等函数在其定义区间内连续。"
          },
          "answer": "A",
          "explanation": "",
          "src": "szu-ocr-gs-c"
        }
      ]
    },
    {
      "id": "gs_indef",
      "name": "不定积分",
      "questions": [
        {
          "type": "solve",
          "q": "设 $f(x)=\\displaystyle\\int_0^{x}\\dfrac{\\sin t}{\\pi-t}dt$, 计算 $\\displaystyle\\int_0^{\\pi}f(x)dx$。",
          "options": {},
          "answer": "",
          "explanation": "分部积分：$\\int_0^{\\pi}f(x)dx=\\left[xf(x)\\right]_0^{\\pi}-\\int_0^{\\pi}xf'(x)dx=\\pi\\int_0^{\\pi}\\dfrac{\\sin t}{\\pi-t}dt-\\int_0^{\\pi}\\dfrac{x\\sin x}{\\pi-x}dx=\\int_0^{\\pi}\\dfrac{(\\pi-x)\\sin x}{\\pi-x}dx=\\int_0^{\\pi}\\sin x\\,dx=2$。",
          "src": "szu-ocr-gs-a"
        }
      ]
    },
    {
      "id": "gs_app",
      "name": "定积分的几何应用",
      "questions": [
        {
          "type": "solve",
          "q": "设函数 $f(x)$ 在闭区间 $[0,1]$ 上连续, 在开区间 $(0,1)$ 上 $f(x)>0$, 且满足 $xf'(x)=f(x)+\\dfrac{3a}{2}x^{2}$（$a$ 为常数）, 又曲线 $y=f(x)$ 与 $x=1$ 及坐标轴 $y=0$ 所围图形 $S$ 的面积为 $2$。(1) 求函数 $f(x)$ 的表达式；(2) $a$ 为何值时, 图形 $S$ 绕 $x$ 轴旋转一周所得旋转体体积最小？",
          "options": {},
          "answer": "",
          "explanation": "(1) 当 $x\\ne0$ 时, 由 $\\dfrac{xf'(x)-f(x)}{x^{2}}=\\dfrac{3a}{2}$ 得 $\\left[\\dfrac{f(x)}{x}\\right]'=\\dfrac{3a}{2}$, 故 $\\dfrac{f(x)}{x}=\\dfrac{3a}{2}x+c$, 即 $f(x)=\\dfrac{3a}{2}x^{2}+cx$；当 $x=0$ 时由连续性 $f(0)=\\lim\\limits_{x\\to0}\\left(\\dfrac{3a}{2}x^{2}+cx\\right)=0$ 也满足上式。又图形 $S$ 的面积为 2, 故 $\\int_0^{1}f(x)dx=\\int_0^{1}\\left(\\dfrac{3a}{2}x^{2}+cx\\right)dx=\\dfrac a2+\\dfrac c2=2$, 解得 $c=4-a$, 因此 $f(x)=\\dfrac{3a}{2}x^{2}+(4-a)x$。(2) $V=\\pi\\int_0^{1}f^{2}(x)dx=\\pi\\int_0^{1}\\left[\\dfrac{3a}{2}x^{2}+(4-a)x\\right]^{2}dx=\\left(\\dfrac{1}{30}a^{2}+\\dfrac13a+\\dfrac{16}{3}\\right)\\pi$；令 $V'(a)=\\left(\\dfrac{1}{15}a+\\dfrac13\\right)\\pi=0$ 得 $a=-5$, 又 $V''(a)=\\dfrac{\\pi}{15}$, $V''(-5)>0$, 故 $a=-5$ 时 $V$ 取极小值, 也是最小值。",
          "src": "szu-ocr-gs-a"
        }
      ]
    }
  ]
};
if (typeof module !== 'undefined') module.exports = BANK_EXTRA_SZU;
