from flask import Flask, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from sqlalchemy.exc import IntegrityError
from sqlalchemy import inspect, text
from werkzeug.security import generate_password_hash
import os

db = SQLAlchemy()
jwt = JWTManager()

def create_app():
    app = Flask(__name__)
    app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL", "postgresql+psycopg://store_user:store_password@localhost:5432/clothing_store")
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY", "dev-only-change-this-secret")
    app.config["JWT_ACCESS_TOKEN_EXPIRES"] = int(os.getenv("JWT_ACCESS_TOKEN_EXPIRES", "3600"))
    db.init_app(app)
    jwt.init_app(app)
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    from app.routes import api
    app.register_blueprint(api, url_prefix="/api")
    @app.get("/")
    def index(): return jsonify({"message": "Online Clothing Store API", "health": "/api/health"})
    @app.errorhandler(404)
    def not_found(_): return jsonify({"error": "Resource or endpoint not found"}), 404
    @app.errorhandler(405)
    def method_not_allowed(_): return jsonify({"error": "HTTP method not allowed"}), 405
    @app.errorhandler(500)
    def internal_error(_):
        db.session.rollback()
        return jsonify({"error": "Internal server error"}), 500
    with app.app_context():
        from app import models
        db.create_all()
        # Lightweight migration for databases created by the previous coursework version.
        columns = {c["name"] for c in inspect(db.engine).get_columns("users")}
        with db.engine.begin() as conn:
            if "username" not in columns:
                conn.execute(text("ALTER TABLE users ADD COLUMN username VARCHAR(80)"))
                conn.execute(text("UPDATE users SET username = 'customer_' || id::text WHERE username IS NULL"))
                conn.execute(text("ALTER TABLE users ALTER COLUMN username SET NOT NULL"))
                conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS ix_users_username ON users (username)"))
            if "password_hash" not in columns:
                conn.execute(text("ALTER TABLE users ADD COLUMN password_hash VARCHAR(255)"))
                conn.execute(text("UPDATE users SET password_hash = :pw WHERE password_hash IS NULL"), {"pw": generate_password_hash("Password123!")})
                conn.execute(text("ALTER TABLE users ALTER COLUMN password_hash SET NOT NULL"))
            order_columns = {c["name"] for c in inspect(db.engine).get_columns("orders")}
            if "customer_name" not in order_columns:
                conn.execute(text("ALTER TABLE orders ADD COLUMN customer_name VARCHAR(120)"))
        from app.seed import seed_database
        seed_database()
    return app
