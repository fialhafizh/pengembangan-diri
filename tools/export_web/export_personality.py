"""Ekspor data tes kepribadian (DISC & MBTI) apa adanya."""
import os

from schema import load_data, write_json


def export_personality(out_dir):
    write_json(os.path.join(out_dir, "personality", "disc.json"), load_data("personality.json"))
    write_json(os.path.join(out_dir, "personality", "mbti.json"), load_data("mbti.json"))
    return {}
