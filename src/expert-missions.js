'use strict';
// Evaluation fixtures. Only the current instruction and observed labels go to the agent.
// [figure, first request, expected original label, replacement, follow-up, second target]
module.exports=[
 ['method-001','把配准后的记录名称改成 Trip record，注意保留联结键。','Trip log','Trip record','强调三路输入联结所用的具体字段名。','Trip ID'],
 ['method-007','把信号检查失败后的复核动作缩写成 Slow replay。','Replay at half speed','Slow replay','强调用来检测波形削顶的那个问题。','No clipping?'],
 ['method-013','把最后的暂定分类简写成 Tentative tag。','Provisional label','Tentative tag','强调用于匹配的频带特征名称。','Band energies'],
 ['method-019','把补充证据来源的标签改为 Side view。','Side camera','Side view','强调证据一致时采取的操作。','Keep label'],
 ['method-025','对谷地分支，把沿水道描绘的动作改为 Map channel。','Trace channel','Map channel','强调和刚才动作直接对应的地貌类别。','Valley'],
 ['motivation-001','把可通行线路的图例改为 Clear path。','Open route','Clear path','强调实际挡路的物体名称。','Book cart'],
 ['motivation-027','把俯视图的视角名改成 Plan view。','Top view','Plan view','强调被遮挡物品的数量标签，保留可见数量原色。','2 hidden'],
 ['motivation-053','把记录扫描结果的日志名改成 Scan log。','Event log','Scan log','强调扫描延迟的数值标注，保留传送间隔。','340 ms lag'],
 ['motivation-079','把遗忘后的未知目标简写成 Lost。','Unknown','Lost','强调实际应该送达的地点，只改独立标签。','Story rug'],
 ['motivation-105','把最近且能放下相机的槽位说明改成 Best fit。','First fit','Best fit','强调最窄的、放不下相机的槽位宽度。','16 cm'],
 ['teaser-011','把题目改成 A lunar detour。','A route around the craters','A lunar detour','强调最短可行路线的移动次数说明。','12 moves on a shortest route'],
 ['teaser-022','把主问题改成 Reach after six moves。','How far can six moves take us?','Reach after six moves','强调四次移动后可到达的格数说明。','20 reachable cells'],
 ['teaser-033','把两个站点距离相等的图例名称简写成 Tie。','Same distance','Tie','强调归属平局的格子总数。','2 cells'],
 ['teaser-044','把读图顺序简写成 Row-major order。','Read left to right, then down','Row-major order','强调包含总格数与游程数的整句说明。','The indoor delivery map has 63 cells. Its occupancy sequence has 27 runs.'],
 ['teaser-050','把问题标题改为 Gaps in a single scan。','What can a single scan miss?','Gaps in a single scan','强调扫描漏掉的格数比例。','10 of 12'],
 ['experiment-001','把纵轴指标简写成 Success (%)。','Task success (%)','Success (%)','强调两种方案成功率差值最大的题型名。','Multi-hop'],
 ['experiment-006','把标题改成 Navigation by location。','Robot navigation · Cohort comparison','Navigation by location','强调 Route memory 成功率低于 Local map 的场景名。','Corridor'],
 ['experiment-012','把总标题改成 Parsing with fewer labels。','Document parsing · Label budget','Parsing with fewer labels','强调完全不使用页面结构的基线图例。','Text only'],
 ['experiment-017','把成功率的指标名改成 Retrieval success (%)。','Task success (%)','Retrieval success (%)','强调最终成功率为 81.0 的方法名称，图例顺序对应两组数值顺序。','Region index'],
 ['experiment-023','把标题缩写成 Speech gains by setting。','Speech commands · Gain by cohort','Speech gains by setting','强调增益排第二的环境名称。','Car'],
 ['experiment-028','把横轴缺失比例改为 Input loss (%)。','Fraction of input removed (%)','Input loss (%)','强调从 0% 到 50% 缺失时成功率下降最多的图形类别名。','Bars'],
 ['experiment-034','把纵轴名改成 Completed (%)。','Requests completed (%)','Completed (%)','强调依赖关键点的那种匹配方法的图例名称。','Keypoints'],
 ['experiment-039','标题改成 Tool routing trade-offs。','Tool selection · Speed and quality','Tool routing trade-offs','强调跳过路由器的方案的图例。','Direct call'],
 ['experiment-050','把环中央的时间指标改成 Runtime。','Wall time','Runtime','强调耗时占比最高的阶段名称，不改百分比。','Scoring'],
 ['experiment-055','把标题改成 Editing time by stage。','Diagram editing · Runtime breakdown','Editing time by stage','强调 Scoring 耗时占比最大的编辑类别名。','Links']
];
