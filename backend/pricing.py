"""Pricing and revenue-split helpers for CampusPrint & Notes."""

RATES = {
    "bw": {"single": 1.5, "double": 1.0},
    "color": {"single": 6.0, "double": 4.5},
}

BINDING_FEE_PER_COPY = 25.0
PLATFORM_CONVENIENCE_FEE = 2.0
NOTES_PLATFORM_COMMISSION_RATE = 0.10


def calculate_print_price(
    pages: int,
    copies: int,
    color_mode: str = "bw",
    double_sided: bool = True,
    binding: bool = False,
) -> dict:
    """Return itemized print price breakdown in INR."""
    safe_pages = max(1, int(pages or 1))
    safe_copies = max(1, int(copies or 1))
    mode = "color" if color_mode == "color" else "bw"
    per_page_rate = RATES[mode]["double" if double_sided else "single"]

    print_subtotal = round(safe_pages * safe_copies * per_page_rate, 2)
    binding_fee = round(BINDING_FEE_PER_COPY * safe_copies, 2) if binding else 0.0
    platform_fee = PLATFORM_CONVENIENCE_FEE
    total_amount = round(print_subtotal + binding_fee + platform_fee, 2)

    return {
        "perPageRate": per_page_rate,
        "printSubtotal": print_subtotal,
        "bindingFee": binding_fee,
        "platformFee": platform_fee,
        "totalAmount": total_amount,
    }


def split_note_revenue(price: float) -> dict:
    """Split note price into 90% creator earnings and 10% platform commission."""
    safe_price = max(0.0, float(price or 0))
    platform_share = round(safe_price * NOTES_PLATFORM_COMMISSION_RATE, 2)
    creator_share = round(safe_price - platform_share, 2)
    return {
        "creatorShare": creator_share,
        "platformShare": platform_share,
    }
