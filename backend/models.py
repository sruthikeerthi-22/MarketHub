import json
from datetime import datetime, timezone
from .extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(180), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="customer")  # customer | seller | admin
    phone = db.Column(db.String(40), nullable=True)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    seller_profile = db.relationship("Seller", back_populates="user", uselist=False, cascade="all, delete-orphan")
    cart = db.relationship("Cart", back_populates="user", uselist=False, cascade="all, delete-orphan")
    addresses = db.relationship("Address", back_populates="user", cascade="all, delete-orphan")
    orders = db.relationship("Order", back_populates="customer", foreign_keys="Order.customer_id")
    reviews = db.relationship("Review", back_populates="user", cascade="all, delete-orphan")

    def to_dict(self, include_seller=True):
        data = {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "phone": self.phone or "",
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_seller and self.seller_profile:
            data["seller"] = self.seller_profile.to_dict(include_user=False)
        return data


class Seller(db.Model):
    __tablename__ = "sellers"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), unique=True, nullable=False)
    store_name = db.Column(db.String(140), nullable=False)
    slug = db.Column(db.String(160), unique=True, nullable=False, index=True)
    description = db.Column(db.Text, nullable=False, default="")
    business_email = db.Column(db.String(180), nullable=False)
    location = db.Column(db.String(120), nullable=False, default="United States")
    status = db.Column(db.String(20), nullable=False, default="pending")  # pending | approved | rejected
    rejection_reason = db.Column(db.String(300), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    user = db.relationship("User", back_populates="seller_profile")
    products = db.relationship("Product", back_populates="seller", cascade="all, delete-orphan")
    orders = db.relationship("Order", back_populates="seller")

    def to_dict(self, include_user=True):
        active_products = [p for p in self.products if p.is_active]
        ratings = [p.rating_avg for p in active_products if p.review_count > 0]
        avg_rating = round(sum(ratings) / len(ratings), 2) if ratings else 0.0
        data = {
            "id": self.id,
            "user_id": self.user_id,
            "store_name": self.store_name,
            "slug": self.slug,
            "description": self.description,
            "business_email": self.business_email,
            "location": self.location,
            "status": self.status,
            "rejection_reason": self.rejection_reason,
            "product_count": len(active_products),
            "rating": avg_rating,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_user and self.user:
            data["owner_name"] = self.user.name
            data["owner_email"] = self.user.email
            data["owner_active"] = self.user.is_active
        return data


class Category(db.Model):
    __tablename__ = "categories"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), unique=True, nullable=False)
    slug = db.Column(db.String(120), unique=True, nullable=False, index=True)
    description = db.Column(db.String(300), nullable=False, default="")
    image_url = db.Column(db.String(500), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    products = db.relationship("Product", back_populates="category")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "slug": self.slug,
            "description": self.description,
            "image_url": self.image_url or "",
            "product_count": sum(1 for p in self.products if p.is_active and p.seller and p.seller.status == "approved"),
        }


