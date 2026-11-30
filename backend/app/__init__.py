import os, time
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from .extensions import db
from .routes import api
from .models import User, Profile, Delivery, Tag

def create_app():
    app = Flask(__name__)
    app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///logistics.db')
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'dev-only-change-me')
    app.config['JWT_ACCESS_TOKEN_EXPIRES'] = 60 * 60 * 8
    CORS(app, resources={r'/api/*': {'origins': '*'}})
    db.init_app(app)
    JWTManager(app)
    app.register_blueprint(api, url_prefix='/api')
    with app.app_context():
        for attempt in range(20):
            try:
                db.create_all()
                seed_database()
                break
            except Exception:
                if attempt == 19: raise
                time.sleep(2)
    return app

def seed_database():
    if User.query.first(): return
    from werkzeug.security import generate_password_hash
    users=[]
    for i in range(1, 11):
        u=User(username=f'demo_user_{i}', email=f'user{i}@example.com', password_hash=generate_password_hash('Password123!'))
        db.session.add(u); users.append(u)
    db.session.flush()
    for i,u in enumerate(users,1):
        db.session.add(Profile(user_id=u.id, full_name=f'Demo User {i}', phone=f'+770100000{i:02d}', department='Operations' if i%2 else 'Dispatch'))
    tags=[]
    for name in ['Express','Fragile','Priority','International','冷藏','Warehouse','Return','Oversized','Standard','Insurance']:
        t=Tag(name=name); db.session.add(t); tags.append(t)
    db.session.flush()
    statuses=['Pending','In Transit','Delivered','Delayed','Processing']
    for i in range(1, 11):
        d=Delivery(customer=f'Customer {i}', destination=f'City {i}', status=statuses[(i-1)%len(statuses)], owner_id=users[(i-1)%len(users)].id)
        d.tags.append(tags[(i-1)%len(tags)])
        d.tags.append(tags[i%len(tags)])
        db.session.add(d)
    db.session.commit()
