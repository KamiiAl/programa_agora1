import React, { useState, useEffect } from 'react';

// Componente principal de la aplicación
const App = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null);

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
  };

  // Renderizar condicionalmente según el estado de autenticación
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100">
      <div className="w-full max-w-lg p-8 space-y-8 bg-white rounded-lg shadow-xl">
        {isAuthenticated ? (
          <Dashboard userRole={userRole} onLogout={handleLogout} />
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

// Componente para el Dashboard (Área protegida)
const Dashboard = ({ userRole, onLogout }) => {
  const [roles, setRoles] = useState([]);
  const [error, setError] = useState('');
  const [isLoadingRoles, setIsLoadingRoles] = useState(false);

  // Función para obtener los roles del backend
  const fetchRoles = async () => {
    setIsLoadingRoles(true);
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://127.0.0.1:5000/roles', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setRoles(data);
        setError(''); // Limpiar cualquier error anterior
      } else if (response.status === 401 || response.status === 403) {
        // Si el token es inválido o no tiene permisos, cerrar la sesión
        onLogout();
        setError('Tu sesión ha expirado o no tienes permisos. Por favor, inicia sesión de nuevo.');
      } else {
        const errData = await response.json();
        setError(errData.message || 'Error al obtener los roles');
      }
    } catch (err) {
      console.error('Error de red al obtener roles:', err);
      setError('No se pudo conectar al servidor. Asegúrate de que el backend esté en funcionamiento.');
    } finally {
      setIsLoadingRoles(false);
    }
  };

  // Obtener los roles al cargar el componente si el rol es 'Director' o 'Administrador'
  useEffect(() => {
    if (userRole === 'Director' || userRole === 'Administrador') {
      fetchRoles();
    }
  }, [userRole]);

  return (
    <div className="flex flex-col items-center text-center space-y-6">
      <h2 className="text-3xl font-extrabold text-gray-900">Bienvenido</h2>
      <p className="text-lg text-gray-600">Has iniciado sesión como: <span className="font-bold">{userRole}</span></p>
      <p className="text-sm text-gray-500">
        Esta es el área protegida. Puedes ver este contenido porque tu autenticación fue exitosa.
      </p>

      {/* Condicional para mostrar el formulario de registro si el rol es Director o Administrador */}
      {(userRole === 'Director' || userRole === 'Administrador') && (
        <Register roles={roles} isLoadingRoles={isLoadingRoles} />
      )}
      
      {error && (
        <div className="text-red-600 text-sm text-center font-medium">
          {error}
        </div>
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

// Nuevo componente para el formulario de registro
const Register = ({ roles, isLoadingRoles }) => {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    const token = localStorage.getItem('access_token');

    if (!selectedRole) {
      setError('Por favor, selecciona un rol.');
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch('http://127.0.0.1:5000/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`, // Esto no es estrictamente necesario, pero es una buena práctica
        },
        body: JSON.stringify({
          nombre,
          email,
          contrasena,
          id_rol: selectedRole
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Usuario registrado exitosamente.');
        setNombre('');
        setEmail('');
        setContrasena('');
        setSelectedRole('');
      } else {
        setError(data.message || 'Error al registrar el usuario');
      }
    } catch (err) {
      console.error('Error de red:', err);
      setError('No se pudo conectar al servidor. Asegúrate de que el backend esté en funcionamiento.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoadingRoles) {
    return <p className="text-gray-500">Cargando roles...</p>;
  }

  return (
    <div className="mt-8 w-full">
      <h3 className="text-2xl font-bold text-gray-800 mb-4">Registrar Nuevo Usuario</h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <input
            type="text"
            required
            className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            placeholder="Nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
          />
        </div>
        <div>
          <input
            type="email"
            required
            className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            placeholder="Correo Electrónico"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <input
            type="password"
            required
            className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            placeholder="Contraseña"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
          />
        </div>
        <div>
          <select
            required
            className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 text-gray-900 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
          >
            <option value="" disabled>Selecciona un rol</option>
            {roles.map(role => (
              <option key={role.id} value={role.id}>
                {role.nombre_rol}
              </option>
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
            disabled={isLoading || isLoadingRoles}
            className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
          >
            {isLoading ? 'Registrando...' : 'Registrar Usuario'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default App;