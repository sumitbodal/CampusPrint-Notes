"""Unit tests for CampusPrint & Notes Python pricing and revenue split."""

import unittest
from pricing import calculate_print_price, split_note_revenue


class TestPricing(unittest.TestCase):
    def test_bw_double_sided_no_binding(self):
        result = calculate_print_price(
            pages=20, copies=2, color_mode="bw", double_sided=True, binding=False
        )
        self.assertEqual(result["perPageRate"], 1.0)
        self.assertEqual(result["printSubtotal"], 40.0)
        self.assertEqual(result["bindingFee"], 0.0)
        self.assertEqual(result["platformFee"], 2.0)
        self.assertEqual(result["totalAmount"], 42.0)

    def test_color_single_sided_with_binding(self):
        result = calculate_print_price(
            pages=5, copies=2, color_mode="color", double_sided=False, binding=True
        )
        self.assertEqual(result["perPageRate"], 6.0)
        self.assertEqual(result["printSubtotal"], 60.0)
        self.assertEqual(result["bindingFee"], 50.0)
        self.assertEqual(result["totalAmount"], 112.0)

    def test_split_note_revenue(self):
        self.assertEqual(
            split_note_revenue(100), {"creatorShare": 90.0, "platformShare": 10.0}
        )
        self.assertEqual(
            split_note_revenue(49), {"creatorShare": 44.1, "platformShare": 4.9}
        )
        self.assertEqual(
            split_note_revenue(0), {"creatorShare": 0.0, "platformShare": 0.0}
        )


if __name__ == "__main__":
    unittest.main()
