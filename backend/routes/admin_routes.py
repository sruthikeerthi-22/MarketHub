import re
from collections import defaultdict
from flask import Blueprint, request, jsonify, g
from ..extensions import db
from ..models import User, Seller, Category, Product, Order, OrderItem, Review
from ..auth import require_role

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug or "category"


@admin_bp.get("/analytics")
@require_role("admin")
def platform_analytics():
    users = User.query.all()
    sellers = Seller.query.all()
    products = Product.query.all()
    orders = Order.query.order_by(Order.created_at.desc()).all()
    reviews = Review.query.all()

    valid_orders = [o for o in orders if o.status != "cancelled"]
    total_gmv = round(sum(float(o.total_amount) for o in valid_orders), 2)
    platform_commission = round(total_gmv * 0.10, 2)

    status_counts = defaultdict(int)
    for o in orders:
        status_counts[o.status] += 1

    category_revenue = defaultdict(float)
    seller_revenue = defaultdict(lambda: {"seller_id": 0, "store_name": "", "orders": 0, "revenue": 0.0})
    for o in valid_orders:
        s_entry = seller_revenue[o.seller_id]
        s_entry["seller_id"] = o.seller_id
        s_entry["store_name"] = o.seller.store_name if o.seller else f"Seller #{o.seller_id}"
        s_entry["orders"] += 1
        s_entry["revenue"] = round(s_entry["revenue"] + float(o.total_amount), 2)
        for item in o.items:
            cat_name = item.product.category.name if (item.product and item.product.category) else "Other"
            category_revenue[cat_name] = round(category_revenue[cat_name] + float(item.line_total), 2)

    category_breakdown = [
        {"category": k, "revenue": v}
        for k, v in sorted(category_revenue.items(), key=lambda kv: kv[1], reverse=True)
    ]
    top_sellers = sorted(seller_revenue.values(), key=lambda x: x["revenue"], reverse=True)

    return jsonify({
        "kpis": {
            "total_gmv": total_gmv,
            "platform_commission": platform_commission,
            "total_orders": len(orders),
            "active_products": sum(1 for p in products if p.is_active),
            "total_customers": sum(1 for u in users if u.role == "customer"),
            "approved_sellers": sum(1 for s in sellers if s.status == "approved"),
            "pending_sellers": sum(1 for s in sellers if s.status == "pending"),
            "total_reviews": len(reviews),
        },
        "orders_by_status": dict(status_counts),
        "category_breakdown": category_breakdown,
        "top_sellers": top_sellers,
        "recent_orders": [o.to_dict() for o in orders[:8]],
    }), 200


@admin_bp.get("/sellers")
@require_role("admin")
def admin_list_sellers():
    status_filter = (request.args.get("status") or "").strip().lower()
    query = Seller.query
    if status_filter in ("pending", "approved", "rejected"):
        query = query.filter_by(status=status_filter)
    sellers = query.order_by(Seller.created_at.desc()).all()
    return jsonify({"sellers": [s.to_dict() for s in sellers]}), 200


@admin_bp.patch("/sellers/<int:seller_id>/approve")
@require_role("admin")
def approve_seller(seller_id: int):
    seller = Seller.query.get(seller_id)
    if not seller:
        return jsonify({"error": "Seller not found."}), 404
    seller.status = "approved"
    seller.rejection_reason = None
    db.session.commit()
    return jsonify({"seller": seller.to_dict()}), 200


@admin_bp.patch("/sellers/<int:seller_id>/reject")
@require_role("admin")
def reject_seller(seller_id: int):
    seller = Seller.query.get(seller_id)
    if not seller:
        return jsonify({"error": "Seller not found."}), 404
    data = request.get_json(silent=True) or {}
    seller.status = "rejected"
    seller.rejection_reason = (data.get("reason") or "Application did not meet marketplace verification criteria.").strip()
    db.session.commit()
    return jsonify({"seller": seller.to_dict()}), 200


@admin_bp.get("/users")
@require_role("admin")
def admin_list_users():
    users = User.query.order_by(User.created_at.desc()).all()
    return jsonify({"users": [u.to_dict() for u in users]}), 200


