export const profile = 'https://github.com/jqydhjft-create'
export const email = '3302688297@qq.com'
export const source = profile + '/prisma'

export const labs = [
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
