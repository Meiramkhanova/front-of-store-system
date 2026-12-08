from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from sqlalchemy.exc import IntegrityError
from decimal import Decimal, InvalidOperation
from app import db
from app.models import User, Profile, Product, Tag, Order, OrderItem

api = Blueprint("api", __name__)
VALID_STATUSES = ("pending", "paid", "shipped", "completed", "cancelled")
def error(message, status): return jsonify({"error": message}), status
def body():
    value = request.get_json(silent=True)
    return value if isinstance(value, dict) else None
def current_user(): return db.session.get(User, int(get_jwt_identity()))

@api.get("/health")
def health(): return jsonify({"status": "ok"}), 200

@api.post("/auth/signup")
def signup():
    data = body()
    if not data or not all(data.get(k) for k in ("username", "name", "email", "password")):
        return error("username, name, email and password are required", 400)
    if len(str(data["password"])) < 8: return error("Password must contain at least 8 characters", 400)
    email = str(data["email"]).strip().lower(); username = str(data["username"]).strip()
    if "@" not in email or not username: return error("Valid email and username are required", 400)
    user = User(username=username, name=str(data["name"]).strip(), email=email)
    user.set_password(str(data["password"]))
    user.profile = Profile(full_name=user.name)
    db.session.add(user)
    try: db.session.commit()
    except IntegrityError:
        db.session.rollback(); return error("Username or email already exists", 409)
    token = create_access_token(identity=str(user.id))
    return jsonify({"access_token": token, "user": user.to_dict()}), 201

@api.post("/auth/login")
def login():
    data = body()
    if not data or not data.get("email") or not data.get("password"): return error("email and password are required", 400)
    user = User.query.filter_by(email=str(data["email"]).strip().lower()).first()
    if not user or not user.check_password(str(data["password"])): return error("Invalid email or password", 401)
    return jsonify({"access_token": create_access_token(identity=str(user.id)), "user": user.to_dict()}), 200

@api.get("/products")
def get_products(): return jsonify([p.to_dict() for p in Product.query.order_by(Product.id).all()]), 200
@api.get("/products/<int:pid>")
def get_product(pid):
    p = db.session.get(Product, pid)
    return (jsonify(p.to_dict()), 200) if p else error("Product not found", 404)

@api.post("/products")
@jwt_required()
def create_product():
    d = body()
    if not d or not all(k in d for k in ("name", "price", "stock", "category")): return error("name, price, stock and category are required", 400)
    try: price = Decimal(str(d["price"]))
    except (InvalidOperation, TypeError): return error("Invalid price", 400)
    if price <= 0 or not isinstance(d["stock"], int) or isinstance(d["stock"], bool) or d["stock"] < 0: return error("Price must be positive and stock non-negative", 400)
    p = Product(name=str(d["name"]).strip(), description=d.get("description", ""), price=price, stock=d["stock"], category=str(d["category"]).strip())
    for tag_name in d.get("tags", []):
        tag = Tag.query.filter_by(name=str(tag_name)).first()
        if tag: p.tags.append(tag)
    db.session.add(p); db.session.commit(); return jsonify(p.to_dict()), 201

@api.route("/products/<int:pid>", methods=["PUT", "PATCH"])
@jwt_required()
def update_product(pid):
    p = db.session.get(Product, pid)
    if not p: return error("Product not found", 404)
    d = body()
    if d is None: return error("JSON object required", 400)
    for key in ("name", "description", "category"):
        if key in d: setattr(p, key, d[key])
    if "price" in d:
        try:
            price = Decimal(str(d["price"]))
            if price <= 0: raise InvalidOperation
            p.price = price
        except (InvalidOperation, TypeError): return error("Price must be positive", 400)
    if "stock" in d:
        if not isinstance(d["stock"], int) or isinstance(d["stock"], bool) or d["stock"] < 0: return error("Stock must be non-negative", 400)
        p.stock = d["stock"]
    if "tags" in d:
        p.tags = [Tag.query.filter_by(name=n).first() for n in d["tags"] if Tag.query.filter_by(name=n).first()]
    db.session.commit(); return jsonify(p.to_dict()), 200

@api.delete("/products/<int:pid>")
@jwt_required()
def delete_product(pid):
    p = db.session.get(Product, pid)
    if not p: return error("Product not found", 404)
    if OrderItem.query.filter_by(product_id=pid).first(): return error("Product is referenced by an order", 409)
    db.session.delete(p); db.session.commit(); return "", 204

@api.get("/tags")
def get_tags(): return jsonify([t.to_dict() for t in Tag.query.order_by(Tag.id).all()]), 200
@api.get("/tags/<int:tid>")
def get_tag(tid):
    tag = db.session.get(Tag, tid)
    return (jsonify(tag.to_dict()), 200) if tag else error("Tag not found", 404)
