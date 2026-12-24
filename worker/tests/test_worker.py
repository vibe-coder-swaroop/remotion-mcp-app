import unittest
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import JobRequest

class WorkerValidationTests(unittest.TestCase):
    def test_equation_rejects_tex_commands(self):
        with self.assertRaises(Exception): JobRequest(engine="manim", scene_type="equation", equation=r"\input{secret}")
    def test_librosa_requires_audio(self):
        with self.assertRaises(Exception): JobRequest(engine="librosa")
    def test_manim_rejects_audio_payload(self):
        with self.assertRaises(Exception): JobRequest(engine="manim", audio_base64="YQ==", audio_format="wav")

if __name__ == "__main__": unittest.main()
