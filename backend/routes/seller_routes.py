import json
import os
import re
import uuid
from collections import defaultdict
from flask import Blueprint, current_app, request, jsonify, g
from werkzeug.utils import secure_filename
from ..extensions import db
from ..models import Product, Category, Order, OrderItem
from ..auth import require_role, require_approved_seller

seller_bp = Blueprint("seller", __name__, url_prefix="/api/seller")

ALLOWED_STATUS_TRANSITIONS = {"confirmed", "processing", "shipped", "delivered", "cancelled"}


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug or "product"


def _is_valid_image_bytes(header: bytes) -> bool:
    if header.startswith(b"\x89PNG\r\n\x1a\n"):
        return True
    if header.startswith(b"\xff\xd8\xff"):
        return True
    if header.startswith((b"GIF87a", b"GIF89a")):
        return True
    if header.startswith(b"RIFF") and b"WEBP" in header[:16]:
        return True
    return False


@seller_bp.get("/overview")
@require_role("seller")
def seller_overview():
    seller = g.current_user.seller_profile
    if not seller:
        return jsonify({"error": "Seller profile not found."}), 404

    products = Product.query.filter_by(seller_id=seller.id).all()
    orders = Order.query.filter_by(seller_id=seller.id).order_by(Order.created_at.desc()).all()

    non_cancelled_orders = [o for o in orders if o.status != "cancelled"]
    total_revenue = round(sum(float(o.total_amount) for o in non_cancelled_orders), 2)
    pending_fulfillment = sum(1 for o in orders if o.status in ("pending", "confirmed", "processing"))
    low_stock_products = sum(1 for p in products if p.is_active and p.stock <= 5)

    # Revenue by month / date bucket
    revenue_by_day = defaultdict(float)
    orders_by_status = defaultdict(int)
    for o in orders:
        orders_by_status[o.status] += 1
        if o.status != "cancelled" and o.created_at:
            day_key = o.created_at.strftime("%b %d")
            revenue_by_day[day_key] += float(o.total_amount)

    revenue_series = [
        {"label": k, "revenue": round(v, 2)}
        for k, v in list(revenue_by_day.items())[-10:]
    ]

    # Top products by units sold
    units_sold = defaultdict(lambda: {"title": "", "units": 0, "revenue": 0.0})
    for o in non_cancelled_orders:
        for item in o.items:
            entry = units_sold[item.product_id]
            entry["title"] = item.product_title
            entry["units"] += item.quantity
            entry["revenue"] = round(entry["revenue"] + float(item.line_total), 2)

    top_products = sorted(units_sold.values(), key=lambda x: x["revenue"], reverse=True)[:5]

    return jsonify({
        "seller": seller.to_dict(),
        "metrics": {
            "total_revenue": total_revenue,
            "total_orders": len(orders),
            "pending_fulfillment": pending_fulfillment,
            "active_products": sum(1 for p in products if p.is_active),
            "low_stock_count": low_stock_products,
        },
        "orders_by_status": dict(orders_by_status),
        "revenue_series": revenue_series,
        "top_products": top_products,
        "recent_orders": [o.to_dict() for o in orders[:5]],
    }), 200


@seller_bp.get("/products")
@require_role("seller")
def list_seller_products():
    seller = g.current_user.seller_profile
    if not seller:
        return jsonify({"error": "Seller profile not found."}), 404
    products = Product.query.filter_by(seller_id=seller.id).order_by(Product.created_at.desc()).all()
    return jsonify({"products": [p.to_dict() for p in products]}), 200


