import links from './public-links.json'

export const { profile, email } = links
export const source = profile + '/prisma/tree/' + links.revision
export const labSource = (id: Lab['id']) => source + '/src/labs/' + id

export function shareTarget(lab: Lab, url: Location) {
  if (url.protocol !== 'file:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return url.href
  return 'gallery' in lab
    ? profile + '/prisma/blob/' + links.revision + '/src/labs/' + lab.id + '/README.md'
    : labSource(lab.id)
}

export const labs = [
  {
    id: 'jet',
    title: 'VX-07 喷气式发动机',
    label: 'Hard Surface',
    category: '三维美术',
    description:
      '在试车舱里点火，悬停操控双轴矢量喷口，观察尾焰跟随偏转并从橙红变为蓝白。切换电影光效和棚拍光照，拆开六组部件检查叶片与管线。',
    tags: ['硬表面建模', '机械动画', 'GLSL', 'Blender'],
    controls:
      '拖动旋转，双指或滚轮缩放。点击画布后，按 L 切换电影和棚拍光照，E 拆装，W 切换线框，空格暂停，Home 复位。',
    problem:
      '拆开外壳后，管路和转轴要能看出对应关系。整机先沿轴向分成六组，再向上下移开机匣。选择任一模块可以单独旋转查看。',
    technique:
      '沿叶高改变扭转角，用截面旋转生成进气唇口。金属拉丝与划痕跟随部件移动。推力联动转子、18 片调节片和体积尾焰。电影模式用深度图控制焰流遮挡，最后合成热扰动与柔和辉光。',
    check:
      '选尾喷口，把推力从 0 拉到 100%，再把鼠标移到喷口铰点附近进行双轴偏转，观察喷口张角和焰纹。切到剖视，看气流示意如何穿过各级叶盘。VX-07 是原创概念模型，推力与焰流仅作视觉演示。',
    note: 'vx-07-breakdown',
    gallery: [
      ['jet', '实时渲染 · 试车舱内的整机'],
      ['jet-nozzle', '实时渲染 · 加力焰流与喷口热变色'],
      ['jet-parts', 'Blender Cycles · 六组部件分解'],
      ['jet-studio', 'Blender Cycles · 金属与陶瓷涂层'],
      ['jet-cut', '实时渲染 · 机匣剖视与气流示意'],
      ['jet-detail', '实时渲染 · 压气机与上下机匣'],
    ],
  },
  {
    id: 'island',
    title: '潮汐岛 · 灯塔引航',
    label: 'Level Design',
    category: '三维美术',
    description: '从码头出发，去渔村取油、启动风车、过桥点灯。在实景与灰盒之间切换，查看地形怎样引导路线。',
    tags: ['场景美术', '关卡设计', 'Three.js', 'GLSL'],
    controls:
      '点场景标记或下方按钮选目的地，也可聚焦画布后按 1、2、3。拖动旋转，双指或滚轮缩放。选择手动后用摇杆或 WASD 行走，靠近地标后点互动按钮或按 E。脚印切换跟随，月亮切换昼夜。',
    problem:
      '从低处码头能看见终点，但不能直达。暖色屋顶和台阶把视线引到风车，山谷间的断桥让玩家先看到障碍。渔村和风车可以任选先后，最终在桥头汇合。',
    technique:
      '16 个路点共用一张带高度的通行图，生成步道、楼梯和灰盒动线。风车启动后双扇吊桥落下，寻路才允许跨海。手动行走时角色的位置由同一路网约束。海岸距离场控制浅水色带与泡沫，点灯后切换傍晚照明。',
    check:
      '先尝试直接登塔，再分别走“渔村优先”和“风车优先”。开启灰盒观察两条坡道和新增的跨海通路，切到跟随镜头检查角色尺度。',
    note: 'tidewatch-layout',
    gallery: [
      ['island', '实时渲染 · 码头与两岛的高差'],
      ['island-plan', '关卡灰盒 · 步道、台阶与跨海连接'],
      ['island-dusk', '实时渲染 · 完成引航后的灯光'],
      ['island-crossing', 'Blender Cycles · 吊桥与两侧地标'],
      ['island-studio', 'Blender Cycles · 环境布置'],
    ],
  },
  {
    id: 'lunar',
    title: '月面探索',
    label: 'WebXR',
    category: '空间交互',
    description: '在三个探测站之间传送，近距离观察月球车、通信阵列和观测舱。',
    tags: ['WebXR', 'Three.js', 'GLSL'],
    controls:
      '拖动或按方向键环顾，点击蓝色编号或按 1 至 3 传送，按 0 回到着陆区。支持沉浸式 VR 的设备可用手柄射线选点。',
    problem:
      '虚拟移动容易让人失去方向。场景保留地球与通信天线作为参照物，用固定站点代替连续移动，记录已探索的地点。',
    technique:
      '鼠标和手柄都通过射线选取同一组站点。进入 VR 后，移动相机所在的父节点，保留头显追踪的局部位姿。重复的岩石使用实例化绘制，减少绘制调用。',
    check: '在各站点间来回切换，重复到达不会增加探索数量。头显模式需要 HTTPS 或本机环境，尚待实机验证。',
  },
  {
    id: 'assembly',
    title: '镜头装配训练',
    label: '3D Interaction',
    category: '空间交互',
    description: '拆解一支 35 mm 定焦镜头，沿光轴将四个零件依次装入卡口。',
    tags: ['Three.js', 'Raycaster', 'TypeScript'],
    controls: '点选零件或沿光轴拖到虚线处，松手装入。拖动空白处旋转，滚轮缩放，也可以用下方按钮逐步安装。',
    problem:
      '在二维屏幕上判断三维距离很难。装配台把零件的移动约束在光轴上，配合虚线和吸附反馈，让操作者能判断何时松手。',
    technique:
      '射线拾取确定目标部件，拖动距离投影到装配轴上。进入允许范围才吸附，装配步骤限制次序。每一组零件都由程序生成，可单独移动和复位。',
    check: '先试着装最外侧的前镜组，观察错序提示。完成装配后可以撤销一步，或将全部零件重新分开。',
  },
  {
    id: 'particles',
    title: '星云粒子场',
    label: 'GPU Particles',
    category: '实时渲染',
    description: '用指针扰动旋转的星云，观察粒子数量和运动速度对画面的影响。',
    tags: ['WebGL 2', 'GLSL', 'Three.js'],
    controls: '在星云上按住并拖动，切换吸引与扰动，调节速度和粒子数量。可随时暂停或重置。',
    problem:
      '大量粒子逐个在主线程更新会占用交互时间。这里把粒子位置计算交给 GPU，让浏览器主要处理输入与少量参数。',
    technique:
      '使用一个点云对象提交几何数据，顶点着色器根据时间与指针计算轨迹，片元着色器控制每个光点的边缘。叠加混合让密集区域发亮。',
    check: '固定运动速度，改变粒子数并观察实时帧率。屏幕分辨率、刷新率和硬件都会影响结果。',
  },
] as const
export type Lab = (typeof labs)[number]

export const archive = [
  {
    title: 'TeamFlow',
    image: 'teamflow',
    subtitle: '团队任务协作平台',
    text: '为小团队设计看板，支持拖动和键盘跨列排序。筛选期间暂停排序，避免隐藏的任务被意外移位。',
    tags: 'Vue 3 · FastAPI · MySQL',
    href: profile + '/Teamflow',
  },
  {
    title: 'StoryForge AI',
    image: 'storyforge',
    subtitle: '长篇故事创作工作台',
    text: '将世界观、角色、分幕和场景串成可逐步确认的创作流程，支持连续性审阅、本地保存与备份恢复。',
    tags: 'React · TypeScript · PWA',
    href: profile + '/StoryForgeAI',
  },
  {
    title: 'Image2 Video',
    image: 'image2video',
    subtitle: '图生视频生产管线',
    text: '在浏览器中将分镜转为批量生成任务，通过本地队列管理生成状态和下载。阅读架构设计与取舍。',
    tags: 'Python · MCP',
    href: '#notes/image2-video-pipeline-design',
  },
  {
    title: 'Lvsi Portfolio',
    image: 'website',
    subtitle: '交互式个人作品集',
    text: '用参数化曲面生成头显，着色器模拟弧面反射。页面在浏览器中实时绘制，关闭图形加速时提供静态预览。',
    tags: 'React · Three.js · Vite',
    href: source,
  },
]
