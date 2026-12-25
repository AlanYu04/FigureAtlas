'use strict';

// Complete schemes for the guided picker. The first series colour is the accent.
const palettes=[
  ['lagoon','浅海','F6FCFC','133B45','007789 42ACAE E59947 505890'],
  ['clay','陶土','FFF9F3','42261E','AE492F D88854 598881 786054'],
  ['indigo','靛蓝','F8F9FF','21283E','444DAB 7889CE 36A797 D56879'],
  ['orchard','果园','FCFDF6','243A23','427536 9AB956 E79C36 9B405D'],
  ['plum','梅紫','FFFAFE','391E37','893670 BC669C 6268AC 299987'],
  ['graphite','石墨','FFFFFF','1A1B1E','30343B 666B73 969DA6 C0C5CB'],
  ['ocean','深海','F6FAFF','102C47','0B4D87 176FA8 419AC6 79BDDA'],
  ['ember','余烬','FFFCF7','422A20','A43521 CD5635 E68035 E8AE48'],
  ['pine','松叶','F8FDFB','15372C','195945 29805C 4DA574 89C594'],
  ['iris','鸢尾','FCFAFF','352346','582689 774CA6 986FBE B897D0'],
  ['mineral','矿石','F8FAFB','212F3D','295676 568AA0 9BAEB1 C69366 975136'],
  ['coral','珊瑚','FFFFFF','392939','CE465C E77F88 BBA9BF 6287BA 254E82'],
  ['marsh','湿地','FFFEF9','293729','456B3D 83A464 BDB38A BD7F41 934A2C'],
  ['heather','石南','FCFBFF','312A42','663590 9B78B1 B7AFAC 83A864 41764C'],
  ['glacier','冰川','FFFFFF','122F36','066B73 4BABB4 B1BCC7 D88967 AA403B'],
  ['cobalt','钴蓝与橙','FFFFFF','1D2839','185FAD E57927'],
  ['cherry','樱红与青','FFFAFA','382127','B32F4C 14847C'],
  ['honey','蜂蜜与紫','FFFEFA','302241','7847AE D69212'],
  ['slate','灰蓝与朱','F7F9FC','202A3A','455671 D3472D 879FB1'],
  ['meadow','草甸','FFFFFF','142D29','147F54 E1A237 4675BD'],
  ['dusk','暮色','191C35','F2F4FF','AD9DFF 66CCD6 F7AD79 F591B1'],
  ['midnight','午夜蓝','102739','F2FCFF','68BAFF 52D7B2 F4DB76 EE9071'],
  ['charcoal','炭黑','202225','FCFCFB','F8BE57 E28865 D96B91 B49AE7 76B7DF'],
  ['ink','墨绿','0E302C','F1FCF4','8ED598 59C7CE F4CC88 DDA7CC']
].map(([key,tone,background,text,colors])=>{
  const series=colors.split(' ').map(hex=>'#'+hex);
  return {id:'pal-'+key,tone,background:'#'+background,text:'#'+text,accent:series[0],series};
});

// Fixed typeset samples, independent of the viewer's installed fonts. These are
// 760 × 380 grayscale PNGs, with no embedded font programs or external resources.
// macOS AppKit, centred lines at y = 96, 196, 286, fitted to 680 px:
// “Model overview” (72 bold where available), “Query   /   Retrieve   /   Rank”
// (40 regular), “Aa Gg  1Il  0.25 ± 0.01” (43 regular).
const specimens=require('./guide-type.json');
const {fontFamilies:families}=require('../craft/scene');
const fonts=Object.entries(families).flatMap(([family,names])=>names.map(font=>({
  id:'type-'+font.toLowerCase().replaceAll(' ','-'),font,family,image:'data:image/png;base64,'+specimens[font]
})));

module.exports={fonts,palettes};
