# Lvsi · 虚拟现实与 3D 交互开发

中文求职作品集。页面使用 React、TypeScript、Vite 和 Three.js，五个原型均使用 AI 辅助开发。首页是从 Blender 工程 WS 渲染的交互书桌。移动或拖动鼠标时镜头保持固定。点选物件进入近景，按 H 标出可交互区域，按 Esc 或点击空白返回。触屏窄窗口可以横向滑动，也可以用右上角的目录直达物件。没有 WebGL 2 时保留静态预览和文字入口。

![书桌日景](public/room/day.webp)

搁板上的相机进入镜头装配，墙上的银河照片打开星云粒子场。银河照片取自 [ESO](https://www.eso.org/public/images/santerne-3_6-milkyway/)，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 许可，画面已裁切调色。

### 首屏与近景性能

主页用一张背景图显示房间、桌面和固定底座，保留机身的影子与反射。悬浮的 VX-07 使用单独渲染的透明小图。节省数据和减少动态效果模式使用单张合成图。电脑播放 209 KB 的静音片段，次级页面、后台、减少动态效果和节省数据时停止播放。点击台灯后才请求夜景。

数位板和压感笔随桌面一起渲染。杯口热气使用 Blender 导出的杯沿中心定位，由 SVG 和 CSS 动画生成。打开目录或进入特写时动画暂停，开启系统的“减少动态效果”后隐藏热气。

VX-07 每 4 秒上下浮动一次，振幅为 4.5 毫米。近景将底座上的阴影与机身分开合成。阴影随高度改变浓淡，待机时无需连续重绘三维模型。拆解时暂停悬浮，组装后继续。开启系统的“减少动态效果”会关闭悬浮。

`src/room/layout.json` 记录相机参数、底座位置和显示屏四角。模型进入近景时才载入 Three.js，使用同一视角的背景图。机械臂通过 Meshopt 解码，VR 眼镜按材质合批，发动机按运动部件合批。近景空闲时停止绘制。书桌上的发动机稳定运转时每秒最多绘制约 60 次，拖动与喷口操控可在下一帧响应。触摸屏、小窗口和软件渲染的桌面发动机使用较低的几何细分，独立试车舱保留原精度。

VX-07 近景按需下载九组预合并几何。桌面版约 200 KB，轻量版约 98 KB。喷口、液压杆和发光内衬保留实时控制。浏览器报告节省流量、慢网、近景模块加载超过 100 毫秒或无法解压时，直接在本地生成几何。修改机身、转子或材质顺序后，用 `npm run pack:jet` 更新两个几何包。`npm test` 会核对顶点、法线、三角形索引和材质坐标。

`tools/test-room.mjs` 通过生产预览检查首屏的压缩资源小于 1 MB，未加载 Three.js 或 GLB，并检查绘制次数、空闲停帧、触摸操作和 WebGL 不可用时的静态回退。实际流量还受托管服务压缩策略和缓存影响。

| [VX-07 喷气式发动机](src/labs/jet/README.md) | [潮汐岛 · 灯塔引航](src/labs/island/README.md) |
| --- | --- |
| [![硬表面建模、结构拆解与实时尾焰](public/works/jet.webp)](src/labs/jet/README.md) | [![从渔村出发，过桥点亮灯塔](public/works/island.webp)](src/labs/island/README.md) |
| [23 秒演示](public/works/jet.mp4) · [剖视和分解图](src/labs/jet/README.md) | [24 秒演示](public/works/island.mp4) · [灰盒和路线验证](src/labs/island/README.md) |

## 本地运行

推荐 Node.js 22.12 或更高版本。Windows 可直接双击 `启动网站.bat`，也可以在项目根目录执行以下命令。

```sh
npm ci
npm run dev -- --port 3001
```

访问 [本地首页](http://localhost:3001/)。部署时请通过静态 HTTP 服务访问构建产物，浏览器直接打开文件无法正常加载 ES 模块。

### 离线面试展示

运行 `npm run offline` 生成独立文件 `offline/Lvsi-XR.html`，可单独拷到其他电脑，用 Edge 或 Chrome 双击打开。五个交互场景、技术笔记、图片、演示短片和简历都在文件内。访问 GitHub 等外部链接仍需联网，沉浸式 VR 请使用支持的设备及 HTTPS 部署。此文件与日常部署的 `dist` 分开生成。

### 操作与本地服务入口

| 入口 | 操作 | 实现 |
| --- | --- | --- |
| [交互书桌](http://localhost:3001/) | 点击机械臂、发动机、眼镜、电脑、墙面照片、便利贴、书和手账。台灯切换昼夜 | `src/room` 和 `public/room` |
| [原作品列表](http://localhost:3001/#archive) | 拖动或用方向键旋转头显，Home 复位，切换线框和实体 | `src/headset` 参数化曲面、弧面反射、按可见性渲染 |
| [VX-07 喷气式发动机](http://localhost:3001/#works/jet) | 调推力、悬停控制矢量喷口、自动演示、剖视气流、沿轴分解、选择六个模块 | `src/labs/jet` 截面建模、分组动画、矢量铰接、喷口实例化、体积尾焰 |
| [潮汐岛 · 灯塔引航](http://localhost:3001/#works/island) | 点选目的地或手动行走，取油、放桥、点灯，切换灰盒与昼夜 | `src/labs/island` 台地、双开桥、带高差的通行图、海岸距离场 |
| [月面探索](http://localhost:3001/#works/lunar) | 拖动或用方向键环顾，选择编号或按 1 至 3 传送，0 返回着陆区 | `src/labs/lunar` 地形生成、实例化、WebXR 手柄射线 |
| [镜头装配训练](http://localhost:3001/#works/assembly) | 依次安装调节环、光圈组件、对焦镜筒和前镜组。可以试错、撤销或重置 | `src/labs/assembly` 射线拾取、轴向投影、容差吸附 |
| [星云粒子场](http://localhost:3001/#works/particles) | 按住拖动，改变粒子数、速度和吸引模式，观察 FPS | `src/labs/particles` GLSL、单次点云绘制、叠加混合 |
| [技术笔记](http://localhost:3001/#notes) | 文章地址沿用 `#notes/<slug>` | `src/data/posts.ts` |

### 两个三维美术原型

- 发动机的五个镜位依次为整机、进气口、管线、尾喷口和剖视。将鼠标悬停在尾喷口铰点附近可双轴偏转喷口，移开后平滑回中。聚焦画布后按数字 1 至 5 切镜，L 切换电影光效与棚拍光照，E 切换分解，W 切换线框，空格暂停，Home 复位。推力滑块驱动转子、喷口和焰流，仅用于视觉展示。关掉气流示意可以检查剖视结构。
- 潮汐岛可以先去渔村或先去风车，取到灯油、放下吊桥后才能点灯。手动模式使用屏幕摇杆或 WASD 沿路行走，靠近目标后点击互动或按 E。切回自动寻路可以继续当前进度。灰盒保留路网与台地，便于观察支路和桥梁。
- 两个作品的“实现说明”里都可以播放短片、切换大图并查看图文笔记。浏览器无法使用 WebGL 2 时，入口直接显示视频。短片按需加载，首页不会预取。
- [发动机制作笔记](http://localhost:3001/#notes/vx-07-breakdown) 和 [关卡设计笔记](http://localhost:3001/#notes/tidewatch-layout) 包含实拍截图。可编辑工程、GLB 动画、静帧和短片的重建方法见 [离线制作说明](tools/studio/README.md)。

### WebXR 实机验证

月面探索在检测到支持沉浸式 VR 的设备后才显示进入按钮。头显浏览器访问已部署的 HTTPS 地址，或在设备本机使用 localhost。需要支持 `immersive-vr` 和 `local-floor`。桌面与触屏模拟测试不能替代实机测试。

实机检查时记录头显型号、系统与浏览器版本，检查双眼图像、头部追踪、地面高度、手柄选点和会话退出后的桌面视角。分别访问三个站点，确认重复访问不会重复计数。正式投递前可以附一段实机录屏及测试条件。

## 内容维护

- 网站和简历从 `src/data/public-links.json` 共用 GitHub 主页、邮箱和一个已经推送的提交号。源码链接固定在该版本，避免合并后删除分支导致链接失效。更新时先推送作品，再将 `revision` 改为新提交的完整 SHA，重新生成简历并构建。作品弹窗在本机复制 GitHub 链接，部署后复制在线体验链接。
- 项目介绍及其他仓库地址在 `src/data/projects.ts`。图生视频项目链接到本地设计复盘。原站公开的 GitHub 用户名和邮箱已保留。
- 作品封面来自实际场景截图，保存在 `public/works`。更换模型后可更新对应 WebP 和 `public/headset.webp`。
- `tools/terrain/render.html` 用于离线生成透明山脉底图。站点只读取生成好的 `public/ridge.webp`。
- 简历位于 `public/Lvsi-XR.pdf`。更新 `tools/resume.py` 中的内容后，可在安装了微软雅黑的 Windows 环境中用 Python 3、Pillow 和 ReportLab 重新生成。投递前请补充真实姓名、院校、预计毕业时间与个人贡献，并核对联系方式。

## 构建与验证

```sh
npm run lint
npm run build
npx playwright install chromium
npm test
npm run offline
node tools/test-room.mjs --offline
node tools/test-site.mjs --offline
```

测试同时检查模型分组与几何数据、双向通行、吊桥开合、两种任务顺序和油壶状态。Windows 已安装 Edge 时也可以用 Edge 运行测试。测试脚本在本机以 `/prisma/` 为前缀启动临时预览，检查简历下载、作品筛选、交互流程、笔记与演示跳转、移动端控件以及关闭 WebGL 后的回退。外部仓库的公开性需另行核对。

## GitHub 管理

远端为 [jqydhjft-create/prisma](https://github.com/jqydhjft-create/prisma)。本地改版分支为 `feat/xr-portfolio`。在有仓库写入权限的终端中执行以下命令，按 Git 凭据管理器提示完成 GitHub 登录。

```sh
git push -u origin feat/xr-portfolio
```

推送后可以从该分支向 `main` 发起合并请求。[Portfolio 工作流](.github/workflows/portfolio.yml) 在推送和拉取请求时执行检查和构建。发布为手动触发，以便先检查简历与邮箱等公开信息。

1. 将工作流合入默认分支。在仓库 Settings → Pages 中选择 GitHub Actions 为发布源。
2. 在 Actions → Portfolio → Run workflow 选择要发布的分支，勾选 Publish this build to GitHub Pages。
3. 发布成功后，以工作流输出的地址为准。用未登录仓库的浏览器复核首页、五条作品直链、PDF 下载与外部项目入口。

其他静态托管平台可直接上传 `dist` 的内容。采用相对资源路径和哈希路由，无需额外路由重写。

## 许可证

暂未声明开源许可证。
