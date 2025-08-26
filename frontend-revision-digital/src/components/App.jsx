import React, { useState, useEffect } from 'react';

// Componente principal de la aplicación
const App = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [isRegistering, setIsRegistering] = useState(false);

  // useEffect para verificar la autenticación al cargar la página
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    const role = localStorage.getItem('user_role');
    if (token && role) {
      setIsAuthenticated(true);
      setUserRole(role);
    }
  }, []);

  // Función para cerrar la sesión
  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user_role');
    setIsAuthenticated(false);
    setUserRole(null);
    setIsRegistering(false); // Reiniciar el estado de registro al cerrar sesión
  };

  const handleToggleRegister = () => {
    setIsRegistering(!isRegistering);
  };

  // Renderizar condicionalmente según el estado de autenticación y registro
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 p-4 sm:p-6 font-sans">
      <div className="w-full max-w-sm sm:max-w-md md:max-w-lg p-8 space-y-8 bg-white rounded-lg shadow-xl">
        {isAuthenticated ? (
          isRegistering && userRole === 'Administrador' ? (
            <RegisterForm onToggleRegister={handleToggleRegister} />
          ) : (
            <Dashboard userRole={userRole} onLogout={handleLogout} onToggleRegister={handleToggleRegister} />
          )
        ) : (
          <Login onLoginSuccess={(role) => {
            setIsAuthenticated(true);
            setUserRole(role);
          }} />
        )}
      </div>
    </div>
  );
};

// Componente para la página de inicio de sesión
const Login = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('http://127.0.0.1:5000/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, contrasena }),
      });

      const data = await response.json();

      if (response.ok) {
        // Almacenar el token y el rol en localStorage
        localStorage.setItem('access_token', data.access_token);
        localStorage.setItem('user_role', data.user_role);
        onLoginSuccess(data.user_role);
      } else {
        setError(data.message || 'Error en el inicio de sesión');
      }
    } catch (err) {
      console.error('Error de red:', err);
      setError('No se pudo conectar al servidor. Asegúrate de que el backend esté en funcionamiento.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <h1 className="text-6xl font-extrabold text-blue-500 mb-8 tracking-wide font-serif">Agora</h1>
      <h2 className="text-3xl font-extrabold text-gray-900 mb-6">Iniciar Sesión</h2>
      <form onSubmit={handleSubmit} className="space-y-6 w-full">
        <div className="rounded-md shadow-sm -space-y-px">
          <div>
            <label htmlFor="email" className="sr-only">Correo electrónico</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
              placeholder="Correo electrónico"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="contrasena" className="sr-only">Contraseña</label>
            <input
              id="contrasena"
              name="contrasena"
              type="password"
              autoComplete="current-password"
              required
              className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
              placeholder="Contraseña"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
            />
          </div>
        </div>

        {error && (
          <div className="text-red-600 text-sm text-center font-medium">
            {error}
          </div>
        )}

        <div>
          <button
            type="submit"
            disabled={isLoading}
            className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
          >
            {isLoading ? 'Cargando...' : 'Iniciar sesión'}
          </button>
        </div>
      </form>
    </div>
  );
};

