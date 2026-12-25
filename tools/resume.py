"""Build the one-page portfolio résumé. Requires Python 3, Pillow and ReportLab.

Run python tools/resume.py on Windows with Microsoft YaHei installed.
"""

from io import BytesIO
import json
from pathlib import Path
from os import environ

from PIL import Image
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

PUBLIC = Path(__file__).resolve().parents[1] / "public"
FONTS = Path(environ.get("WINDIR", "C:/Windows")) / "Fonts"
LINKS = json.loads((PUBLIC.parent / "src/data/public-links.json").read_text(encoding="utf-8"))
GITHUB, EMAIL = LINKS["profile"], LINKS["email"]
SNAPSHOT = f'{GITHUB}/prisma/tree/{LINKS["revision"]}'
W, H = A4
LEFT, RIGHT = 37, W - 37
INK, BODY, BLUE, GRAY, RULE = "#0C1729", "#273A51", "#125BD8", "#465C77", "#CBD6E6"


def build():
    for name, file in [("Regular", "msyh.ttc"), ("Bold", "msyhbd.ttc")]:
        pdfmetrics.registerFont(TTFont(name, str(FONTS / file)))
    c = Canvas(str(PUBLIC / "Lvsi-XR.pdf"), pagesize=A4, pageCompression=1, invariant=1, lang="zh-CN")
    c.setTitle("Lvsi | VR / XR 交互开发")
    c.setAuthor("Lvsi")
    c.setSubject("虚拟现实技术专业在读 · 三维交互与实时渲染项目")

    def line(y, color=RULE, thickness=0.65):
        c.setStrokeColor(HexColor(color))
        c.setLineWidth(thickness)
        c.line(LEFT, H-y, RIGHT, H-y)

    def text(x, y, value, size=10.5, color=BODY, *, bold=False, right=False, link=None):
        font = "Bold" if bold else "Regular"
        width = pdfmetrics.stringWidth(value, font, size)
        if right:
            x -= width
        if x < LEFT - 0.1 or x + width > RIGHT + 0.1:
            raise ValueError(f"Line exceeds margins: {value}")
        c.setFillColor(HexColor(color))
        c.setFont(font, size)
        c.drawString(x, H-y, value)
        if link:
            c.linkURL(link, (x-1, H-y-3, x+width+1, H-y+size+1), relative=0, thickness=0)

    def section(y, label, note=""):
        line(y-21, INK, 1)
        text(LEFT, y, label, 14.5, INK, bold=True)
        if note:
            text(RIGHT, y, note, 9.6, GRAY, right=True)

    def lab(y, slug, title, tools, details):
        with Image.open(PUBLIC / "works" / f"{slug}.webp") as source:
            width = 154
            height = width * source.height / source.width
            # Keep cover details at 300 dpi without embedding full-size bitmaps.
            source.thumbnail((round(width * 300 / 72), round(height * 300 / 72)), Image.Resampling.LANCZOS)
            buffer = BytesIO()
            source.convert("RGB").save(buffer, format="JPEG", quality=94, optimize=True)
            buffer.seek(0)
            c.drawImage(ImageReader(buffer), LEFT, H-y-height, width, height)
        x = LEFT+170
        source_link = f"{SNAPSHOT}/src/labs/{slug}"
        overview = source_link.replace("/tree/", "/blob/") + "/README.md" if slug in ("jet", "island") else source_link
        c.linkURL(overview, (LEFT, H-y-height, LEFT+width, H-y), relative=0, thickness=0)
        text(x, y+12, title, 12.8, INK, bold=True, link=source_link)
        text(RIGHT, y+12, tools, 9.3, BLUE, right=True, bold=True)
        for i, detail in enumerate(details):
            text(x, y+35+i*18, detail)

    def project(y, title, stack, detail, repo):
        text(LEFT, y, title, 11.8, INK, bold=True)
        text(LEFT+111, y, stack, 9.5, GRAY)
        text(RIGHT, y, f"github.com/jqydhjft-create/{repo}", 9.3, BLUE,
             right=True, link=SNAPSHOT if repo == "prisma" else f"{GITHUB}/{repo}")
        text(LEFT, y+18, detail)

    line(32, BLUE, 3)
    text(LEFT, 77, "Lvsi", 39, INK, bold=True)
    text(134, 61, "VR / XR 交互开发", 15, BLUE, bold=True)
    text(134, 82, "虚拟现实技术专业在读", 10.5, BODY)
    text(RIGHT, 61, EMAIL, 10.5, BLUE, right=True, link=f"mailto:{EMAIL}")
    text(RIGHT, 82, GITHUB.removeprefix("https://"), 10.5, BLUE, right=True, link=GITHUB)
    text(LEFT, 114, "关注实时三维与空间交互，尝试把机械结构、场景动线和操作反馈做成能在浏览器中体验的作品。")

    section(157, "三维交互与美术", "AI 辅助开发原型   /   点击图片看项目，点击标题看源码")
    lab(176, "jet", "VX-07 喷气式发动机", "Three.js  /  GLSL  /  Blender", [
        "用旋转截面和参数曲面构建进气罩、扭转扇叶与分层机匣。",
        "可分解六组部件，剖视机匣并切换气流示意与线框。",
        "推力联动转子、喷口和体积尾焰，另用 Cycles 渲染静帧。",
    ])
    line(277)
    lab(291, "island", "潮汐岛 · 灯塔引航", "关卡设计  /  场景搭建", [
        "通过台地高差、风车和灯塔组织地标，设计两种任务顺序。",
        "道路、灰盒和角色共用一张通行图，支持寻路与手动行走。",
        "按海岸距离绘制浅滩与浪花，用昼夜切换反馈点灯进度。",
    ])
    line(392)
    lab(406, "lunar", "月面探索", "WebXR  /  Three.js", [
        "在月面设置三个传送点，鼠标和手柄共用射线选点逻辑。",
        "传送时移动相机的父节点，保留头显追踪的局部位姿。",
        "用实例化绘制重复岩石。头显模式尚待实机验证。",
    ])
    text(LEFT, 514, "其他交互作品", 10.1, INK, bold=True)
    text(LEFT+91, 514, "镜头装配训练  /  射线拾取与吸附", 9.9, BLUE,
         link=f"{SNAPSHOT}/src/labs/assembly")
    text(LEFT+300, 514, "星云粒子场  /  GPU 粒子与指针交互", 9.9, BLUE,
         link=f"{SNAPSHOT}/src/labs/particles")

    section(557, "Web 开发项目")
    project(582, "Lvsi Portfolio", "React  /  Three.js  /  Vite",
            "用参数化曲面构造头显模型，以着色器模拟面罩反射。图形加速不可用时，页面展示静态预览。", "prisma")
    project(629, "TeamFlow", "Vue 3  /  FastAPI  /  MySQL",
            "为团队看板实现拖拽和键盘跨列排序。筛选任务时暂停排序，避免改变隐藏任务的位置。", "Teamflow")
    project(676, "StoryForge AI", "React  /  TypeScript  /  PWA",
            "把长篇故事创作拆为可逐步确认的流程，支持逐章审阅情节连续性，保存到本地后可恢复进度。", "StoryForgeAI")

    section(737, "技术能力")
    for i, (label, detail) in enumerate([
        ("交互与三维美术", "Three.js、WebXR、GLSL、硬表面建模、机械动画、关卡灰盒、Blender"),
        ("前端与工程化", "TypeScript、React、Vue 3、Vite、Git"),
        ("后端与部署", "Python、FastAPI、MySQL、Docker"),
    ]):
        text(LEFT, 760+i*20, label, 10.5, INK, bold=True)
        text(LEFT+111, 760+i*20, detail)
    c.showPage()
    c.save()


if __name__ == "__main__":
    build()
