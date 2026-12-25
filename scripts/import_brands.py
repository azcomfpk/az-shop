import json
import re
import urllib.request

# Shopify stores (uses /products.json)
SHOPIFY_SOURCES = [
    ("Ronin", "https://ronin.pk", "Audio"),
    ("Interlink", "https://interlinkcap.com", "Power & Tech"),
    ("Tabbani's", "https://tabbanis.com", "Accessories"),
]

# WooCommerce stores (uses /wp-json/wc/store/v1/products)
WOO_SOURCES = [
    ("Amaya", "https://amaya.pk", "Accessories"),
]

MAX_PRICE = 5000.0
REQUEST_HEADERS = {"User-Agent": "Mozilla/5.0"}


def clean_html(raw: str) -> str:
    text = re.sub(r"<[^>]+>", " ", raw or "")
    return re.sub(r"\s+", " ", text).strip()[:140]


def fetch_json(url: str, timeout: int = 20):
    req = urllib.request.Request(url, headers=REQUEST_HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fetch_shopify_products(brand: str, base_url: str, default_cat: str):
    items = []
    for page in range(1, 6):
        url = f"{base_url.rstrip('/')}/products.json?limit=250&page={page}"
        try:
            data = fetch_json(url)
        except Exception as exc:
            print(f"[{brand}] Shopify page {page} skipped: {exc}")
            break

        prods = data.get("products") or []
        if not prods:
            break

        for p in prods:
            variants = p.get("variants") or []
            prices = []
            for v in variants:
                raw_p = v.get("price")
                if raw_p is not None and str(raw_p).strip() != "":
                    try:
                        prices.append(float(raw_p))
                    except ValueError:
                        continue
            if not prices:
                continue

            orig_price = min(prices)
            if orig_price <= 0 or orig_price > MAX_PRICE:
                continue

            images = p.get("images") or []
            img_url = images[0].get("src", "") if images else ""
            title = (p.get("title") or "").strip()
            handle = (p.get("handle") or "").strip()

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


def fetch_woocommerce_products(brand: str, base_url: str, default_cat: str):
    items = []
    for page in range(1, 6):
        url = f"{base_url.rstrip('/')}/wp-json/wc/store/v1/products?per_page=100&page={page}"
        try:
            prods = fetch_json(url)
        except Exception as exc:
            print(f"[{brand}] WooCommerce page {page} skipped: {exc}")
            break

        if not isinstance(prods, list) or not prods:
            break

        for p in prods:
            prices_obj = p.get("prices") or {}
            raw_price = prices_obj.get("price")
            if raw_price is None or str(raw_price).strip() == "":
                continue
            try:
                minor_unit = int(prices_obj.get("currency_minor_unit", 2))
                orig_price = float(raw_price) / (10 ** minor_unit)
            except ValueError:
                continue

            if orig_price <= 0 or orig_price > MAX_PRICE:
                continue

            images = p.get("images") or []
            img_url = images[0].get("src", "") if images else ""
            cats = p.get("categories") or []
            cat_name = cats[0].get("name", default_cat) if cats else default_cat

            items.append({
                "id": f"{brand.lower().replace(' ', '-')}-{p.get('id')}",
                "brand": brand,
                "category": (cat_name or default_cat).strip(),
                "name": (p.get("name") or "").strip(),
                "description": clean_html(p.get("short_description") or p.get("description", "")),
                "price": round(orig_price),
                "image": img_url,
                "source_url": p.get("permalink") or base_url,
            })
    return items


def main():
    all_items = []

    for brand, base_url, cat in SHOPIFY_SOURCES:
        imported = fetch_shopify_products(brand, base_url, cat)
        print(f"{brand} (Shopify): {len(imported)} items <= Rs. {int(MAX_PRICE)}")
        all_items.extend(imported)

    for brand, base_url, cat in WOO_SOURCES:
        imported = fetch_woocommerce_products(brand, base_url, cat)
        print(f"{brand} (WooCommerce): {len(imported)} items <= Rs. {int(MAX_PRICE)}")
        all_items.extend(imported)

    with open("products.json", "w", encoding="utf-8") as f:
        json.dump(all_items, f, ensure_ascii=False, indent=2)
    print(f"Saved {len(all_items)} total products to products.json")


if __name__ == "__main__":
    main()
