import re
from flask import Blueprint, request, jsonify, g
from ..extensions import db
from ..models import User, Seller, Cart
from ..auth import hash_password, verify_password, create_access_token, require_auth

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug or "store"


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    role = (data.get("role") or "customer").strip().lower()
    phone = (data.get("phone") or "").strip()

    if not name or len(name) < 2:
        return jsonify({"error": "Full name must be at least 2 characters."}), 400
    if not email or "@" not in email or "." not in email.split("@")[-1]:
        return jsonify({"error": "Please provide a valid email address."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters long."}), 400
    if role not in ("customer", "seller"):
        return jsonify({"error": "Registration role must be either 'customer' or 'seller'."}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 409

    store_name = (data.get("store_name") or "").strip()
    store_description = (data.get("store_description") or "").strip()
    store_location = (data.get("store_location") or "United States").strip()

    if role == "seller" and len(store_name) < 2:
        return jsonify({"error": "Store name is required for seller registration."}), 400

    user = User(
        name=name,
        email=email,
        password_hash=hash_password(password),
        role=role,
        phone=phone,
        is_active=True,
    )
    db.session.add(user)
    db.session.flush()

    db.session.add(Cart(user_id=user.id))

    if role == "seller":
        base_slug = _slugify(store_name)
        slug = base_slug
        counter = 1
        while Seller.query.filter_by(slug=slug).first():
            counter += 1
            slug = f"{base_slug}-{counter}"

        seller = Seller(
            user_id=user.id,
            store_name=store_name,
            slug=slug,
            description=store_description or f"Curated storefront by {store_name}.",
            business_email=email,
            location=store_location,
            status="pending",
        )
        db.session.add(seller)

    db.session.commit()
    token = create_access_token(user)
    return jsonify({"token": token, "user": user.to_dict()}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not verify_password(user.password_hash, password):
        return jsonify({"error": "Invalid email or password."}), 401

    if not user.is_active:
        return jsonify({"error": "This account has been suspended. Please contact platform support."}), 403

    token = create_access_token(user)
    return jsonify({"token": token, "user": user.to_dict()}), 200


@auth_bp.get("/me")
@require_auth
def me():
    return jsonify({"user": g.current_user.to_dict()}), 200


@auth_bp.put("/profile")
@require_auth
def update_profile():
    data = request.get_json(silent=True) or {}
    user = g.current_user

    name = (data.get("name") or "").strip()
    phone = (data.get("phone") or "").strip()
    if name:
        if len(name) < 2:
            return jsonify({"error": "Name must be at least 2 characters."}), 400
        user.name = name
    if "phone" in data:
        user.phone = phone

    new_password = data.get("new_password") or ""
    if new_password:
        current_password = data.get("current_password") or ""
        if not verify_password(user.password_hash, current_password):
            return jsonify({"error": "Current password is incorrect."}), 400
        if len(new_password) < 6:
            return jsonify({"error": "New password must be at least 6 characters."}), 400
        user.password_hash = hash_password(new_password)

    if user.role == "seller" and user.seller_profile:
        if "store_description" in data:
            user.seller_profile.description = (data.get("store_description") or "").strip()
        if "store_location" in data:
            user.seller_profile.location = (data.get("store_location") or "").strip() or "United States"

    db.session.commit()
    return jsonify({"user": user.to_dict()}), 200
