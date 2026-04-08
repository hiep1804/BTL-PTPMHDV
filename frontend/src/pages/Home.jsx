import { useEffect, useState } from 'react';
import { fetchMovies } from '../services/api';
import { Link } from 'react-router-dom';
import { Film, Clock, Star } from 'lucide-react';

const POSTER_IMAGES = [
    'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400&q=80',
    'https://images.unsplash.com/photo-1542204165-65bf26472b9b?w=400&q=80',
    'https://images.unsplash.com/photo-1440407876336-62333a6f010f?w=400&q=80',
    'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=400&q=80',
    'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400&q=80',
    'https://images.unsplash.com/photo-1524712245354-2c4e5e7121c0?w=400&q=80',
];

export default function Home() {
    const [movies, setMovies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchMovies()
            .then(data => {
                setMovies(data);
                setLoading(false);
            })
            .catch(err => {
                setError(err.message);
                setLoading(false);
            });
    }, []);

    if (loading) return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="animate-pulse text-gray-400 text-xl">Loading movies...</div>
        </div>
    );

    if (error) return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="glass p-8 rounded-2xl text-center">
                <p className="text-red-400 text-lg mb-2">Failed to load movies</p>
                <p className="text-gray-500 text-sm">{error}</p>
            </div>
        </div>
    );

    return (
        <div className="p-8">
            <h1 className="text-4xl font-bold mb-8 flex items-center gap-3">
                <Film className="w-10 h-10 text-primary" />
                Now Showing
            </h1>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {movies.map((m, i) => (
                    <div key={m.id} className="glass rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-2 hover:shadow-lg hover:shadow-primary/20 group">
                        <div className="relative overflow-hidden">
                            <img
                                src={POSTER_IMAGES[i % POSTER_IMAGES.length]}
                                alt={m.title}
                                className="w-full h-56 object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                            <div className="absolute top-3 right-3 bg-primary/90 backdrop-blur-sm text-white text-xs font-bold px-3 py-1 rounded-full">
                                {m.rating}
                            </div>
                        </div>
                        <div className="p-5">
                            <h2 className="text-lg font-semibold mb-2 line-clamp-1">{m.title}</h2>
                            <div className="flex items-center gap-4 text-gray-400 text-sm mb-3">
                                <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {m.duration_minutes} min</span>
                                <span className="flex items-center gap-1"><Star className="w-3.5 h-3.5" /> {m.rating}</span>
                            </div>
                            <p className="text-gray-500 text-sm mb-4 line-clamp-2">{m.synopsis || 'No description available'}</p>
                            <Link
                                to={`/book/${m.id}`}
                                className="bg-gradient-to-r from-primary to-rose-600 text-white px-5 py-2.5 rounded-xl hover:opacity-90 transition font-medium w-full text-center block text-sm"
                            >
                                Book Tickets
                            </Link>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
