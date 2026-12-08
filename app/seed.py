from decimal import Decimal
from app import db
from app.models import User, Profile, Product, Tag, Order, OrderItem

TAG_NAMES = ["New", "Bestseller", "Casual", "Premium", "Summer", "Winter", "Basic", "Sport", "Office", "Sale"]
PRODUCTS = [
    ("Classic T-shirt", "T-shirts"), ("Wide-leg Jeans", "Jeans"), ("Linen Shirt", "Shirts"),
    ("Midi Dress", "Dresses"), ("Wool Coat", "Outerwear"), ("Cotton Hoodie", "Hoodies"),
    ("Satin Skirt", "Skirts"), ("Blazer", "Jackets"), ("Summer Top", "Tops"), ("Straight Pants", "Trousers")
]

def seed_database():
    # Ensure every table has at least ten rows, including after an upgrade from the earlier schema.
    users = User.query.order_by(User.id).all()
    while len(users) < 10:
        i = len(users) + 1
        u = User(username=f"customer{i}", name=f"Customer {i}", email=f"customer{i}@example.com")
        u.set_password("Password123!")
        db.session.add(u); db.session.flush(); users.append(u)
    for i, u in enumerate(users):
        if not u.profile:
            u.profile = Profile(full_name=u.name or f"Customer {i+1}", phone=f"+770100000{i+1:02d}")
        if not u.password_hash:
            u.set_password("Password123!")
    tags = Tag.query.order_by(Tag.id).all()
    existing = {t.name for t in tags}
    for name in TAG_NAMES:
        if name not in existing:
            t = Tag(name=name); db.session.add(t); tags.append(t)
    db.session.flush()
    products = Product.query.order_by(Product.id).all()
    while len(products) < 10:
        i = len(products)
        name, category = PRODUCTS[i]
        p = Product(name=name, description=f"Quality {name.lower()} for everyday style", price=Decimal(6500+i*1200), stock=15+i, category=category)
        db.session.add(p); db.session.flush(); products.append(p)
    for i, p in enumerate(products):
        if not p.tags:
            p.tags = [tags[i % len(tags)], tags[(i+2) % len(tags)]]
    orders = Order.query.order_by(Order.id).all()
    while len(orders) < 10:
        i = len(orders)
        o = Order(user=users[i % len(users)], status=["pending", "paid", "shipped", "completed", "pending"][i % 5])
        db.session.add(o); db.session.flush(); orders.append(o)
    order_items = OrderItem.query.order_by(OrderItem.id).all()
    while len(order_items) < 10:
        i = len(order_items)
        p = products[i % len(products)]; o = orders[i % len(orders)]
        db.session.add(OrderItem(order=o, product=p, quantity=1+(i%3), unit_price=p.price))
        db.session.flush(); order_items.append(o.items[-1])
    db.session.commit()
