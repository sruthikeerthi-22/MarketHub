import os
from flask import Flask, jsonify, send_from_directory
from werkzeug.exceptions import RequestEntityTooLarge
from .config import Config
from .extensions import db, cors
from .routes.auth_routes import auth_bp
from .routes.catalog_routes import catalog_bp
from .routes.cart_routes import cart_bp
from .routes.address_routes import address_bp
from .routes.order_routes import order_bp
from .routes.seller_routes import seller_bp
from .routes.admin_routes import admin_bp


def create_app(config_class=Config) -> Flask:
    app = Flask(__name__)
    app.config.from_object(config_class)

    os.makedirs(app.config["INSTANCE_DIR"], exist_ok=True)
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    db.init_app(app)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": ["http://localhost:3000", "http://127.0.0.1:3000"]}},
        supports_credentials=False,
    )

    app.register_blueprint(auth_bp)
    app.register_blueprint(catalog_bp)
    app.register_blueprint(cart_bp)
    app.register_blueprint(address_bp)
    app.register_blueprint(order_bp)
    app.register_blueprint(seller_bp)
    app.register_blueprint(admin_bp)

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "service": "markethub-api"}), 200

    @app.get("/uploads/<path:filename>")
    def serve_upload(filename: str):
        upload_dir = os.path.realpath(app.config["UPLOAD_FOLDER"])
        requested = os.path.realpath(os.path.join(upload_dir, filename))
        if not requested.startswith(upload_dir + os.sep):
            return jsonify({"error": "Invalid file path."}), 400
        return send_from_directory(upload_dir, filename)

    @app.errorhandler(RequestEntityTooLarge)
    def handle_large_file(_err):
        return jsonify({"error": "Uploaded file exceeds the 5 MB limit."}), 413

    @app.errorhandler(404)
    def handle_not_found(_err):
        return jsonify({"error": "Resource not found."}), 404

    @app.errorhandler(500)
    def handle_server_error(_err):
        return jsonify({"error": "An unexpected server error occurred."}), 500

    with app.app_context():
        db.create_all()
        from .seed import seed_if_empty
        seed_if_empty()

    return app