@seller_bp.post("/upload")
@require_approved_seller
def upload_product_image():
    if "file" not in request.files:
        return jsonify({"error": "No image file provided."}), 400

    file = request.files["file"]
    if not file or not file.filename:
        return jsonify({"error": "Empty filename."}), 400

    cleaned = secure_filename(file.filename)
    if "." not in cleaned:
        return jsonify({"error": "File must have a valid image extension."}), 400

    ext = cleaned.rsplit(".", 1)[1].lower()
    if ext not in current_app.config["ALLOWED_EXTENSIONS"]:
        return jsonify({"error": "Allowed formats: png, jpg, jpeg, webp, gif."}), 400

    header = file.stream.read(32)
    file.stream.seek(0)
    if not _is_valid_image_bytes(header):
        return jsonify({"error": "Uploaded file is not a valid image."}), 400

    upload_dir = os.path.realpath(current_app.config["UPLOAD_FOLDER"])
    os.makedirs(upload_dir, exist_ok=True)
    unique_name = f"prod_{uuid.uuid4().hex[:12]}.{ext}"
    dest_path = os.path.realpath(os.path.join(upload_dir, unique_name))
    if not dest_path.startswith(upload_dir + os.sep):
        return jsonify({"error": "Invalid upload path."}), 400

    file.save(dest_path)
    return jsonify({"image_url": f"/uploads/{unique_name}"}), 201


@seller_bp.post("/products")
@require_approved_seller
def create_product():
    seller = g.current_seller
    data = request.get_json(silent=True) or {}

    title = (data.get("title") or "").strip()
    description = (data.get("description") or "").strip()
    category_id = data.get("category_id")
    image_url = (data.get("image_url") or "").strip()
    sku = (data.get("sku") or "").strip() or f"SKU-{uuid.uuid4().hex[:6].upper()}"

    try:
        price = float(data.get("price"))
        stock = int(data.get("stock", 0))
    except (TypeError, ValueError):
        return jsonify({"error": "Valid numeric price and integer stock are required."}), 400

    compare_at = data.get("compare_at_price")
    compare_at_val = None
    if compare_at not in (None, "", 0, "0"):
        try:
            compare_at_val = float(compare_at)
        except (TypeError, ValueError):
            return jsonify({"error": "Compare-at price must be numeric."}), 400

    if len(title) < 3:
        return jsonify({"error": "Product title must be at least 3 characters."}), 400
    if len(description) < 10:
        return jsonify({"error": "Product description must be at least 10 characters."}), 400
    if price <= 0:
        return jsonify({"error": "Price must be greater than zero."}), 400
    if stock < 0:
        return jsonify({"error": "Stock cannot be negative."}), 400

    category = Category.query.get(category_id)
    if not category:
        return jsonify({"error": "Please select a valid category."}), 400

    if not image_url:
        image_url = "/images/products/custom_studio_placeholder.svg"

    base_slug = _slugify(title)
    slug = base_slug
    counter = 1
    while Product.query.filter_by(slug=slug).first():
        counter += 1
        slug = f"{base_slug}-{counter}"

    specs = data.get("specs") if isinstance(data.get("specs"), dict) else {}

    product = Product(
        seller_id=seller.id,
        category_id=category.id,
        title=title,
        slug=slug,
        description=description,
        specs=json.dumps(specs),
        price=round(price, 2),
        compare_at_price=round(compare_at_val, 2) if compare_at_val else None,
        stock=stock,
        sku=sku,
        image_url=image_url,
        gallery_urls=json.dumps([image_url]),
        is_active=bool(data.get("is_active", True)),
        featured=False,
    )
    db.session.add(product)
    db.session.commit()
    return jsonify({"product": product.to_dict()}), 201


