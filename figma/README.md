# 在 Figma 里直接编辑 FigureAtlas 图层

在 Figma Design 桌面应用里使用这个本地开发插件。它把一份场景转换为原生画框、分组、文字、矩形、椭圆和可改锚点的矢量路径。每次导入都新建画框。若页面已有画稿，插件将新图放在已有图层的右边。

## 第一次使用

1. 保留同一目录里的 `manifest.json`、`code.js`、`ui.html`。在桌面应用的插件开发菜单选择 **Import plugin from manifest**，打开本目录下的 `manifest.json`。项目没有预填个人 ID。Figma 的清单规范列出了 ID，但未承诺所有桌面版本都接受省略 ID 的清单。如果出现 **Generate ID**，请使用 Figma 分配的 ID 补充到本地清单后重新导入。也可以用 **Create new plugin** 创建自己的带 UI 的 Figma Design 开发插件，在生成的目录里用这两个 JS 和 HTML 文件替换示例文件，把本目录的清单字段合并进去，保留 Figma 为你分配的 `id`。使用前确认工作区允许开发插件。
2. 在可以编辑的设计文件里运行 **FigureAtlas · Editable figures**，选择或粘贴场景 JSON，点「新建可编辑图层」。在图层面板展开分组，即可直接修改文字、颜色、位置和矢量节点。
3. 若希望通过插件改单个标签，选中一个由同一插件导入的文字层，填写完整的新内容，点「替换选中文字」。文字框尺寸保持原样，请复查换行。锁定层、实例中的文字、缺失或混合字体和无关图层会被拒绝。用 Figma 的撤销命令回退一轮操作。

## 自测场景

在仓库根目录用 Node.js 22 运行下列命令。将输出文件导入一个空白测试稿，确认标题可以直接编辑，三阶段模块能分别移动，弧线与箭头位置和 SVG 一致。

```sh
node -e "const t=require('./src/craft/template.js'); console.log(JSON.stringify(t.fromDesign(require('./samples/method.json'))))" > method.scene.json
node --test tests/figma.test.js
```

输入为 [scene.js](../src/craft/scene.js) 的 v1 场景或场景数组。智能体执行报告请先取其中的 `scene` 字段。图层使用画布绝对坐标，路径可以含 M、L、Q、C、Z。每批最多 30 张、10,000 层，单张最多 3,500 层。文件选择器限制 8 MB。图稿指定 Georgia 或 Chalkboard SE 时会优先加载它。默认字体为 Arial，无法加载时尝试 Inter。字体替换可能导致字宽变化。单元测试使用模拟 Figma API 验证结构和错误恢复，不涵盖桌面字体渲染。

插件没有联网权限。Figma 本身可能会同步设计文件，请自行决定哪些内容可以导入。有开发 ID 时，场景中的 `notices` 会存为画框的插件数据。若宿主允许无 ID 运行，插件只在本次会话内记住新建的文字层，许可说明保留在源 JSON 中。原生图层始终可以直接修改。在 Figma 外分享作品时另附相应的 [素材许可](../licenses)，不要假设导出文件包含插件数据。插件修改不会自动写回原 JSON。

参考 [Figma 插件清单](https://developers.figma.com/docs/plugins/manifest/)、[文字与字体](https://developers.figma.com/docs/plugins/working-with-text/) 和 [原生分组](https://developers.figma.com/docs/plugins/api/properties/figma-group/)。
