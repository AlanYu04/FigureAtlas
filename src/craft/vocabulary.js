'use strict';
// Starter vocabulary, not a closed set. Keep a library's own labels intact.
const facets={
  role:['方法','动机','宣传首图','实验'],
  layout:['分阶段','对照','循环','并行分支','层级','矩阵'],
  chart:['柱状图','折线图','雷达图','散点图','热力图','饼图','环形图','多层环形图','分布图','组合图','其他图表'],
  tone:['冷色','暖色','冷暖对照','多彩','中性']
};
const themes={
  智能体:/智能体|\bagent(?:ic|s)?\b/i,多智能体:/多智能体|multi[- ]?agents?\b/i,
  规划:/规划|\bplanner|\bplanning/i,记忆:/记忆|\bmemor(?:y|ies)\b/i,
  检索:/检索|\bretriev|\bRAG\b/i,推理:/推理|\breasoning\b/i,多模态:/多模态|multi[- ]?modal/i,
  强化学习:/强化学习|reinforcement learning|\bRL\b/i,工具调用:/工具调用|\btool[- ](?:use|call(?:s|ing)?)\b/i,
  人机反馈:/反馈|human feedback|human.in.the.loop/i,机器人:/机器人|\brobot/i,
  图像生成:/图像生成|image generation|text.to.image/i,扩散:/扩散|\bdiffusion/i,
  语言模型:/语言模型|language model|\bLLMs?\b/i,表征学习:/表征学习|representation learning/i,
  微调:/微调|fine[- ]?tuning|\bLoRA\b/i,评审:/评审|\breviewers?\b|\bcritics?\b/i
};
function tag(row){
  const body=[row.title,row.caption,...(row.topics||[])].join('\n');
  const topics=new Set(row.topics);
  for(const [name,re] of Object.entries(themes))if(re.test(body))topics.add(name);
  return {...row,topics:[...topics]};
}
module.exports={tag,facets:{...facets,topics:Object.keys(themes)}};
