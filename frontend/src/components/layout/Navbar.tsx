import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/auth.store';

export function Navbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLink = (to: string, label: string) => (
    <Link
      to={to}
      className={`text-sm font-medium px-3 py-2 rounded-lg transition-colors ${
        location.pathname.startsWith(to)
          ? 'bg-blue-50 text-blue-700'
          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
      }`}
    >
      {label}
    </Link>
  );

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-1">
          <Link to="/" className="text-blue-600 font-bold text-xl mr-4">
            UniHelp
          </Link>
          {user && (
            <>
              {navLink('/tasks', 'Задачи')}
              {navLink('/my/created', 'Мои задачи')}
              {navLink('/my/executor', 'Я исполнитель')}
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link
                to="/profile"
                className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">
                  {user.first_name[0]}{user.last_name[0]}
                </div>
                {user.first_name} {user.last_name}
              </Link>
              <button onClick={handleLogout} className="btn-secondary text-sm py-1.5">
                Выйти
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary text-sm py-1.5">Войти</Link>
              <Link to="/register" className="btn-primary text-sm py-1.5">Регистрация</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