// Componente para el formulario de registro
const RegisterForm = ({ onToggleRegister }) => {
    const [nombre, setNombre] = useState('');
    const [email, setEmail] = useState('');
    const [contrasena, setContrasena] = useState('');
    const [id_rol, setIdRol] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [roles, setRoles] = useState([]);

    useEffect(() => {
        const fetchRoles = async () => {
            const token = localStorage.getItem('access_token');
            const userRole = localStorage.getItem('user_role');

            if (userRole !== 'Administrador') {
                setError('Solo los Administradores pueden crear usuarios.');
                return;
            }

            try {
                const response = await fetch('http://127.0.0.1:5000/roles', {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
                if (response.ok) {
                    const data = await response.json();
                    setRoles(data.filter(role => role.nombre_rol !== 'Administrador')); // No se permite crear administradores desde aquí
                } else {
                    setError('No se pudieron obtener los roles. Por favor, intente de nuevo.');
                }
            } catch (err) {
                setError('Error de red al obtener los roles.');
            }
        };

        fetchRoles();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setIsLoading(true);

        const token = localStorage.getItem('access_token');
        if (!token) {
            setError('No estás autenticado. Por favor, inicia sesión.');
            setIsLoading(false);
            return;
        }

        // Validaciones básicas del formulario
        if (!nombre || !email || !contrasena || !id_rol) {
            setError('Todos los campos son obligatorios');
            setIsLoading(false);
            return;
        }

        try {
            const response = await fetch('http://127.0.0.1:5000/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ nombre, email, contrasena, id_rol }),
            });

            const data = await response.json();

            if (response.ok) {
                setSuccess('Usuario registrado con éxito. Puedes crear otro o regresar al dashboard.');
                setNombre('');
                setEmail('');
                setContrasena('');
                setIdRol('');
            } else {
                setError(data.message || 'Error en el registro');
            }
        } catch (err) {
            console.error('Error de red:', err);
            setError('No se pudo conectar al servidor.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center">
            <h1 className="text-6xl font-extrabold text-blue-500 mb-8 tracking-wide font-serif">Agora</h1>
            <h2 className="text-3xl font-extrabold text-gray-900 mb-6">Registrar Nuevo Usuario</h2>
            <form onSubmit={handleSubmit} className="space-y-6 w-full">
                {/* Campo Nombre */}
                <div>
                    <input
                        type="text"
                        name="nombre"
                        required
                        className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                        placeholder="Nombre completo"
                        value={nombre}
                        onChange={(e) => setNombre(e.target.value)}
                    />
                </div>
                {/* Campo Email */}
                <div>
                    <input
                        type="email"
                        name="email"
                        autoComplete="email"
                        required
                        className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                        placeholder="Correo electrónico"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>
                {/* Campo Contraseña */}
                <div>
                    <input
                        type="password"
                        name="contrasena"
                        autoComplete="new-password"
                        required
                        className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                        placeholder="Contraseña"
                        value={contrasena}
                        onChange={(e) => setContrasena(e.target.value)}
                    />
                </div>
                {/* Campo Rol */}
                <div>
                    <select
                        name="id_rol"
                        required
                        className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 text-gray-900 focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                        value={id_rol}
                        onChange={(e) => setIdRol(e.target.value)}
                    >
                        <option value="">Selecciona un rol...</option>
                        {roles.map(role => (
                            <option key={role.id} value={role.id}>{role.nombre_rol}</option>
                        ))}
                    </select>
                </div>

                {error && (
                    <div className="text-red-600 text-sm text-center font-medium">
                        {error}
                    </div>
                )}
                 {success && (
                    <div className="text-green-600 text-sm text-center font-medium">
                        {success}
                    </div>
                )}
                <div>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
                    >
                        {isLoading ? 'Registrando...' : 'Registrar'}
                    </button>
                </div>
            </form>
            <div className="text-center text-sm mt-4">
                <button onClick={onToggleRegister} className="text-blue-600 hover:underline">Regresar al dashboard</button>
            </div>
        </div>
    );
};

// Componente para el Dashboard (Área protegida)
const Dashboard = ({ userRole, onLogout, onToggleRegister }) => {
    // Aquí puedes añadir la lógica para mostrar el contenido según el rol
    const getRoleTitle = (role) => {
        switch (role) {
            case 'Administrador':
                return 'Dashboard de Administrador';
            case 'Director':
                return 'Dashboard de Director';
            case 'Coordinador':
                return 'Dashboard de Coordinador';
            case 'Coordinador de Revisión Digital':
                return 'Dashboard de Coordinador de Revisión Digital';
            case 'Revisor Digital':
                return 'Dashboard de Revisor Digital';
            default:
                return 'Dashboard de Usuario';
        }
    };
  return (
    <div className="flex flex-col items-center text-center space-y-6">
      <h1 className="text-6xl font-extrabold text-blue-500 mb-8 tracking-wide font-serif">Agora</h1>
      <h2 className="text-3xl font-extrabold text-gray-900">{getRoleTitle(userRole)}</h2>
      <p className="text-lg text-gray-600">Has iniciado sesión como: <span className="font-bold">{userRole}</span></p>
      <p className="text-sm text-gray-500 mt-2">
        Esta es el área protegida. Puedes ver este contenido porque tu autenticación fue exitosa.
      </p>
      {userRole === 'Administrador' && (
        <button
          onClick={onToggleRegister}
          className="mt-4 px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          Crear Nuevo Usuario
        </button>
      )}
      <button
        onClick={onLogout}
        className="mt-4 px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
      >
        Cerrar Sesión
      </button>
    </div>
  );
};

export default App;