@admin_bp.patch("/users/<int:user_id>/toggle-active")
@require_role("admin")
def toggle_user_active(user_id: int):
    user = User.query.get(user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404
    if user.id == g.current_user.id:
        return jsonify({"error": "You cannot deactivate your own admin account."}), 400
    user.is_active = not user.is_active
    db.session.commit()
    return jsonify({"user": user.to_dict()}), 200


@admin_bp.get("/categories")
@require_role("admin")
def admin_list_categories():
    categories = Category.query.order_by(Category.name.asc()).all()
    return jsonify({"categories": [c.to_dict() for c in categories]}), 200


@admin_bp.post("/categories")
@require_role("admin")
def create_category():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    description = (data.get("description") or "").strip()
    if len(name) < 2:
        return jsonify({"error": "Category name must be at least 2 characters."}), 400
    if Category.query.filter(Category.name.ilike(name)).first():
        return jsonify({"error": "Category already exists."}), 409

    base_slug = _slugify(name)
    slug = base_slug
    counter = 1
    while Category.query.filter_by(slug=slug).first():
        counter += 1
        slug = f"{base_slug}-{counter}"

    cat = Category(name=name, slug=slug, description=description)
    db.session.add(cat)
    db.session.commit()
    return jsonify({"category": cat.to_dict()}), 201


@admin_bp.put("/categories/<int:category_id>")
@require_role("admin")
def update_category(category_id: int):
    cat = Category.query.get(category_id)
    if not cat:
        return jsonify({"error": "Category not found."}), 404
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    if name:
        cat.name = name
    if "description" in data:
        cat.description = (data.get("description") or "").strip()
    db.session.commit()
    return jsonify({"category": cat.to_dict()}), 200


@admin_bp.delete("/categories/<int:category_id>")
@require_role("admin")
def delete_category(category_id: int):
    cat = Category.query.get(category_id)
    if not cat:
        return jsonify({"error": "Category not found."}), 404
    if Product.query.filter_by(category_id=cat.id).count() > 0:
        return jsonify({"error": "Cannot delete a category that still contains products."}), 400
    db.session.delete(cat)
    db.session.commit()
    return jsonify({"deleted": True}), 200


@admin_bp.get("/products")
@require_role("admin")
def admin_list_products():
    products = Product.query.order_by(Product.created_at.desc()).all()
    return jsonify({"products": [p.to_dict() for p in products]}), 200


@admin_bp.patch("/products/<int:product_id>/toggle")
@require_role("admin")
def admin_toggle_product(product_id: int):
    product = Product.query.get(product_id)
    if not product:
        return jsonify({"error": "Product not found."}), 404
    product.is_active = not product.is_active
    db.session.commit()
    return jsonify({"product": product.to_dict()}), 200


@admin_bp.patch("/products/<int:product_id>/featured")
@require_role("admin")
def admin_toggle_featured(product_id: int):
    product = Product.query.get(product_id)
    if not product:
        return jsonify({"error": "Product not found."}), 404
    product.featured = not product.featured
    db.session.commit()
    return jsonify({"product": product.to_dict()}), 200


@admin_bp.delete("/products/<int:product_id>")
@require_role("admin")
def admin_delete_product(product_id: int):
    product = Product.query.get(product_id)
    if not product:
        return jsonify({"error": "Product not found."}), 404
    if OrderItem.query.filter_by(product_id=product.id).first():
        product.is_active = False
        db.session.commit()
        return jsonify({"archived": True}), 200
    db.session.delete(product)
    db.session.commit()
    return jsonify({"deleted": True}), 200


@admin_bp.get("/orders")
@require_role("admin")
def admin_list_orders():
    orders = Order.query.order_by(Order.created_at.desc()).all()
    return jsonify({"orders": [o.to_dict() for o in orders]}), 200


@admin_bp.patch("/orders/<int:order_id>/status")
@require_role("admin")
def admin_update_order_status(order_id: int):
    order = Order.query.get(order_id)
    if not order:
        return jsonify({"error": "Order not found."}), 404
    data = request.get_json(silent=True) or {}
    new_status = (data.get("status") or "").strip().lower()
    if new_status not in ("pending", "confirmed", "processing", "shipped", "delivered", "cancelled"):
        return jsonify({"error": "Invalid order status."}), 400

    if new_status == "cancelled" and order.status != "cancelled":
        for item in order.items:
            if item.product:
                item.product.stock += item.quantity
        if order.payment:
            order.payment.status = "refunded"

    order.status = new_status
    if data.get("tracking_number"):
        order.tracking_number = data["tracking_number"].strip()
    db.session.commit()
    return jsonify({"order": order.to_dict()}), 200


@admin_bp.get("/reviews")
@require_role("admin")
def admin_list_reviews():
    reviews = Review.query.order_by(Review.created_at.desc()).all()
    return jsonify({"reviews": [r.to_dict() for r in reviews]}), 200


@admin_bp.patch("/reviews/<int:review_id>/toggle")
@require_role("admin")
def admin_toggle_review(review_id: int):
    review = Review.query.get(review_id)
    if not review:
        return jsonify({"error": "Review not found."}), 404
    review.is_approved = not review.is_approved
    if review.product:
        review.product.recalculate_rating()
    db.session.commit()
    return jsonify({"review": review.to_dict()}), 200


@admin_bp.delete("/reviews/<int:review_id>")
@require_role("admin")
def admin_delete_review(review_id: int):
    review = Review.query.get(review_id)
    if not review:
        return jsonify({"error": "Review not found."}), 404
    product = review.product
    db.session.delete(review)
    db.session.flush()
    if product:
        product.recalculate_rating()
    db.session.commit()
    return jsonify({"deleted": True}), 200
