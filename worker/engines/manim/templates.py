"""Reusable educational scenes. Parameters are embedded as a JSON literal, never spliced into code."""
from __future__ import annotations
import json, re

EQUATION = re.compile(r"[A-Za-z0-9\s+\-=(){}\[\].,*/^_\\|<>!'&:;]{1,400}")
TEX_DENIED = re.compile(r"\\(input|include|openin|openout|read|write|immediate|catcode|csname|def|let|usepackage|special|loop)", re.I)
FUNCTION = re.compile(r"[x0-9\s+\-*/().]|sin|cos|tan|exp|log|sqrt|abs|pi")

_HEAD = "import json\nfrom manim import *\nP = json.loads({params!r})\n\n"
TEMPLATES = {
"title_card": '''class GeneratedScene(Scene):
    def construct(self):
        heading = Text(P["title"], font_size=48).scale_to_fit_width(min(12, Text(P["title"], font_size=48).width))
        self.play(Write(heading))
        if P["text"]:
            caption = Text(P["text"], font_size=26).next_to(heading, DOWN, buff=0.5)
            if caption.width > 12: caption.scale_to_fit_width(12)
            self.play(FadeIn(caption, shift=UP * 0.3))
        self.wait(2)
''',
"equation": '''class GeneratedScene(Scene):
    def construct(self):
        heading = Text(P["title"], font_size=34).to_edge(UP)
        formula = MathTex(P["equation"], font_size=64)
        if formula.width > 12: formula.scale_to_fit_width(12)
        self.play(FadeIn(heading, shift=DOWN * 0.3), Write(formula), run_time=2)
        self.play(Circumscribe(formula, color=YELLOW))
        self.wait(1.5)
''',
"equation_steps": '''class GeneratedScene(Scene):
    def construct(self):
        self.play(FadeIn(Text(P["title"], font_size=34).to_edge(UP)))
        steps = [MathTex(s, font_size=60) for s in P["steps"]]
        for s in steps:
            if s.width > 12: s.scale_to_fit_width(12)
        self.play(Write(steps[0])); self.wait(0.8)
        for a, b in zip(steps, steps[1:]):
            self.play(TransformMatchingShapes(a, b), run_time=1.4); self.wait(0.8)
        self.wait(1)
''',
"number_line": '''class GeneratedScene(Scene):
    def construct(self):
        heading = Text(P["title"], font_size=34).to_edge(UP)
        line = NumberLine(x_range=[-5, 5, 1], length=10)
        labels = VGroup(*[Text(str(n), font_size=22).next_to(line.n2p(n), DOWN) for n in range(-5, 6)])
        tracker = ValueTracker(0)
        marker = always_redraw(lambda: Dot(line.n2p(tracker.get_value()), color=YELLOW, radius=0.12))
        value = always_redraw(lambda: Text(f"{tracker.get_value():.2f}", font_size=28, color=YELLOW).next_to(marker, UP))
        self.play(FadeIn(heading), Create(line), FadeIn(labels))
        self.play(FadeIn(marker), FadeIn(value))
        self.play(tracker.animate.set_value(P["number_value"]), run_time=2)
        self.wait(1.5)
''',
"function_plot": '''import math
FN = compile(P["expression"], "<expression>", "eval")
ENV = {"__builtins__": {}, "abs": abs, "pi": math.pi, **{n: getattr(math, n) for n in ("sin", "cos", "tan", "exp", "log", "sqrt")}}
def f(x):
    try: y = float(eval(FN, ENV, {"x": float(x)}))
    except (ValueError, ZeroDivisionError, OverflowError): return float("nan")
    return y if abs(y) < 1e6 else float("nan")

class GeneratedScene(MovingCameraScene):
    def construct(self):
        x0, x1 = P["x_range"]
        points = [(x, f(x)) for x in np.linspace(x0, x1, 400)]
        ys = sorted(y for _, y in points if y == y)
        if not ys: raise ValueError("The expression has no real values in this range")
        lo, hi = ys[len(ys) // 50], ys[-1 - len(ys) // 50]
        pad = (hi - lo) * 0.15 or 1; lo, hi = min(lo - pad, 0), max(hi + pad, 0)
        axes = Axes(x_range=[x0, x1, (x1 - x0) / 8], y_range=[lo, hi, (hi - lo) / 6], x_length=11, y_length=5.4, tips=False)
        heading = Text(P["title"], font_size=32).to_edge(UP, buff=0.3)
        runs, run = [], []
        for x, y in points:
            if y == y and lo <= y <= hi: run.append(axes.c2p(x, y))
            elif run: runs.append(run); run = []
        runs.append(run)
        curves = [VMobject(color=BLUE, stroke_width=6).set_points_as_corners(r) for r in runs if len(r) > 1]
        if not curves: raise ValueError("No continuous plotted segment fits within the computed y range")
        self.play(FadeIn(heading), Create(axes))
        for c in curves: self.play(Create(c, rate_func=linear), run_time=2.4 / len(curves))
        longest = max(curves, key=lambda c: c.get_arc_length())
        dot = Dot(longest.get_start(), color=YELLOW)
        self.play(FadeIn(dot)); self.play(MoveAlongPath(dot, longest), run_time=2)
        self.wait(1)
''',
"vector_field": '''class GeneratedScene(Scene):
    def construct(self):
        heading = Text(P["title"], font_size=32).to_edge(UP, buff=0.3).add_background_rectangle()
        kinds = {"inward": lambda p: -p / (np.linalg.norm(p) ** 2 + 0.4), "outward": lambda p: p / (np.linalg.norm(p) ** 2 + 0.4), "rotation": lambda p: np.array([-p[1], p[0], 0]) * 0.4}
        field = ArrowVectorField(kinds[P["field"]], x_range=[-6, 6, 1], y_range=[-3, 3, 1])
        center = Dot(radius=0.35, color=BLACK).set_stroke(ORANGE, 4)
        self.play(LaggedStart(*[GrowArrow(a) for a in field], lag_ratio=0.01), run_time=2)
        self.play(FadeIn(center, scale=0.3), FadeIn(heading))
        self.play(Rotate(center, TAU), Flash(center, color=ORANGE, line_length=0.5), run_time=1.5)
        self.wait(1)
''',
"geometry": '''class GeneratedScene(Scene):
    def construct(self):
        self.play(FadeIn(Text(P["title"], font_size=32).to_edge(UP)))
        a, b = 1.5, 2.0
        A, B, C = ORIGIN, RIGHT * b, UP * a
        tri = Polygon(A, B, C, color=WHITE).set_fill(BLUE, 0.4)
        sa = Square(a).set_fill(RED, 0.5).next_to(Line(A, C), LEFT, buff=0)
        sb = Square(b).set_fill(GREEN, 0.5).next_to(Line(A, B), DOWN, buff=0)
        n = np.array([a, b, 0]); sc = Polygon(B, C, C + n, B + n, color=WHITE).set_fill(YELLOW, 0.5)
        fig = VGroup(tri, sa, sb, sc).scale(0.85).move_to(DOWN * 0.4)
        self.play(Create(tri))
        for s in (sa, sb, sc): self.play(DrawBorderThenFill(s), run_time=0.8)
        self.play(sa.copy().animate.move_to(sc).set_opacity(0.2), sb.copy().animate.move_to(sc).set_opacity(0.2))
        self.play(Indicate(sc)); self.wait(1.5)
''',
}


def safe_equation(value: str) -> bool: return bool(EQUATION.fullmatch(value)) and not TEX_DENIED.search(value)
def safe_function(value: str) -> bool: return 0 < len(value) <= 160 and "x" in value and not FUNCTION.sub("", value) and "**" not in re.sub(r"\*\*\s*\(?-?\d{1,2}(\.\d+)?\)?(?!\s*\*\*)", "", value)


def source_for(payload: dict) -> str:
    params = {k: payload[k] for k in ("title", "text", "equation", "steps", "number_value", "expression", "x_range", "field")}
    return _HEAD.format(params=json.dumps(params)) + TEMPLATES[payload["scene_type"]]
