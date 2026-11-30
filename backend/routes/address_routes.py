from flask import Blueprint, request, jsonify, g
from ..extensions import db
from ..models import Address
from ..auth import require_auth

address_bp = Blueprint("addresses", __name__, url_prefix="/api/addresses")


@address_bp.get("")
@require_auth
def list_addresses():
    addresses = Address.query.filter_by(user_id=g.current_user.id).order_by(Address.is_default.desc(), Address.id.desc()).all()
    return jsonify({"addresses": [a.to_dict() for a in addresses]}), 200


@address_bp.post("")
@require_auth
def create_address():
    data = request.get_json(silent=True) or {}
    required = ["full_name", "phone", "line1", "city", "state", "postal_code"]
    for field in required:
        if not (data.get(field) or "").strip():
            return jsonify({"error": f"Field '{field}' is required."}), 400

    is_default = bool(data.get("is_default", False))
    if is_default or Address.query.filter_by(user_id=g.current_user.id).count() == 0:
        Address.query.filter_by(user_id=g.current_user.id).update({"is_default": False})
        is_default = True

    address = Address(
        user_id=g.current_user.id,
        label=(data.get("label") or "Home").strip(),
        full_name=data["full_name"].strip(),
        phone=data["phone"].strip(),
        line1=data["line1"].strip(),
        line2=(data.get("line2") or "").strip(),
        city=data["city"].strip(),
        state=data["state"].strip(),
        postal_code=data["postal_code"].strip(),
        country=(data.get("country") or "United States").strip(),
        is_default=is_default,
    )
    db.session.add(address)
    db.session.commit()
    return jsonify({"address": address.to_dict()}), 201


@address_bp.put("/<int:address_id>")
@require_auth
def update_address(address_id: int):
    address = Address.query.filter_by(id=address_id, user_id=g.current_user.id).first()
    if not address:
        return jsonify({"error": "Address not found."}), 404

    data = request.get_json(silent=True) or {}
    for field in ["label", "full_name", "phone", "line1", "line2", "city", "state", "postal_code", "country"]:
        if field in data:
            val = (data.get(field) or "").strip()
            if field in ("full_name", "phone", "line1", "city", "state", "postal_code") and not val:
                return jsonify({"error": f"Field '{field}' cannot be empty."}), 400
            setattr(address, field, val)

    if data.get("is_default"):
        Address.query.filter_by(user_id=g.current_user.id).update({"is_default": False})
        address.is_default = True

    db.session.commit()
    return jsonify({"address": address.to_dict()}), 200


@address_bp.delete("/<int:address_id>")
@require_auth
def delete_address(address_id: int):
    address = Address.query.filter_by(id=address_id, user_id=g.current_user.id).first()
    if not address:
        return jsonify({"error": "Address not found."}), 404

    was_default = address.is_default
    db.session.delete(address)
    db.session.flush()

    if was_default:
        replacement = Address.query.filter_by(user_id=g.current_user.id).first()
        if replacement:
            replacement.is_default = True

    db.session.commit()
    return jsonify({"deleted": True}), 200