@api.post("/tags")
@jwt_required()
def create_tag():
    d = body()
    if not d or not d.get("name"): return error("name is required", 400)
    tag = Tag(name=str(d["name"]).strip()); db.session.add(tag)
    try: db.session.commit()
    except IntegrityError: db.session.rollback(); return error("Tag already exists", 409)
    return jsonify(tag.to_dict()), 201
@api.route("/tags/<int:tid>", methods=["PUT", "PATCH"])
@jwt_required()
def update_tag(tid):
    tag = db.session.get(Tag, tid)
    if not tag: return error("Tag not found", 404)
    d = body()
    if not d or not d.get("name"): return error("name is required", 400)
    tag.name = str(d["name"]).strip(); db.session.commit(); return jsonify(tag.to_dict()), 200
@api.delete("/tags/<int:tid>")
@jwt_required()
def delete_tag(tid):
    tag = db.session.get(Tag, tid)
    if not tag: return error("Tag not found", 404)
    db.session.delete(tag); db.session.commit(); return "", 204

@api.get("/orders")
@jwt_required()
def get_orders():
    # Store-management view: every authenticated manager sees the shop's full order list.
    return jsonify([o.to_dict(True) for o in Order.query.order_by(Order.id.desc()).all()]), 200
@api.get("/orders/<int:oid>")
@jwt_required()
def get_order(oid):
    o = db.session.get(Order, oid)
    if not o: return error("Order not found", 404)
    return jsonify(o.to_dict(True)), 200

@api.post("/orders")
@jwt_required()
def create_order():
    u = current_user(); d = body() or {}
    customer_name = str(d.get("customer_name", "")).strip() or None
    o = Order(user_id=u.id, customer_name=customer_name, status="pending"); db.session.add(o); db.session.flush()
    items = d.get("items", [])
    for item in items:
        p = db.session.get(Product, item.get("product_id"))
        qty = item.get("quantity", 1)
        if not p or not isinstance(qty, int) or qty < 1 or p.stock < qty:
            db.session.rollback(); return error("Invalid product or insufficient stock", 400)
        p.stock -= qty; db.session.add(OrderItem(order=o, product=p, quantity=qty, unit_price=p.price))
    db.session.commit(); return jsonify(o.to_dict(True)), 201
@api.route("/orders/<int:oid>", methods=["PUT", "PATCH"])
@jwt_required()
def update_order(oid):
    o = db.session.get(Order, oid); d = body()
    if not o: return error("Order not found", 404)
    if not d or d.get("status") not in VALID_STATUSES: return error("Valid status is required", 400)
    o.status = d["status"]; db.session.commit(); return jsonify(o.to_dict(True)), 200
@api.delete("/orders/<int:oid>")
@jwt_required()
def delete_order(oid):
    o = db.session.get(Order, oid)
    if not o: return error("Order not found", 404)
    for item in o.items: item.product.stock += item.quantity
    db.session.delete(o); db.session.commit(); return "", 204

@api.get("/auth/me")
@jwt_required()
def me():
    u = current_user()
    return jsonify({"user": u.to_dict(), "profile": u.profile.to_dict() if u.profile else None}), 200
@api.patch("/auth/profile")
@jwt_required()
def update_profile():
    u = current_user(); d = body()
    if not d: return error("JSON object required", 400)
    if "username" in d:
        if not isinstance(d["username"], str) or not d["username"].strip(): return error("Username cannot be empty", 400)
        u.username = d["username"].strip()
    if "name" in d: u.name = str(d["name"]).strip()
    if u.profile and "full_name" in d: u.profile.full_name = str(d["full_name"]).strip()
    try: db.session.commit()
    except IntegrityError: db.session.rollback(); return error("Username already exists", 409)
    return jsonify({"user": u.to_dict(), "profile": u.profile.to_dict() if u.profile else None}), 200

@api.delete("/auth/account")
@jwt_required()
def delete_account():
    u = current_user()
    db.session.delete(u)
    db.session.commit()
    return "", 204

@api.post("/auth/change-password")
@jwt_required()
def change_password():
    u = current_user(); d = body()
    if not d or not d.get("current_password") or not d.get("new_password"): return error("current_password and new_password are required", 400)
    if not u.check_password(d["current_password"]): return error("Current password is incorrect", 400)
    if len(d["new_password"]) < 8: return error("New password must contain at least 8 characters", 400)
    u.set_password(d["new_password"]); db.session.commit(); return jsonify({"message": "Password updated successfully"}), 200
