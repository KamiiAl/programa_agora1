# Importaciones necesarias para la aplicación Flask
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_bcrypt import Bcrypt
from flask_jwt_extended import create_access_token, JWTManager, jwt_required, get_jwt_identity
import pymysql

# Configuración de pymysql, necesaria para la conexión
pymysql.install_as_MySQLdb()

# Inicialización de la aplicación Flask
app = Flask(__name__)

# Configuración de CORS para permitir peticiones desde el frontend
CORS(app)

# Configuración de la base de datos
app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql+pymysql://root:Lore#1107@localhost/revision_digital'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Configuración de JWT para la autenticación
app.config['JWT_SECRET_KEY'] = 'super-secret-key-agora-2024'  # ¡Cámbialo por una clave secreta fuerte!
jwt = JWTManager(app)

# Inicialización de la base de datos y Bcrypt para el cifrado de contraseñas
db = SQLAlchemy(app)
bcrypt = Bcrypt(app)

# --- Modelos de la Base de Datos ---

class Role(db.Model):
    __tablename__ = 'roles'
    id = db.Column(db.Integer, primary_key=True)
    nombre_rol = db.Column(db.String(50), nullable=False, unique=True)

class User(db.Model):
    __tablename__ = 'usuarios'
    id = db.Column(db.Integer, primary_key=True)
    nombre = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(100), unique=True, nullable=False)
    contrasena = db.Column(db.String(255), nullable=False)
    id_rol = db.Column(db.Integer, db.ForeignKey('roles.id'), nullable=False)

    # Relación con la tabla 'roles'
    rol = db.relationship('Role', backref=db.backref('usuarios', lazy=True))
    
    def __repr__(self):
        return f'<User {self.email}>'

# Creación de tablas y roles iniciales al iniciar la aplicación
with app.app_context():
    db.create_all()

    # Creación de roles si no existen
    if not Role.query.filter_by(nombre_rol='Administrador').first():
        db.session.add(Role(nombre_rol='Administrador'))
    if not Role.query.filter_by(nombre_rol='Coordinador').first():
        db.session.add(Role(nombre_rol='Coordinador'))
    if not Role.query.filter_by(nombre_rol='Coordinador de Revisión Digital').first():
        db.session.add(Role(nombre_rol='Coordinador de Revisión Digital'))
    if not Role.query.filter_by(nombre_rol='Director').first():
        db.session.add(Role(nombre_rol='Director'))
    if not Role.query.filter_by(nombre_rol='Revisor Digital').first():
        db.session.add(Role(nombre_rol='Revisor Digital'))
    
    db.session.commit()

    # Creación del usuario director por defecto si no existe
    director_user = User.query.filter_by(email='admin@empresa.com').first()
    if not director_user:
        director_role = Role.query.filter_by(nombre_rol='Director').first()
        if director_role:
            hashed_password = bcrypt.generate_password_hash('sena2024').decode('utf-8')
            director_user = User(
                nombre='Admin Empresa', 
                email='admin@empresa.com', 
                contrasena=hashed_password,
                id_rol=director_role.id
            )
            db.session.add(director_user)
            db.session.commit()
            print('Usuario director de la empresa creado.')
        else:
            print('Error: El rol "Director" no se encontró. No se pudo crear el usuario director.')
    
    # --- ESTA ES LA PARTE QUE CREA EL NUEVO USUARIO ADMINISTRADOR ---
    admin_user = User.query.filter_by(email='admin.pruebas@empresa.com').first()
    if not admin_user:
        admin_role = Role.query.filter_by(nombre_rol='Administrador').first()
        if admin_role:
            # Hashea la contraseña 'sena2024' para el nuevo usuario
            hashed_password = bcrypt.generate_password_hash('sena2024').decode('utf-8')
            new_admin = User(
                nombre='Admin de Pruebas',
                email='admin.pruebas@empresa.com',
                contrasena=hashed_password,
                id_rol=admin_role.id
            )
            db.session.add(new_admin)
            db.session.commit()
            print('Nuevo usuario administrador creado.')
        else:
            print('Error: El rol "Administrador" no se encontró. No se pudo crear el nuevo usuario.')


# --- Rutas de la API (Endpoints) ---

# Ruta de registro de usuarios
@app.route('/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        required_fields = ['nombre', 'email', 'contrasena', 'id_rol']
        
        # Validar campos obligatorios
        if not all(field in data for field in required_fields):
            return jsonify({'message': 'Missing required fields'}), 400

        nombre = data.get('nombre')
        email = data.get('email')
        contrasena = data.get('contrasena')
        id_rol = data.get('id_rol')

        # Verificar si el usuario ya existe
        if User.query.filter_by(email=email).first():
            return jsonify({'message': 'Email already registered'}), 409
        
        # Cifrar la contraseña
        hashed_password = bcrypt.generate_password_hash(contrasena).decode('utf-8')

        # Crear un nuevo usuario en la base de datos
        new_user = User(
            nombre=nombre, 
            email=email, 
            contrasena=hashed_password,
            id_rol=id_rol
        )
        db.session.add(new_user)
        db.session.commit()

        return jsonify({'message': 'User registered successfully'}), 201
    
    except Exception as e:
        app.logger.error(f"Error during registration: {e}")
        return jsonify({'message': 'An error occurred during registration', 'error': str(e)}), 500

# Ruta de inicio de sesión
@app.route('/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        email = data.get('email')
        contrasena = data.get('contrasena')
        
        # Encontrar al usuario por email
        user = User.query.filter_by(email=email).first()

        # Verificar si el usuario existe y la contraseña es correcta
        if user and bcrypt.check_password_hash(user.contrasena, contrasena):
            # Obtener el rol del usuario
            rol_name = user.rol.nombre_rol
            # Crear un token de acceso
            access_token = create_access_token(identity={'id': user.id, 'rol': rol_name})
            return jsonify(access_token=access_token, user_role=rol_name), 200
        else:
            return jsonify({'message': 'Invalid credentials'}), 401
    
    except Exception as e:
        app.logger.error(f"Error during login: {e}")
        return jsonify({'message': 'An error occurred during login', 'error': str(e)}), 500

# Ruta para obtener todos los usuarios (accesible solo para directores)
@app.route('/users', methods=['GET'])
@jwt_required()
def get_all_users():
    try:
        current_user_data = get_jwt_identity()
        # En este caso, permitimos a los administradores también acceder a esta ruta
        if current_user_data['rol'] not in ['Director', 'Administrador']:
            return jsonify({'message': 'Permission denied'}), 403
        
        users = User.query.all()
        user_list = []
        for user in users:
            user_list.append({
                'id': user.id,
                'nombre': user.nombre,
                'email': user.email,
                'rol_id': user.id_rol,
                'rol_nombre': user.rol.nombre_rol
            })
        return jsonify(user_list), 200
    except Exception as e:
        app.logger.error(f"Error fetching users: {e}")
        return jsonify({'message': 'An error occurred', 'error': str(e)}), 500

# Ruta para obtener todos los roles
@app.route('/roles', methods=['GET'])
@jwt_required()
def get_all_roles():
    try:
        roles = Role.query.all()
        role_list = []
        for role in roles:
            role_list.append({
                'id': role.id,
                'nombre_rol': role.nombre_rol
            })
        return jsonify(role_list), 200
    except Exception as e:
        app.logger.error(f"Error fetching roles: {e}")
        return jsonify({'message': 'An error occurred', 'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True)