from .extensions import db
from werkzeug.security import generate_password_hash, check_password_hash

delivery_tags = db.Table('delivery_tags',
    db.Column('delivery_id', db.Integer, db.ForeignKey('deliveries.id'), primary_key=True),
    db.Column('tag_id', db.Integer, db.ForeignKey('tags.id'), primary_key=True))

class User(db.Model):
    __tablename__='users'
    id=db.Column(db.Integer, primary_key=True)
    username=db.Column(db.String(40), unique=True, nullable=False)
    email=db.Column(db.String(120), unique=True, nullable=False)
    password_hash=db.Column(db.String(255), nullable=False)
    profile=db.relationship('Profile', back_populates='user', uselist=False, cascade='all, delete-orphan')
    deliveries=db.relationship('Delivery', back_populates='owner', cascade='all, delete-orphan')
    def set_password(self,p): self.password_hash=generate_password_hash(p)
    def check_password(self,p): return check_password_hash(self.password_hash,p)
    def to_dict(self): return {'id':self.id,'username':self.username,'email':self.email}

class Profile(db.Model):
    __tablename__='profiles'
    id=db.Column(db.Integer, primary_key=True)
    user_id=db.Column(db.Integer, db.ForeignKey('users.id'), unique=True, nullable=False)
    full_name=db.Column(db.String(100), nullable=False)
    phone=db.Column(db.String(30), default='')
    department=db.Column(db.String(80), default='Operations')
    user=db.relationship('User', back_populates='profile')
    def to_dict(self): return {'id':self.id,'user_id':self.user_id,'full_name':self.full_name,'phone':self.phone,'department':self.department}

class Delivery(db.Model):
    __tablename__='deliveries'
    id=db.Column(db.Integer, primary_key=True)
    customer=db.Column(db.String(120), nullable=False)
    destination=db.Column(db.String(160), nullable=False)
    status=db.Column(db.String(40), nullable=False, default='Pending')
    owner_id=db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    owner=db.relationship('User', back_populates='deliveries')
    tags=db.relationship('Tag', secondary=delivery_tags, back_populates='deliveries')
    def to_dict(self): return {'id':self.id,'customer':self.customer,'destination':self.destination,'status':self.status,'owner_id':self.owner_id,'tags':[t.name for t in self.tags]}

class Tag(db.Model):
    __tablename__='tags'
    id=db.Column(db.Integer, primary_key=True)
    name=db.Column(db.String(60), unique=True, nullable=False)
    deliveries=db.relationship('Delivery', secondary=delivery_tags, back_populates='tags')
    def to_dict(self): return {'id':self.id,'name':self.name,'delivery_count':len(self.deliveries)}
