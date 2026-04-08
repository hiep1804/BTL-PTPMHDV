import { useState, useEffect } from 'react';
import { fetchUserBookings } from '../services/api';
import { Ticket, Clock, CheckCircle2, XCircle, Calendar, Armchair } from 'lucide-react';

export default function MyBookings() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user'));
        if (!user || !user.token) {
            setError('Please login to view your bookings.');
            setLoading(false);
            return;
        }

        fetchUserBookings(user._id, user.token)
            .then(data => {
                setBookings(data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
                setLoading(false);
            })
            .catch(err => {
                setError(err.message);
                setLoading(false);
            });
    }, []);
    console.log(bookings);
    const getStatusIcon = (status) => {
        switch (status) {
            case 'CONFIRMED': return <CheckCircle2 className="w-5 h-5 text-green-400" />;
            case 'CANCELLED': return <XCircle className="w-5 h-5 text-red-500" />;
            default: return <Clock className="w-5 h-5 text-amber-500 animate-pulse" />;
        }
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case 'CONFIRMED': return 'bg-green-500/10 text-green-400 border-green-500/20';
            case 'CANCELLED': return 'bg-red-500/10 text-red-500 border-red-500/20';
            default: return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
        }
    };
    if (loading) return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="animate-pulse text-gray-400 text-xl">Fetching your tickets...</div>
        </div>
    );

    if (error) return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="glass p-8 rounded-2xl text-center text-red-400">{error}</div>
        </div>
    );

    return (
        <div className="p-8 max-w-4xl mx-auto">
            <h1 className="text-4xl font-bold mb-8 flex items-center gap-3">
                <Ticket className="w-10 h-10 text-primary" />
                My Bookings
            </h1>

            {bookings.length === 0 ? (
                <div className="glass p-12 rounded-3xl text-center">
                    <Ticket className="w-16 h-16 text-gray-700 mx-auto mb-4" />
                    <p className="text-gray-500 text-lg">No bookings yet. Time to watch some movies!</p>
                </div>
            ) : (
                <div className="grid gap-6">
                    {bookings.map(b => (
                        <div key={b.id} className="glass rounded-2xl p-6 border border-white/5 hover:border-white/10 transition-all duration-300">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div className="space-y-3">
                                    <div className="flex items-center gap-3">
                                        <span className={`px-4 py-1 rounded-full text-xs font-bold border flex items-center gap-2 ${getStatusStyle(b.status)}`}>
                                            {getStatusIcon(b.status)} {b.status}
                                        </span>
                                        <span className="text-gray-500 text-xs">#{String(b.id).slice(0, 8)}</span>
                                    </div>
                                    
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
                                        <div className="flex items-center gap-2 text-gray-300">
                                            <Calendar className="w-4 h-4 text-gray-500" />
                                            <span className="text-sm">Created: {new Date(b.createdAt).toLocaleString()}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-gray-300">
                                            <Armchair className="w-4 h-4 text-gray-500" />
                                            <span className="text-sm font-semibold">Seats: {b.seatIds}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="text-right border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-8 flex flex-col justify-center">
                                    <p className="text-gray-500 text-xs uppercase tracking-widest mb-1">Total Paid</p>
                                    <p className="text-2xl font-bold text-primary">${b.totalAmount.toFixed(2)}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
