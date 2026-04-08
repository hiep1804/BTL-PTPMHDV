import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import Home from './pages/Home';
import Booking from './pages/Booking';
import Login from './pages/Login';
import MyBookings from './pages/MyBookings';
import { LogOut, User, Ticket } from 'lucide-react';

function App() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <>
      <nav className="flex items-center justify-between p-6 px-12 border-b border-white/10 font-medium">
        <Link to="/" className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-orange-400">
          TICKEZ
        </Link>
        <div className="flex items-center gap-6">
          {user ? (
            <>
              <Link to="/bookings" className="flex items-center gap-2 text-gray-400 hover:text-white transition">
                <Ticket className="w-4 h-4" /> My Bookings
              </Link>
              <span className="flex items-center gap-2"><User className="w-4 h-4" /> {user.username}</span>
              <button onClick={handleLogout} className="flex items-center gap-2 text-gray-400 hover:text-primary transition">
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </>
          ) : (
            <Link to="/login" className="bg-white/10 hover:bg-white/20 px-6 py-2 rounded-full transition">Login</Link>
          )}
        </div>
      </nav>
      <main className="max-w-7xl mx-auto py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/book/:id" element={<Booking />} />
          <Route path="/bookings" element={<MyBookings />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </main>
    </>
  );
}

export default App;
