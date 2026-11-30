import json
import uuid
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify, g
from ..extensions import db
from ..models import Cart, CartItem, Address, Order, OrderItem, Payment
from ..auth import require_auth

order_bp = Blueprint("orders", __name__, url_prefix="/api")


def _generate_order_number(seller_id: int) -> str:
    stamp = datetime.now(timezone.utc).strftime("%y%m%d")
    suffix = uuid.uuid4().hex[:5].upper()
    return f"MH-{stamp}-{seller_id}-{suffix}"


@order_bp.post("/checkout")
@require_auth
def checkout():
    data = request.get_json(silent=True) or {}
    cart = Cart.query.filter_by(user_id=g.current_user.id).first()
    if not cart or not cart.items:
        return jsonify({"error": "Your shopping cart is empty."}), 400

    # Resolve shipping address
    address_id = data.get("address_id")
    shipping_snapshot = None

    if address_id:
        addr = Address.query.filter_by(id=address_id, user_id=g.current_user.id).first()
        if not addr:
            return jsonify({"error": "Selected shipping address was not found."}), 404
        shipping_snapshot = addr.to_dict()
    else:
        addr_payload = data.get("shipping_address") or {}
        required = ["full_name", "phone", "line1", "city", "state", "postal_code"]
        for field in required:
            if not (addr_payload.get(field) or "").strip():
                return jsonify({"error": f"Shipping address field '{field}' is required."}), 400
        shipping_snapshot = {
            "label": (addr_payload.get("label") or "Shipping").strip(),
            "full_name": addr_payload["full_name"].strip(),
            "phone": addr_payload["phone"].strip(),
            "line1": addr_payload["line1"].strip(),
            "line2": (addr_payload.get("line2") or "").strip(),
            "city": addr_payload["city"].strip(),
            "state": addr_payload["state"].strip(),
            "postal_code": addr_payload["postal_code"].strip(),
            "country": (addr_payload.get("country") or "United States").strip(),
        }
        if data.get("save_address"):
            has_any = Address.query.filter_by(user_id=g.current_user.id).count() > 0
            db.session.add(
                Address(
                    user_id=g.current_user.id,
                    label=shipping_snapshot["label"],
                    full_name=shipping_snapshot["full_name"],
                    phone=shipping_snapshot["phone"],
                    line1=shipping_snapshot["line1"],
                    line2=shipping_snapshot["line2"],
                    city=shipping_snapshot["city"],
                    state=shipping_snapshot["state"],
                    postal_code=shipping_snapshot["postal_code"],
                    country=shipping_snapshot["country"],
                    is_default=not has_any,
                )
            )

    # Validate stock and group cart items by seller
    seller_buckets = {}
    for item in cart.items:
        p = item.product
        if not p or not p.is_active or not p.seller or p.seller.status != "approved":
            return jsonify({"error": f"Product '{p.title if p else item.product_id}' is no longer available."}), 400
        if item.quantity > p.stock:
            return jsonify({
                "error": f"Insufficient stock for '{p.title}'. Only {p.stock} unit(s) remaining."
            }), 400
        seller_buckets.setdefault(p.seller_id, []).append(item)

    # Simulated payment verification
    payment_method = (data.get("payment_method") or "card").strip().lower()
    if payment_method not in ("card", "wallet", "bank_transfer"):
        payment_method = "card"

    raw_card = "".join(ch for ch in str(data.get("card_number") or "") if ch.isdigit())
    card_last4 = raw_card[-4:] if len(raw_card) >= 4 else ("4242" if payment_method == "card" else "")
    simulate_outcome = (data.get("simulate_outcome") or "success").strip().lower()
    notes = (data.get("notes") or "").strip()[:400]

    checkout_group_id = f"CHK-{uuid.uuid4().hex[:10].upper()}"
    tx_ref = f"SIM-TX-{uuid.uuid4().hex[:12].upper()}"

    # Compute grand total across all seller buckets for payment simulation record
    grand_total = 0.0
    bucket_financials = {}
    for sid, items in seller_buckets.items():
        subtotal = round(sum(float(i.product.price) * i.quantity for i in items), 2)
        shipping_fee = 0.0 if subtotal >= 150.0 else 9.95
        tax_amount = round(subtotal * 0.08, 2)
        total = round(subtotal + shipping_fee + tax_amount, 2)
        grand_total = round(grand_total + total, 2)
        bucket_financials[sid] = (subtotal, shipping_fee, tax_amount, total)

    if simulate_outcome == "failure" or raw_card.endswith("0002"):
        failed_payment = Payment(
            checkout_group_id=checkout_group_id,
            order_id=None,
            customer_id=g.current_user.id,
            amount=grand_total,
            currency="USD",
            method=payment_method,
            card_last4=card_last4,
            status="failed",
            transaction_ref=tx_ref,
            failure_reason="Simulated payment decline: card issuer declined the authorization request.",
        )
        db.session.add(failed_payment)
        db.session.commit()
        return jsonify({
            "error": "Payment was declined by the simulated gateway. Please check your payment method or switch simulation mode to Success and retry.",
            "payment": failed_payment.to_dict(),
        }), 402

    # Payment succeeded: create one independent Order record per seller
    created_orders = []
    address_json = json.dumps(shipping_snapshot)

    for sid, items in seller_buckets.items():
        subtotal, shipping_fee, tax_amount, total = bucket_financials[sid]
        order = Order(
            order_number=_generate_order_number(sid),
            checkout_group_id=checkout_group_id,
            customer_id=g.current_user.id,
            seller_id=sid,
            shipping_address_json=address_json,
            status="confirmed",
            subtotal=subtotal,
            shipping_fee=shipping_fee,
            tax_amount=tax_amount,
            total_amount=total,
            tracking_number="",
            notes=notes,
        )
        db.session.add(order)
        db.session.flush()

        for item in items:
            p = item.product
            line_total = round(float(p.price) * item.quantity, 2)
            db.session.add(
                OrderItem(
                    order_id=order.id,
                    product_id=p.id,
                    product_title=p.title,
                    product_image=p.image_url,
                    unit_price=round(float(p.price), 2),
                    quantity=item.quantity,
                    line_total=line_total,
                )
            )
            p.stock = max(0, p.stock - item.quantity)

        db.session.add(
            Payment(
                checkout_group_id=checkout_group_id,
                order_id=order.id,
                customer_id=g.current_user.id,
                amount=total,
                currency="USD",
                method=payment_method,
                card_last4=card_last4,
                status="succeeded",
                transaction_ref=f"{tx_ref}-S{sid}",
            )
        )
        created_orders.append(order)

    # Clear cart after successful checkout
    CartItem.query.filter_by(cart_id=cart.id).delete()
    db.session.commit()

    return jsonify({
        "checkout_group_id": checkout_group_id,
        "total_charged": grand_total,
        "seller_order_count": len(created_orders),
        "orders": [o.to_dict() for o in created_orders],
    }), 201


@order_bp.get("/orders")
@require_auth
def list_customer_orders():
    orders = (
        Order.query.filter_by(customer_id=g.current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return jsonify({"orders": [o.to_dict() for o in orders]}), 200


@order_bp.get("/orders/<int:order_id>")
@require_auth
def get_customer_order(order_id: int):
    order = Order.query.filter_by(id=order_id, customer_id=g.current_user.id).first()
    if not order:
        return jsonify({"error": "Order not found."}), 404
    return jsonify({"order": order.to_dict()}), 200


@order_bp.post("/orders/<int:order_id>/cancel")
@require_auth
def cancel_customer_order(order_id: int):
    order = Order.query.filter_by(id=order_id, customer_id=g.current_user.id).first()
    if not order:
        return jsonify({"error": "Order not found."}), 404
    if order.status not in ("pending", "confirmed"):
        return jsonify({"error": f"Cannot cancel an order that is already '{order.status}'."}), 400

    order.status = "cancelled"
    for item in order.items:
        if item.product:
            item.product.stock += item.quantity
    if order.payment:
        order.payment.status = "refunded"

    db.session.commit()
    return jsonify({"order": order.to_dict()}), 200
