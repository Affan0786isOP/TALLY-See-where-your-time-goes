"""Run from project root with python -m unittest discover -s tests -p test_lumi.py."""
import unittest
from api.lumi import classify


class IntentTests(unittest.TestCase):
    def test_real_embeddings(self):
        for question, topic in [
            ('i have minutes before dinner what should i study', 'plan'),
            ('how far am i from my weekly goal', 'progress'),
            ('which subject is my weakest', 'weak'),
            ('upcoming test', 'exam'),
            ('how long should i focus', 'focus'),
            ('oranges', 'unknown'),
        ]:
            with self.subTest(question=question):
                self.assertEqual(classify(question), topic)