class Product(db.Model):
    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True)
    seller_id = db.Column(db.Integer, db.ForeignKey("sellers.id"), nullable=False, index=True)
    category_id = db.Column(db.Integer, db.ForeignKey("categories.id"), nullable=False, index=True)
    title = db.Column(db.String(200), nullable=False)
    slug = db.Column(db.String(220), unique=True, nullable=False, index=True)
    description = db.Column(db.Text, nullable=False)
    specs = db.Column(db.Text, nullable=True, default="{}")
    price = db.Column(db.Float, nullable=False)
    compare_at_price = db.Column(db.Float, nullable=True)
    stock = db.Column(db.Integer, nullable=False, default=0)
    sku = db.Column(db.String(80), nullable=False)
    image_url = db.Column(db.String(500), nullable=False)
    gallery_urls = db.Column(db.Text, nullable=False, default="[]")
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    featured = db.Column(db.Boolean, nullable=False, default=False)
    rating_avg = db.Column(db.Float, nullable=False, default=0.0)
    review_count = db.Column(db.Integer, nullable=False, default=0)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    seller = db.relationship("Seller", back_populates="products")
    category = db.relationship("Category", back_populates="products")
    reviews = db.relationship("Review", back_populates="product", cascade="all, delete-orphan")
    cart_items = db.relationship("CartItem", back_populates="product", cascade="all, delete-orphan")

    def recalculate_rating(self):
        approved = [r.rating for r in self.reviews if r.is_approved]
        self.review_count = len(approved)
        self.rating_avg = round(sum(approved) / len(approved), 2) if approved else 0.0

    def to_dict(self, include_details=False):
        try:
            gallery = json.loads(self.gallery_urls or "[]")
        except Exception:
            gallery = []
        try:
            specs_data = json.loads(self.specs or "{}")
        except Exception:
            specs_data = {}

        data = {
            "id": self.id,
            "seller_id": self.seller_id,
            "seller_name": self.seller.store_name if self.seller else "",
            "seller_slug": self.seller.slug if self.seller else "",
            "seller_status": self.seller.status if self.seller else "",
            "category_id": self.category_id,
            "category_name": self.category.name if self.category else "",
            "category_slug": self.category.slug if self.category else "",
            "title": self.title,
            "slug": self.slug,
            "description": self.description,
            "price": round(float(self.price), 2),
            "compare_at_price": round(float(self.compare_at_price), 2) if self.compare_at_price else None,
            "stock": self.stock,
            "sku": self.sku,
            "image_url": self.image_url,
            "gallery_urls": gallery if gallery else [self.image_url],
            "specs": specs_data,
            "is_active": self.is_active,
            "featured": self.featured,
            "rating_avg": round(float(self.rating_avg), 2),
            "review_count": self.review_count,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_details:
            approved_reviews = [r.to_dict() for r in sorted(self.reviews, key=lambda x: x.created_at, reverse=True) if r.is_approved]
            data["reviews"] = approved_reviews
        return data


class Cart(db.Model):
    __tablename__ = "carts"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), unique=True, nullable=False)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = db.relationship("User", back_populates="cart")
    items = db.relationship("CartItem", back_populates="cart", cascade="all, delete-orphan")


