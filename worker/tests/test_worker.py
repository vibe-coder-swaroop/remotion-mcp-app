import unittest
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import JobRequest

class WorkerValidationTests(unittest.TestCase):
    def test_equation_rejects_tex_commands(self):
        with self.assertRaises(Exception): JobRequest(engine="manim", scene_type="equation", equation=r"\input{secret}")
    def test_equation_accepts_latex_math(self):
        self.assertEqual(JobRequest(engine="manim", scene_type="equation", equation=r"r_s = \frac{2GM}{c^2}").engine, "manim")
    def test_librosa_requires_audio(self):
        with self.assertRaises(Exception): JobRequest(engine="librosa")
    def test_manim_rejects_audio_payload(self):
        with self.assertRaises(Exception): JobRequest(engine="manim", audio_base64="YQ==", audio_format="wav")
    def test_unknown_fields_rejected(self):
        with self.assertRaises(Exception): JobRequest(engine="manim", shell="id")
    def test_function_expression_is_a_closed_grammar(self):
        for bad in ("__import__('os')", "x.real", "x if x else 1", "9**9**9*x", "open(x)", "1+1"):
            with self.subTest(bad), self.assertRaises(Exception): JobRequest(engine="manim", scene_type="function_plot", expression=bad)
        for good in ("sin(x)/x", "x**2 - 1", "-1/x", "exp(-x**2)"): JobRequest(engine="manim", scene_type="function_plot", expression=good)

if __name__ == "__main__": unittest.main()
