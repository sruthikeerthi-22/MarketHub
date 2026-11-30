import base64
import hashlib
import hmac
import json
import time
from functools import wraps
from flask import current_app, g, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
from .models import User


def hash_password(password: str) -> str:
    return generate_password_hash(password, method="pbkdf2:sha256", salt_length=16)


def verify_password(password_hash: str, password: str) -> bool:
    return check_password_hash(password_hash, password)


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def create_access_token(user: User) -> str:
    secret = current_app.config["SECRET_KEY"].encode("utf-8")
    exp = int(time.time()) + int(current_app.config["TOKEN_EXPIRATION_SECONDS"])
    payload = {"sub": user.id, "role": user.role, "exp": exp}
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = hmac.new(secret, payload_b64.encode("ascii"), hashlib.sha256).digest()
    sig_b64 = _b64url_encode(sig)
    return f"{payload_b64}.{sig_b64}"


def decode_access_token(token: str):
    try:
        parts = token.split(".")
        if len(parts) != 2:
            return None
        payload_b64, sig_b64 = parts
        secret = current_app.config["SECRET_KEY"].encode("utf-8")
        expected_sig = hmac.new(secret, payload_b64.encode("ascii"), hashlib.sha256).digest()
        provided_sig = _b64url_decode(sig_b64)
        if not hmac.compare_digest(expected_sig, provided_sig):
            return None
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
        if payload.get("exp", 0) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


def get_authenticated_user():
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None
    token = auth_header[7:].strip()
    if not token:
        return None
    payload = decode_access_token(token)
    if not payload:
        return None
    user = User.query.get(payload.get("sub"))
    if not user or not user.is_active:
        return None
    return user


def require_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = get_authenticated_user()
        if not user:
            return jsonify({"error": "Authentication required."}), 401
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def require_role(*roles):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user = get_authenticated_user()
            if not user:
                return jsonify({"error": "Authentication required."}), 401
            if user.role not in roles:
                return jsonify({"error": "You do not have permission to perform this action."}), 403
            g.current_user = user
            return fn(*args, **kwargs)

        return wrapper

    return decorator


def require_approved_seller(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = get_authenticated_user()
        if not user:
            return jsonify({"error": "Authentication required."}), 401
        if user.role != "seller" or not user.seller_profile:
            return jsonify({"error": "Seller account required."}), 403
        if user.seller_profile.status != "approved":
            return jsonify({
                "error": f"Your seller account is currently '{user.seller_profile.status}'. Admin approval is required before managing storefront inventory or orders."
            }), 403
        g.current_user = user
        g.current_seller = user.seller_profile
        return fn(*args, **kwargs)

    return wrapper
