# 三维作品与交付文件

网页用 Three.js 实时构建模型。这里的脚本读取相同的曲面、路网和对象层级，导出带动画的 GLB，再在 Blender 中布灯、设置镜头并生成工程。GLB 和 Blender 工程在仓库外生成，不参与首页加载。

## 改模型和动画

| 内容 | 源文件 | 调整位置 |
| --- | --- | --- |
| 进气罩和叶片 | [cowling.ts](../../src/labs/jet/cowling.ts)、[rotors.ts](../../src/labs/jet/rotors.ts) | 唇口截面、环形面板、叶片扭转和厚度 |
| 机匣和喷口 | [casing.ts](../../src/labs/jet/casing.ts)、[nozzle.ts](../../src/labs/jet/nozzle.ts) | 管线控制点、接头、铰点和调节片 |
| 喷焰和剖视 | [plume.frag](../../src/labs/jet/plume.frag)、[flow.ts](../../src/labs/jet/flow.ts)、[cutaway.ts](../../src/labs/jet/cutaway.ts) | 体积采样、流线和裁切面 |
| 分解镜位 | [model.ts](../../src/labs/jet/model.ts)、[rig.ts](../../src/labs/jet/rig.ts) | 六组部件的间距和镜位 |
| 关卡和地表 | [route.ts](../../src/labs/island/route.ts)、[coast.ts](../../src/labs/island/coast.ts)、[walk.ts](../../src/labs/island/walk.ts) | 节点、边、台地、行走范围和桥 |
| 美术和光照 | [village.ts](../../src/labs/island/village.ts)、[water.ts](../../src/labs/island/water.ts)、[island.ts](../../src/labs/island/island.ts) | 建筑、人物、植被、海岸与雾色 |
| 离线展示 | [export.mjs](export.mjs)、[studio.py](studio.py)、[film.js](film.js) | GLB 关键帧、Cycles 灯光、网页实拍分镜 |

先在独立目录另存个人修改过的工程。重新运行脚本会覆盖同名输出。几何按模块与材质合并，进入 Blender 编辑模式后可以用“按松散块分离”继续拆件。若要改变叶片数量和程序化地形，优先修改源文件后重新生成。更新路点时也要检查台阶、建筑和植物是否会挡住角色。

## 导出与复核

以下 PowerShell 示例从项目根目录运行。安装网站依赖后即可导出 GLB。已使用 Blender 5.3、24 fps、Cycles CPU 验证本流程。路径可按安装位置修改。

```powershell
$blender='C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
node tools/studio/export.mjs ../Lvsi-studio
& $blender -b --factory-startup --python-exit-code 1 --python tools/studio/studio.py -- ../Lvsi-studio draft
& $blender -b --factory-startup --python-exit-code 1 --python tools/studio/studio.py -- ../Lvsi-studio
& $blender -b --factory-startup --python-exit-code 1 --python tools/studio/verify.py -- ../Lvsi-studio
```

- `draft` 快速检查构图，只输出低采样 PNG。移除后写入 .blend 和 2400 × 1350 PNG。末尾加 `VX-07` 或 `Tidewatch` 可以只处理一个项目。
- VX-07 动画为 0 至 288 帧。第 0 帧查看整机，第 145 帧查看分解结构。第 288 帧复装。四个相机分别拍摄产品运镜、风扇、尾喷口和管线细节。
- Tidewatch 动画为 0 至 480 帧。第 85 帧取油，第 205 帧到风车，第 247 帧通桥，第 325 帧过桥，第 450 帧到灯塔。水面贴图已打包。相机包含全景、渔村和灯塔。
- 两套 GLB 都带刚体层级与节点动画。喷焰、冷暖流线、剖视、交互寻路、昼夜切换、海鸥及水面着色器由浏览器运行。Blender 使用独立灯光和材质节点，海水在 Blender 中另行制作。GLB 只含模型与动作。喷口开度和气流按视觉效果设计。

## 更新封面和视频

在第二个终端中运行以下命令，保留第一个终端执行的 `npm run dev -- --port 3001`。浏览器需要 WebGL 2、Playwright Chromium 或 Windows Edge。录制需要 FFmpeg，设置 `FFMPEG` 环境变量或将可执行文件加入 PATH。

```powershell
node tools/studio/covers.mjs http://localhost:3001/
$env:OUTPUT="$env:TEMP\lvsi-proof"
node tools/studio/render-film.mjs --proof
Remove-Item Env:OUTPUT
node tools/studio/render-film.mjs
```

`covers.mjs` 从实际交互页面截取 WebP。网页短片逐帧绘制同一个场景，带说明字幕，无音轨。原片为 1920 × 1080、30 fps。两段时长分别为 23 和 24 秒，合片 `Lvsi-Reel.mp4` 共 47 秒。可以设置 `SITE` 指定本地预览地址，或设置 `LAB` 为 `jet`、`island` 单独录制。网站只保留按需播放的小文件。

```powershell
foreach ($id in 'jet','island') {
  ffmpeg -y -i "../Lvsi-studio/$id-1080.mp4" -an -vf "scale=1152:648:flags=lanczos" -c:v libx264 -crf 22 -preset slow -movflags +faststart "public/works/$id.mp4"
}
foreach ($name in 'jet-studio','jet-parts','island-studio','island-crossing') {
  ffmpeg -y -i "../Lvsi-studio/$name.png" -vf "scale=1600:900" -c:v libwebp -quality 92 "public/works/$name.webp"
}
```

单独输出 VX-07 时，保持本地预览服务运行，并在另一窗口从项目根目录执行以下命令。默认使用 Edge 或 Playwright Chromium，成片需要 FFmpeg。宽银幕短片为 20 秒、2560 × 1080、24 fps 的无字幕静音版本。六个镜头每帧累积五次采样，剪切点处不混合相邻镜头。

```powershell
$env:LAB='jet'
$env:STILLS='../VX-07-Cinematic/Stills'
$env:OUTPUT='../VX-07-Cinematic'
node tools/studio/covers.mjs
node tools/studio/render-film.mjs --cinematic --proof
node tools/studio/render-film.mjs --cinematic
node tools/studio/render-film.mjs
Remove-Item Env:LAB,Env:OUTPUT,Env:STILLS
```

改动后运行 `npm run lint`、`npm run build` 和 `npm test`。投递时建议用本人做过的具体修改、测试截图和对取舍的解释说明个人贡献，保留 AI 辅助制作的标注。
