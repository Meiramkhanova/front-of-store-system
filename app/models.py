from app import db
from datetime import datetime, timezone
from werkzeug.security import generate_password_hash, check_password_hash

product_tags = db.Table(
    "product_tags",
    db.Column("product_id", db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"), primary_key=True),
    db.Column("tag_id", db.Integer, db.ForeignKey("tags.id", ondelete="CASCADE"), primary_key=True),
)

class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    profile = db.relationship("Profile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    orders = db.relationship("Order", back_populates="user", cascade="all, delete-orphan")

    def set_password(self, password): self.password_hash = generate_password_hash(password)
    def check_password(self, password): return check_password_hash(self.password_hash, password)
    def to_dict(self):
        return {"id": self.id, "username": self.username, "name": self.name, "email": self.email,
                "created_at": self.created_at.isoformat() if self.created_at else None}

class Profile(db.Model):
    __tablename__ = "profiles"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    full_name = db.Column(db.String(120), nullable=False, default="New customer")
    phone = db.Column(db.String(30), nullable=True)
    user = db.relationship("User", back_populates="profile")
    def to_dict(self): return {"id": self.id, "user_id": self.user_id, "full_name": self.full_name, "phone": self.phone}

class Product(db.Model):
    __tablename__ = "products"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, nullable=True)
    price = db.Column(db.Numeric(10, 2), nullable=False)
    stock = db.Column(db.Integer, nullable=False, default=0)
    category = db.Column(db.String(80), nullable=False)
    tags = db.relationship("Tag", secondary=product_tags, back_populates="products")
    order_items = db.relationship("OrderItem", back_populates="product")
    def to_dict(self):
        return {"id": self.id, "name": self.name, "description": self.description, "price": float(self.price),
                "stock": self.stock, "category": self.category, "tags": [t.name for t in self.tags]}

class Tag(db.Model):
    __tablename__ = "tags"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(60), unique=True, nullable=False)
    products = db.relationship("Product", secondary=product_tags, back_populates="tags")
    def to_dict(self): return {"id": self.id, "name": self.name, "product_ids": [p.id for p in self.products]}

class Order(db.Model):
    __tablename__ = "orders"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    status = db.Column(db.String(30), nullable=False, default="pending")
    customer_name = db.Column(db.String(120), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    user = db.relationship("User", back_populates="orders")
    items = db.relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    def to_dict(self, include_items=False):
        data = {"id": self.id, "user_id": self.user_id, "created_by": self.user.username if self.user else None, "customer_name": self.customer_name, "status": self.status, "created_at": self.created_at.isoformat() if self.created_at else None}
        if include_items: data["items"] = [i.to_dict() for i in self.items]
        return data

class OrderItem(db.Model):
    __tablename__ = "order_items"
    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey("orders.id", ondelete="CASCADE"), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id"), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    unit_price = db.Column(db.Numeric(10, 2), nullable=False)
    order = db.relationship("Order", back_populates="items")
    product = db.relationship("Product", back_populates="order_items")
    def to_dict(self): return {"id": self.id, "order_id": self.order_id, "product_id": self.product_id, "product_name": self.product.name, "quantity": self.quantity, "unit_price": float(self.unit_price), "line_total": round(float(self.unit_price) * self.quantity, 2)}
