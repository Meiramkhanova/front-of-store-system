from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from sqlalchemy.exc import IntegrityError
from .extensions import db
from .models import User, Profile, Delivery, Tag
api=Blueprint('api',__name__)

def error(message, code=400): return jsonify({'error':message}), code
def current_user(): return db.session.get(User, int(get_jwt_identity()))
def payload(): return request.get_json(silent=True) or {}

@api.get('/health')
def health(): return jsonify({'status':'ok','service':'Logistics Manager API'})

@api.post('/auth/signup')
def signup():
    data=payload(); username=str(data.get('username','')).strip(); email=str(data.get('email','')).strip().lower(); password=str(data.get('password',''))
    if len(username)<3 or '@' not in email or len(password)<8: return error('Provide username (3+ chars), valid email and password (8+ chars).')
    if User.query.filter((User.username==username)|(User.email==email)).first(): return error('Username or email already exists.',409)
    u=User(username=username,email=email); u.set_password(password); db.session.add(u); db.session.flush()
    db.session.add(Profile(user_id=u.id,full_name=username,department='Operations')); db.session.commit()
    return jsonify({'access_token':create_access_token(identity=str(u.id)),'user':u.to_dict()}),201

@api.post('/auth/login')
def login():
    data=payload(); identity=str(data.get('identity','')).strip(); password=str(data.get('password',''))
    u=User.query.filter((User.username==identity)|(User.email==identity.lower())).first()
    if not u or not u.check_password(password): return error('Invalid username/email or password.',401)
    return jsonify({'access_token':create_access_token(identity=str(u.id)),'user':u.to_dict()})

@api.get('/auth/me')
@jwt_required()
def me():
    u=current_user(); return jsonify({'user':u.to_dict(),'profile':u.profile.to_dict() if u.profile else None})

@api.patch('/auth/username')
@jwt_required()
def update_username():
    u=current_user(); name=str(payload().get('username','')).strip()
    if len(name)<3: return error('Username must contain at least 3 characters.')
    if User.query.filter(User.username==name,User.id!=u.id).first(): return error('Username is already taken.',409)
    u.username=name; db.session.commit(); return jsonify({'user':u.to_dict()})

@api.patch('/auth/password')
@jwt_required()
def change_password():
    data=payload(); u=current_user()
    if not u.check_password(str(data.get('current_password',''))): return error('Current password is incorrect.',401)
    new=str(data.get('new_password',''))
    if len(new)<8: return error('New password must contain at least 8 characters.')
    u.set_password(new); db.session.commit(); return jsonify({'message':'Password updated successfully.'})

@api.route('/deliveries',methods=['GET','POST'])
def deliveries():
    if request.method=='GET':
        return jsonify([d.to_dict() for d in Delivery.query.order_by(Delivery.id).all()])
    return create_delivery()

def create_delivery():
    # Mutating operations are authenticated; JWT is checked explicitly here.
    from flask_jwt_extended import verify_jwt_in_request
    try: verify_jwt_in_request()
    except Exception: return error('Authentication required.',401)
    data=payload(); customer=str(data.get('customer','')).strip(); destination=str(data.get('destination','')).strip()
    if not customer or not destination: return error('customer and destination are required.')
    d=Delivery(customer=customer,destination=destination,status=data.get('status','Pending'),owner_id=int(get_jwt_identity()))
    for tag_id in data.get('tag_ids',[]):
        t=db.session.get(Tag,tag_id)
        if t: d.tags.append(t)
    db.session.add(d); db.session.commit(); return jsonify(d.to_dict()),201

@api.route('/deliveries/<int:item_id>',methods=['GET','PUT','PATCH','DELETE'])
@jwt_required(optional=True)
def delivery_detail(item_id):
    d=db.session.get(Delivery,item_id)
    if not d: return error('Delivery not found.',404)
    if request.method=='GET': return jsonify(d.to_dict())
    if not get_jwt_identity(): return error('Authentication required.',401)
    if int(get_jwt_identity())!=d.owner_id: return error('You can modify only your own deliveries.',403)
    if request.method=='DELETE': db.session.delete(d); db.session.commit(); return jsonify({'message':'Delivery deleted.'})
    data=payload()
    for key in ('customer','destination','status'):
        if key in data:
            if not str(data[key]).strip(): return error(f'{key} cannot be empty.')
            setattr(d,key,str(data[key]).strip())
    if 'tag_ids' in data:
        d.tags=[db.session.get(Tag,i) for i in data['tag_ids'] if db.session.get(Tag,i)]
    db.session.commit(); return jsonify(d.to_dict())

@api.route('/tags',methods=['GET','POST'])
def tags():
    if request.method=='GET': return jsonify([t.to_dict() for t in Tag.query.order_by(Tag.id).all()])
    from flask_jwt_extended import verify_jwt_in_request
    try: verify_jwt_in_request()
    except Exception: return error('Authentication required.',401)
    name=str(payload().get('name','')).strip()
    if not name: return error('Tag name is required.')
    t=Tag(name=name); db.session.add(t)
    try: db.session.commit()
    except IntegrityError: db.session.rollback(); return error('Tag already exists.',409)
    return jsonify(t.to_dict()),201

@api.route('/tags/<int:item_id>',methods=['PUT','PATCH','DELETE'])
@jwt_required()
def tag_detail(item_id):
    t=db.session.get(Tag,item_id)
    if not t: return error('Tag not found.',404)
    if request.method=='DELETE': db.session.delete(t); db.session.commit(); return jsonify({'message':'Tag deleted.'})
    name=str(payload().get('name','')).strip()
    if not name: return error('Tag name is required.')
    t.name=name
    try: db.session.commit()
    except IntegrityError: db.session.rollback(); return error('Tag already exists.',409)
    return jsonify(t.to_dict())

@api.get('/profile')
@jwt_required()
def profile():
    u=current_user(); return jsonify({'user':u.to_dict(),'profile':u.profile.to_dict() if u.profile else None})

@api.route('/profile',methods=['POST','PUT','PATCH','DELETE'])
@jwt_required()
def update_profile():
    u=current_user(); p=u.profile
    if request.method=='DELETE':
        if not p: return error('Profile not found.',404)
        db.session.delete(p); db.session.commit(); return jsonify({'message':'Profile deleted.'})
    if not p:
        if request.method not in ('POST','PUT','PATCH'): return error('Profile not found.',404)
        p=Profile(user_id=u.id,full_name=u.username); db.session.add(p)
    elif request.method=='POST': return error('Profile already exists.',409)
    data=payload()
    for key in ('full_name','phone','department'):
        if key in data: setattr(p,key,str(data[key]).strip())
    db.session.commit(); return jsonify(p.to_dict())

@api.delete('/auth/account')
@jwt_required()
def delete_account():
    u=current_user(); db.session.delete(u); db.session.commit(); return jsonify({'message':'Account deleted.'})