class CartItem(db.Model):
    __tablename__ = "cart_items"

    id = db.Column(db.Integer, primary_key=True)
    cart_id = db.Column(db.Integer, db.ForeignKey("carts.id"), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id"), nullable=False)
    quantity = db.Column(db.Integer, nullable=False, default=1)
    added_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    cart = db.relationship("Cart", back_populates="items")
    product = db.relationship("Product", back_populates="cart_items")

    def to_dict(self):
        p = self.product
        return {
            "id": self.id,
            "product_id": self.product_id,
            "quantity": self.quantity,
            "line_total": round(float(p.price) * self.quantity, 2) if p else 0.0,
            "product": p.to_dict() if p else None,
        }


class Address(db.Model):
    __tablename__ = "addresses"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    label = db.Column(db.String(60), nullable=False, default="Home")
    full_name = db.Column(db.String(120), nullable=False)
    phone = db.Column(db.String(40), nullable=False)
    line1 = db.Column(db.String(200), nullable=False)
    line2 = db.Column(db.String(200), nullable=True, default="")
    city = db.Column(db.String(100), nullable=False)
    state = db.Column(db.String(100), nullable=False)
    postal_code = db.Column(db.String(30), nullable=False)
    country = db.Column(db.String(80), nullable=False, default="United States")
    is_default = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    user = db.relationship("User", back_populates="addresses")

    def to_dict(self):
        return {
            "id": self.id,
            "label": self.label,
            "full_name": self.full_name,
            "phone": self.phone,
            "line1": self.line1,
            "line2": self.line2 or "",
            "city": self.city,
            "state": self.state,
            "postal_code": self.postal_code,
            "country": self.country,
            "is_default": self.is_default,
        }


class Order(db.Model):
    __tablename__ = "orders"

    id = db.Column(db.Integer, primary_key=True)
    order_number = db.Column(db.String(40), unique=True, nullable=False, index=True)
    checkout_group_id = db.Column(db.String(60), nullable=False, index=True)
    customer_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    seller_id = db.Column(db.Integer, db.ForeignKey("sellers.id"), nullable=False, index=True)
    shipping_address_json = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(30), nullable=False, default="confirmed")  # pending | confirmed | processing | shipped | delivered | cancelled
    subtotal = db.Column(db.Float, nullable=False)
    shipping_fee = db.Column(db.Float, nullable=False, default=0.0)
    tax_amount = db.Column(db.Float, nullable=False, default=0.0)
    total_amount = db.Column(db.Float, nullable=False)
    tracking_number = db.Column(db.String(80), nullable=True)
    notes = db.Column(db.String(400), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    customer = db.relationship("User", back_populates="orders", foreign_keys=[customer_id])
    seller = db.relationship("Seller", back_populates="orders")
    items = db.relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    payment = db.relationship("Payment", back_populates="order", uselist=False, cascade="all, delete-orphan")

    def to_dict(self):
        try:
            shipping_addr = json.loads(self.shipping_address_json or "{}")
        except Exception:
            shipping_addr = {}

        return {
            "id": self.id,
            "order_number": self.order_number,
            "checkout_group_id": self.checkout_group_id,
            "customer_id": self.customer_id,
            "customer_name": self.customer.name if self.customer else "",
            "customer_email": self.customer.email if self.customer else "",
            "seller_id": self.seller_id,
            "seller_name": self.seller.store_name if self.seller else "",
            "seller_slug": self.seller.slug if self.seller else "",
            "shipping_address": shipping_addr,
            "status": self.status,
            "subtotal": round(float(self.subtotal), 2),
            "shipping_fee": round(float(self.shipping_fee), 2),
            "tax_amount": round(float(self.tax_amount), 2),
            "total_amount": round(float(self.total_amount), 2),
            "tracking_number": self.tracking_number or "",
            "notes": self.notes or "",
            "items": [item.to_dict() for item in self.items],
            "payment": self.payment.to_dict() if self.payment else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class OrderItem(db.Model):
    __tablename__ = "order_items"

    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey("orders.id"), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id"), nullable=False)
    product_title = db.Column(db.String(200), nullable=False)
    product_image = db.Column(db.String(500), nullable=False)
    unit_price = db.Column(db.Float, nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    line_total = db.Column(db.Float, nullable=False)

    order = db.relationship("Order", back_populates="items")
    product = db.relationship("Product")

    def to_dict(self):
        return {
            "id": self.id,
            "product_id": self.product_id,
            "product_title": self.product_title,
            "product_image": self.product_image,
            "unit_price": round(float(self.unit_price), 2),
            "quantity": self.quantity,
            "line_total": round(float(self.line_total), 2),
        }


class Payment(db.Model):
    __tablename__ = "payments"

    id = db.Column(db.Integer, primary_key=True)
    checkout_group_id = db.Column(db.String(60), nullable=False, index=True)
    order_id = db.Column(db.Integer, db.ForeignKey("orders.id"), nullable=True)
    customer_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    currency = db.Column(db.String(10), nullable=False, default="USD")
    method = db.Column(db.String(40), nullable=False, default="card")
    card_last4 = db.Column(db.String(4), nullable=True)
    status = db.Column(db.String(30), nullable=False, default="succeeded")  # succeeded | failed | refunded
    transaction_ref = db.Column(db.String(80), nullable=False)
    failure_reason = db.Column(db.String(250), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    order = db.relationship("Order", back_populates="payment")

    def to_dict(self):
        return {
            "id": self.id,
            "checkout_group_id": self.checkout_group_id,
            "order_id": self.order_id,
            "amount": round(float(self.amount), 2),
            "currency": self.currency,
            "method": self.method,
            "card_last4": self.card_last4 or "",
            "status": self.status,
            "transaction_ref": self.transaction_ref,
            "failure_reason": self.failure_reason or "",
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Review(db.Model):
    __tablename__ = "reviews"

    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id"), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    rating = db.Column(db.Integer, nullable=False)
    title = db.Column(db.String(140), nullable=False)
    comment = db.Column(db.Text, nullable=False)
    is_approved = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    product = db.relationship("Product", back_populates="reviews")
    user = db.relationship("User", back_populates="reviews")

    def to_dict(self):
        return {
            "id": self.id,
            "product_id": self.product_id,
            "product_title": self.product.title if self.product else "",
            "user_id": self.user_id,
            "author_name": self.user.name if self.user else "Verified Buyer",
            "rating": self.rating,
            "title": self.title,
            "comment": self.comment,
            "is_approved": self.is_approved,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