@seller_bp.put("/products/<int:product_id>")
@require_approved_seller
def update_product(product_id: int):
    product = Product.query.filter_by(id=product_id, seller_id=g.current_seller.id).first()
    if not product:
        return jsonify({"error": "Product not found in your storefront."}), 404

    data = request.get_json(silent=True) or {}

    if "title" in data:
        title = (data.get("title") or "").strip()
        if len(title) < 3:
            return jsonify({"error": "Title must be at least 3 characters."}), 400
        product.title = title
    if "description" in data:
        desc = (data.get("description") or "").strip()
        if len(desc) < 10:
            return jsonify({"error": "Description must be at least 10 characters."}), 400
        product.description = desc
    if "category_id" in data:
        cat = Category.query.get(data.get("category_id"))
        if not cat:
            return jsonify({"error": "Invalid category."}), 400
        product.category_id = cat.id
    if "price" in data:
        try:
            price = float(data.get("price"))
        except (TypeError, ValueError):
            return jsonify({"error": "Price must be numeric."}), 400
        if price <= 0:
            return jsonify({"error": "Price must be greater than zero."}), 400
        product.price = round(price, 2)
    if "compare_at_price" in data:
        cap = data.get("compare_at_price")
        if cap in (None, "", 0, "0"):
            product.compare_at_price = None
        else:
            try:
                product.compare_at_price = round(float(cap), 2)
            except (TypeError, ValueError):
                return jsonify({"error": "Compare-at price must be numeric."}), 400
    if "stock" in data:
        try:
            stock = int(data.get("stock"))
        except (TypeError, ValueError):
            return jsonify({"error": "Stock must be an integer."}), 400
        if stock < 0:
            return jsonify({"error": "Stock cannot be negative."}), 400
        product.stock = stock
    if "sku" in data and (data.get("sku") or "").strip():
        product.sku = data["sku"].strip()
    if "image_url" in data and (data.get("image_url") or "").strip():
        product.image_url = data["image_url"].strip()
        product.gallery_urls = json.dumps([product.image_url])
    if "is_active" in data:
        product.is_active = bool(data.get("is_active"))
    if "specs" in data and isinstance(data.get("specs"), dict):
        product.specs = json.dumps(data["specs"])

    db.session.commit()
    return jsonify({"product": product.to_dict()}), 200


@seller_bp.delete("/products/<int:product_id>")
@require_approved_seller
def delete_product(product_id: int):
    product = Product.query.filter_by(id=product_id, seller_id=g.current_seller.id).first()
    if not product:
        return jsonify({"error": "Product not found in your storefront."}), 404

    has_orders = OrderItem.query.filter_by(product_id=product.id).first() is not None
    if has_orders:
        # Preserve historical order snapshots by archiving instead of violating FK integrity
        product.is_active = False
        product.stock = 0
        db.session.commit()
        return jsonify({"archived": True, "message": "Product archived because it has existing customer orders."}), 200

    db.session.delete(product)
    db.session.commit()
    return jsonify({"deleted": True}), 200


@seller_bp.get("/orders")
@require_role("seller")
def list_seller_orders():
    seller = g.current_user.seller_profile
    if not seller:
        return jsonify({"error": "Seller profile not found."}), 404
    orders = Order.query.filter_by(seller_id=seller.id).order_by(Order.created_at.desc()).all()
    return jsonify({"orders": [o.to_dict() for o in orders]}), 200


@seller_bp.patch("/orders/<int:order_id>/status")
@require_approved_seller
def update_seller_order_status(order_id: int):
    order = Order.query.filter_by(id=order_id, seller_id=g.current_seller.id).first()
    if not order:
        return jsonify({"error": "Order not found in your storefront."}), 404

    data = request.get_json(silent=True) or {}
    new_status = (data.get("status") or "").strip().lower()
    tracking_number = (data.get("tracking_number") or "").strip()

    if new_status not in ALLOWED_STATUS_TRANSITIONS:
        return jsonify({"error": f"Invalid order status '{new_status}'."}), 400

    if order.status == "cancelled" and new_status != "cancelled":
        return jsonify({"error": "Cancelled orders cannot be reopened."}), 400

    if new_status == "cancelled" and order.status != "cancelled":
        for item in order.items:
            if item.product:
                item.product.stock += item.quantity
        if order.payment:
            order.payment.status = "refunded"

    order.status = new_status
    if tracking_number:
        order.tracking_number = tracking_number
    elif new_status == "shipped" and not order.tracking_number:
        order.tracking_number = f"TRK-{uuid.uuid4().hex[:10].upper()}"

    db.session.commit()
    return jsonify({"order": order.to_dict()}), 200
