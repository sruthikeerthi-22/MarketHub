from flask import Blueprint, request, jsonify, g
from sqlalchemy import or_
from ..extensions import db
from ..models import Category, Product, Seller, Review
from ..auth import require_auth

catalog_bp = Blueprint("catalog", __name__, url_prefix="/api")


@catalog_bp.get("/categories")
def list_categories():
    categories = Category.query.order_by(Category.name.asc()).all()
    return jsonify({"categories": [c.to_dict() for c in categories]}), 200


@catalog_bp.get("/sellers")
def list_sellers():
    sellers = Seller.query.filter_by(status="approved").order_by(Seller.store_name.asc()).all()
    return jsonify({"sellers": [s.to_dict(include_user=False) for s in sellers]}), 200


@catalog_bp.get("/sellers/<int:seller_id>")
def get_seller_storefront(seller_id: int):
    seller = Seller.query.filter_by(id=seller_id, status="approved").first()
    if not seller:
        return jsonify({"error": "Storefront not found."}), 404
    products = (
        Product.query.filter_by(seller_id=seller.id, is_active=True)
        .order_by(Product.featured.desc(), Product.created_at.desc())
        .all()
    )
    return jsonify({
        "seller": seller.to_dict(include_user=False),
        "products": [p.to_dict() for p in products],
    }), 200


@catalog_bp.get("/products")
def list_products():
    q = (request.args.get("q") or "").strip()
    category_param = (request.args.get("category") or "").strip()
    seller_id = request.args.get("seller_id", type=int)
    min_price = request.args.get("min_price", type=float)
    max_price = request.args.get("max_price", type=float)
    min_rating = request.args.get("min_rating", type=float)
    in_stock = (request.args.get("in_stock") or "").lower() == "true"
    featured_only = (request.args.get("featured") or "").lower() == "true"
    sort = (request.args.get("sort") or "featured").strip()
    page = max(1, request.args.get("page", default=1, type=int))
    per_page = min(60, max(1, request.args.get("per_page", default=24, type=int)))

    query = Product.query.join(Seller).join(Category).filter(
        Product.is_active.is_(True),
        Seller.status == "approved",
    )

    if q:
        pattern = f"%{q}%"
        query = query.filter(
            or_(
                Product.title.ilike(pattern),
                Product.description.ilike(pattern),
                Product.sku.ilike(pattern),
                Seller.store_name.ilike(pattern),
                Category.name.ilike(pattern),
            )
        )

    if category_param and category_param != "all":
        if category_param.isdigit():
            query = query.filter(Product.category_id == int(category_param))
        else:
            query = query.filter(Category.slug == category_param)

    if seller_id:
        query = query.filter(Product.seller_id == seller_id)

    if min_price is not None:
        query = query.filter(Product.price >= min_price)
    if max_price is not None:
        query = query.filter(Product.price <= max_price)
    if min_rating is not None and min_rating > 0:
        query = query.filter(Product.rating_avg >= min_rating)
    if in_stock:
        query = query.filter(Product.stock > 0)
    if featured_only:
        query = query.filter(Product.featured.is_(True))

    if sort == "price_asc":
        query = query.order_by(Product.price.asc())
    elif sort == "price_desc":
        query = query.order_by(Product.price.desc())
    elif sort == "rating":
        query = query.order_by(Product.rating_avg.desc(), Product.review_count.desc())
    elif sort == "newest":
        query = query.order_by(Product.created_at.desc())
    else:
        query = query.order_by(Product.featured.desc(), Product.rating_avg.desc(), Product.id.asc())

    total = query.count()
    items = query.offset((page - 1) * per_page).limit(per_page).all()

    return jsonify({
        "products": [p.to_dict() for p in items],
        "pagination": {
            "page": page,
            "per_page": per_page,
            "total": total,
            "pages": (total + per_page - 1) // per_page,
        },
    }), 200


@catalog_bp.get("/products/<int:product_id>")
def get_product(product_id: int):
    product = Product.query.get(product_id)
    if not product or not product.is_active or not product.seller or product.seller.status != "approved":
        return jsonify({"error": "Product not found."}), 404

    related = (
        Product.query.join(Seller)
        .filter(
            Product.category_id == product.category_id,
            Product.id != product.id,
            Product.is_active.is_(True),
            Seller.status == "approved",
        )
        .limit(4)
        .all()
    )

    return jsonify({
        "product": product.to_dict(include_details=True),
        "seller": product.seller.to_dict(include_user=False),
        "related_products": [r.to_dict() for r in related],
    }), 200


@catalog_bp.post("/products/<int:product_id>/reviews")
@require_auth
def create_review(product_id: int):
    product = Product.query.get(product_id)
    if not product or not product.is_active:
        return jsonify({"error": "Product not found."}), 404

    data = request.get_json(silent=True) or {}
    rating = data.get("rating")
    title = (data.get("title") or "").strip()
    comment = (data.get("comment") or "").strip()

    try:
        rating_int = int(rating)
    except (TypeError, ValueError):
        return jsonify({"error": "Rating must be an integer between 1 and 5."}), 400

    if rating_int < 1 or rating_int > 5:
        return jsonify({"error": "Rating must be between 1 and 5."}), 400
    if len(title) < 2:
        return jsonify({"error": "Review headline must be at least 2 characters."}), 400
    if len(comment) < 5:
        return jsonify({"error": "Review comment must be at least 5 characters."}), 400

    existing = Review.query.filter_by(product_id=product.id, user_id=g.current_user.id).first()
    if existing:
        existing.rating = rating_int
        existing.title = title
        existing.comment = comment
        existing.is_approved = True
        review = existing
    else:
        review = Review(
            product_id=product.id,
            user_id=g.current_user.id,
            rating=rating_int,
            title=title,
            comment=comment,
            is_approved=True,
        )
        db.session.add(review)

    db.session.flush()
    product.recalculate_rating()
    db.session.commit()

    return jsonify({
        "review": review.to_dict(),
        "rating_avg": product.rating_avg,
        "review_count": product.review_count,
    }), 201
