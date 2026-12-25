import json
import re
import urllib.request

SOURCES = [
    ("Ronin", "https://ronin.pk", "Audio"),
    ("Interlink", "https://interlinkcap.com", "Power & Tech"),
    ("Tabbani's", "https://tabbanis.com", "Accessories"),
    ("Amaya", "https://amaya.pk", "Accessories"),
]

MAX_PRICE = 5000.0


def clean_html(raw: str) -> str:
    text = re.sub(r"<[^>]+>", " ", raw or "")
    return re.sub(r"\s+", " ", text).strip()[:140]


def fetch_shopify_products(brand: str, base_url: str, default_cat: str):
    items = []
    for page in range(1, 6):
        url = f"{base_url.rstrip('/')}/products.json?limit=250&page={page}"
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except Exception as exc:
            print(f"[{brand}] page {page} skipped: {exc}")
            break

        prods = data.get("products") or []
        if not prods:
            break

        for p in prods:
            variants = p.get("variants") or []
            prices = [float(v["price"]) for v in variants if v.get("price")]
            if not prices:
                continue
            orig_price = min(prices)
            if orig_price <= 0 or orig_price > MAX_PRICE:
                continue

            images = p.get("images") or []
            img_url = images[0]["src"] if images else ""
            title = p.get("title", "").strip()
            handle = p.get("handle", "")

            items.append({
                "id": f"{brand.lower().replace(' ', '-')}-{p.get('id')}",
                "brand": brand,
                "category": (p.get("product_type") or default_cat).strip(),
                "name": title,
                "description": clean_html(p.get("body_html", "")),
                "price": round(orig_price),
                "image": img_url,
                "source_url": f"{base_url.rstrip('/')}/products/{handle}" if handle else base_url,
            })
    return items


def main():
    all_items = []
    for brand, base_url, cat in SOURCES:
        imported = fetch_shopify_products(brand, base_url, cat)
        print(f"{brand}: {len(imported)} items <= Rs. {int(MAX_PRICE)}")
        all_items.extend(imported)

    with open("products.json", "w", encoding="utf-8") as f:
        json.dump(all_items, f, ensure_ascii=False, indent=2)
    print(f"Saved {len(all_items)} total products to products.json")


if __name__ == "__main__":
    main()
