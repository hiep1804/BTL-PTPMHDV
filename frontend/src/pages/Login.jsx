import { useState } from 'react';
import { login, register } from '../services/api';
import { useNavigate } from 'react-router-dom';

export default function Login() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [username, setUsername] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (isLogin) {
                const data = await login(email, password);
                localStorage.setItem('user', JSON.stringify(data));
                navigate('/');
            } else {
                await register({ username, email, password });
                alert('Registration successful, please log in.');
                setIsLogin(true);
            }
        } catch (error) {
            alert(error.message);
        }
    };

    return (
        <div className="min-h-[80vh] flex items-center justify-center">
            <div className="glass p-12 rounded-3xl max-w-md w-full">
                <h2 className="text-3xl font-bold mb-8 text-center">{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
                <form onSubmit={handleSubmit} className="space-y-6">
                    {!isLogin && (
                        <div>
                            <input 
                                type="text" placeholder="Username" required
                                className="w-full bg-surface/50 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-primary"
                                value={username} onChange={e => setUsername(e.target.value)} 
                            />
                        </div>
                    )}
                    <div>
                        <input 
                            type="email" placeholder="Email" required
                            className="w-full bg-surface/50 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-primary"
                            value={email} onChange={e => setEmail(e.target.value)} 
                        />
                    </div>
                    <div>
                        <input 
                            type="password" placeholder="Password" required
                            className="w-full bg-surface/50 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-primary"
                            value={password} onChange={e => setPassword(e.target.value)} 
                        />
                    </div>
                    <button type="submit" className="w-full bg-primary font-bold py-3 rounded-xl hover:bg-rose-600 transition">
                        {isLogin ? 'Sign In' : 'Sign Up'}
                    </button>
                    <p className="text-center text-gray-400 cursor-pointer hover:text-white" onClick={() => setIsLogin(!isLogin)}>
                        {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Log in'}
                    </p>
                </form>
            </div>
        </div>
    );
}
