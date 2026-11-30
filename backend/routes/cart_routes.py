from flask import Blueprint, request, jsonify, g
from ..extensions import db
from ..models import Cart, CartItem, Product
from ..auth import require_auth

cart_bp = Blueprint("cart", __name__, url_prefix="/api/cart")


def _get_or_create_cart(user_id: int) -> Cart:
    cart = Cart.query.filter_by(user_id=user_id).first()
    if not cart:
        cart = Cart(user_id=user_id)
        db.session.add(cart)
        db.session.flush()
    return cart


def _serialize_cart(cart: Cart) -> dict:
    valid_items = [item for item in cart.items if item.product and item.product.is_active]
    seller_groups_map = {}
    item_count = 0
    subtotal = 0.0

    for item in valid_items:
        p = item.product
        line_total = round(float(p.price) * item.quantity, 2)
        subtotal += line_total
        item_count += item.quantity

        sid = p.seller_id
        if sid not in seller_groups_map:
            seller_groups_map[sid] = {
                "seller_id": sid,
                "seller_name": p.seller.store_name if p.seller else "Independent Seller",
                "items": [],
                "subtotal": 0.0,
                "shipping_fee": 0.0,
            }
        seller_groups_map[sid]["items"].append(item.to_dict())
        seller_groups_map[sid]["subtotal"] = round(seller_groups_map[sid]["subtotal"] + line_total, 2)

    total_shipping = 0.0
    seller_groups = []
    for grp in seller_groups_map.values():
        shipping = 0.0 if grp["subtotal"] >= 150.0 else 9.95
        grp["shipping_fee"] = round(shipping, 2)
        total_shipping += shipping
        seller_groups.append(grp)

    tax_amount = round(subtotal * 0.08, 2)
    grand_total = round(subtotal + total_shipping + tax_amount, 2)

    return {
        "id": cart.id,
        "item_count": item_count,
        "items": [item.to_dict() for item in valid_items],
        "seller_groups": seller_groups,
        "seller_count": len(seller_groups),
        "subtotal": round(subtotal, 2),
        "shipping_total": round(total_shipping, 2),
        "tax_total": tax_amount,
        "grand_total": grand_total,
    }


@cart_bp.get("")
@require_auth
def get_cart():
    cart = _get_or_create_cart(g.current_user.id)
    db.session.commit()
    return jsonify({"cart": _serialize_cart(cart)}), 200


@cart_bp.post("/items")
@require_auth
def add_to_cart():
    data = request.get_json(silent=True) or {}
    product_id = data.get("product_id")
    quantity = data.get("quantity", 1)

    try:
        product_id = int(product_id)
        quantity = int(quantity)
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid product or quantity."}), 400

    if quantity < 1:
        return jsonify({"error": "Quantity must be at least 1."}), 400

    product = Product.query.get(product_id)
    if not product or not product.is_active or not product.seller or product.seller.status != "approved":
        return jsonify({"error": "Product is not available."}), 404

    if product.stock <= 0:
        return jsonify({"error": "This product is currently out of stock."}), 400

    cart = _get_or_create_cart(g.current_user.id)
    existing = CartItem.query.filter_by(cart_id=cart.id, product_id=product.id).first()
    new_qty = (existing.quantity + quantity) if existing else quantity

    if new_qty > product.stock:
        return jsonify({"error": f"Only {product.stock} unit(s) available in stock."}), 400

    if existing:
        existing.quantity = new_qty
    else:
        db.session.add(CartItem(cart_id=cart.id, product_id=product.id, quantity=quantity))

    db.session.commit()
    return jsonify({"cart": _serialize_cart(cart)}), 200


@cart_bp.put("/items/<int:item_id>")
@require_auth
def update_cart_item(item_id: int):
    cart = _get_or_create_cart(g.current_user.id)
    item = CartItem.query.filter_by(id=item_id, cart_id=cart.id).first()
    if not item:
        return jsonify({"error": "Cart item not found."}), 404

    data = request.get_json(silent=True) or {}
    try:
        quantity = int(data.get("quantity", 1))
    except (TypeError, ValueError):
        return jsonify({"error": "Quantity must be an integer."}), 400

    if quantity <= 0:
        db.session.delete(item)
        db.session.commit()
        return jsonify({"cart": _serialize_cart(cart)}), 200

    if item.product and quantity > item.product.stock:
        return jsonify({"error": f"Only {item.product.stock} unit(s) available in stock."}), 400

    item.quantity = quantity
    db.session.commit()
    return jsonify({"cart": _serialize_cart(cart)}), 200


@cart_bp.delete("/items/<int:item_id>")
@require_auth
def remove_cart_item(item_id: int):
    cart = _get_or_create_cart(g.current_user.id)
    item = CartItem.query.filter_by(id=item_id, cart_id=cart.id).first()
    if not item:
        return jsonify({"error": "Cart item not found."}), 404

    db.session.delete(item)
    db.session.commit()
    return jsonify({"cart": _serialize_cart(cart)}), 200


@cart_bp.delete("")
@require_auth
def clear_cart():
    cart = _get_or_create_cart(g.current_user.id)
    CartItem.query.filter_by(cart_id=cart.id).delete()
    db.session.commit()
    return jsonify({"cart": _serialize_cart(cart)}), 200
