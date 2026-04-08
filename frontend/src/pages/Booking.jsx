import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchMovie, fetchCinemas, fetchShowtimes, fetchSeats, createBooking, fetchPendingPayments, processPayment, fetchShowtimeBookings } from '../services/api';
import { ArrowLeft, MapPin, Calendar, Clock, DollarSign, Armchair, Loader2, CheckCircle2, XCircle, ShieldCheck } from 'lucide-react';

// ─── Seat Component ───
function SeatButton({ seat, isSelected, onToggle, status }) {
    const isOccupied = !!status;
    const typeStyles = {
        vip: 'border-amber-500/60 hover:bg-amber-500/30',
        standard: 'border-blue-500/40 hover:bg-blue-500/30',
    };
    
    const statusStyles = {
        PENDING: 'bg-yellow-500/20 border-yellow-500/50 text-yellow-500 cursor-not-allowed opacity-80',
        CONFIRMED: 'bg-red-500/20 border-red-500/50 text-red-500 cursor-not-allowed opacity-80',
    };

    const selectedStyle = seat.seat_type === 'vip'
        ? 'bg-amber-500 border-amber-400 text-black'
        : 'bg-primary border-primary text-white';

    const getStyle = () => {
        if (isSelected) return selectedStyle + ' scale-110 shadow-lg';
        if (status === 'PENDING') return statusStyles.PENDING;
        if (status === 'CONFIRMED') return statusStyles.CONFIRMED;
        return (typeStyles[seat.seat_type] || typeStyles.standard) + ' bg-white/5 text-gray-400';
    };

    return (
        <button
            onClick={() => !isOccupied && onToggle(seat)}
            disabled={isOccupied}
            title={`${seat.row_label}${seat.seat_number} (${seat.seat_type})${status ? ` - ${status}` : ''}`}
            className={`
                w-9 h-9 rounded-lg text-[10px] font-bold border-2 transition-all duration-200
                flex items-center justify-center
                ${getStyle()}
            `}
        >
            {seat.seat_number}
        </button>
    );
}

// ─── Seat Map ───
function SeatMap({ seats, selectedSeats, onToggle, occupiedSeats }) {
    const rows = useMemo(() => {
        const map = {};
        for (const seat of seats) {
            if (!map[seat.row_label]) map[seat.row_label] = [];
            map[seat.row_label].push(seat);
        }
        for (const row of Object.values(map)) {
            row.sort((a, b) => a.seat_number - b.seat_number);
        }
        return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
    }, [seats]);

    const selectedIds = new Set(selectedSeats.map(s => s.id));

    return (
        <div className="flex flex-col items-center gap-2">
            {/* Screen */}
            <div className="w-3/4 h-2 bg-gradient-to-r from-transparent via-primary/60 to-transparent rounded-full mb-1" />
            <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-4">Screen</p>

            {/* Seat Rows */}
            {rows.map(([label, rowSeats]) => (
                <div key={label} className="flex items-center gap-1.5">
                    <span className="w-6 text-center text-xs text-gray-500 font-bold">{label}</span>
                    {rowSeats.map(seat => (
                        <SeatButton
                            key={seat.id}
                            seat={seat}
                            isSelected={selectedIds.has(seat.id)}
                            onToggle={onToggle}
                            status={occupiedSeats[seat.id.toString()]}
                        />
                    ))}
                    <span className="w-6 text-center text-xs text-gray-500 font-bold">{label}</span>
                </div>
            ))}

            {/* Legend */}
            <div className="flex flex-wrap items-center justify-center gap-6 mt-6 text-xs text-gray-400">
                <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded bg-white/5 border-2 border-blue-500/40" />
                    <span>Standard</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded bg-white/5 border-2 border-amber-500/60" />
                    <span>VIP</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded bg-primary border-2 border-primary" />
                    <span>Selected</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded bg-yellow-500/20 border-2 border-yellow-500/50" />
                    <span>Booked</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded bg-red-500/20 border-2 border-red-500/50" />
                    <span>Paid</span>
                </div>
            </div>
        </div>
    );
}

// ─── Main Booking Page ───
export default function Booking() {
    const { id: movieId } = useParams();
    const navigate = useNavigate();

    const [movie, setMovie] = useState(null);
    const [cinemas, setCinemas] = useState([]);
    const [showtimes, setShowtimes] = useState([]);
    const [seats, setSeats] = useState([]);
    const [selectedCinemaId, setSelectedCinemaId] = useState(null);
    const [selectedShowtime, setSelectedShowtime] = useState(null);
    const [selectedSeats, setSelectedSeats] = useState([]);
    const [occupiedSeats, setOccupiedSeats] = useState({}); 
    const [loading, setLoading] = useState(true);
    const [seatsLoading, setSeatsLoading] = useState(false);
    const [booking, setBooking] = useState(false);
    const [error, setError] = useState(null);

    // Payment Modal State
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [currentBookingId, setCurrentBookingId] = useState(null);
    const [simulatingStatus, setSimulatingStatus] = useState(null); // 'SUCCESS' | 'FAILED'
    const [isFinishing, setIsFinishing] = useState(false);

    // Load movie + cinemas
    useEffect(() => {
        Promise.all([fetchMovie(movieId), fetchCinemas()])
            .then(([m, c]) => {
                setMovie(m);
                setCinemas(c);
                setLoading(false);
            })
            .catch(err => { setError(err.message); setLoading(false); });
    }, [movieId]);

    // Load showtimes when cinema is selected
    useEffect(() => {
        if (!selectedCinemaId) { setShowtimes([]); return; }
        setSelectedShowtime(null);
        setSeats([]);
        setSelectedSeats([]);
        fetchShowtimes(movieId, selectedCinemaId)
            .then(setShowtimes)
            .catch(() => setShowtimes([]));
    }, [movieId, selectedCinemaId]);

    // Load seats + occupied status when showtime is selected
    useEffect(() => {
        if (!selectedShowtime) { 
            setSeats([]); 
            setOccupiedSeats({}); 
            return; 
        }
        setSelectedSeats([]);
        setSeatsLoading(true);

        Promise.all([
            fetchSeats(selectedShowtime.id),
            fetchShowtimeBookings(selectedShowtime.id)
        ])
        .then(([s, bookings]) => {
            setSeats(s);
            const occupied = {};
            bookings.forEach(b => {
                if (b.seatIds) {
                    b.seatIds.split(',').forEach(id => {
                        occupied[id.trim()] = b.status;
                    });
                }
            });
            setOccupiedSeats(occupied);
            setSeatsLoading(false);
        })
        .catch(() => { 
            setSeats([]); 
            setOccupiedSeats({}); 
            setSeatsLoading(false); 
        });
    }, [selectedShowtime]);

    const toggleSeat = (seat) => {
        setSelectedSeats(prev =>
            prev.find(s => s.id === seat.id)
                ? prev.filter(s => s.id !== seat.id)
                : [...prev, seat]
        );
    };

    const totalPrice = useMemo(() => {
        if (!selectedShowtime) return 0;
        const base = selectedShowtime.base_price || 0;
        return selectedSeats.reduce((sum, s) => sum + (s.seat_type === 'vip' ? base * 1.5 : base), 0);
    }, [selectedSeats, selectedShowtime]);

    const handleBook = async () => {
        const user = JSON.parse(localStorage.getItem('user'));
        if (!user?.token) {
            alert('Please login first!');
            return navigate('/login');
        }
        if (selectedSeats.length === 0) return alert('Please select at least one seat!');

        setBooking(true);
        try {
            const bookingResult = await createBooking({
                userId: user._id,
                showtimeId: selectedShowtime.id,
                seatIds: selectedSeats.map(s => s.id).join(','),
                totalAmount: totalPrice
            }, user.token);

            // Directly show simulation modal with bookingId
            setCurrentBookingId(bookingResult.id);
            setShowPaymentModal(true);
        } catch (e) {
            alert(e.message);
            setBooking(false);
        }
    };

    const handleSimulatePayment = async (status) => {
        if (!currentBookingId) return;
        setSimulatingStatus(status);
        setIsFinishing(true);
        
        try {
            // Quietly find the payment ID generated by the backend
            let paymentId = null;
            let attempts = 0;
            while (attempts < 10) {
                const pendings = await fetchPendingPayments();
                const found = pendings.find(p => p.bookingId === currentBookingId);
                if (found) {
                    paymentId = found.id;
                    break;
                }
                attempts++;
                await new Promise(r => setTimeout(r, 1000));
            }

            if (!paymentId) throw new Error('Could not find payment record. Please check My Bookings.');

            // Now call the process API that works
            await processPayment(paymentId, status);
            
            setTimeout(() => {
                setShowPaymentModal(false);
                navigate('/bookings');
            }, 1500);
        } catch (err) {
            alert('Simulation Error: ' + err.message);
            setIsFinishing(false);
            setSimulatingStatus(null);
        }
    };

    const formatDate = (iso) => {
        const d = new Date(iso);
        return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    };
    const formatTime = (iso) => {
        const d = new Date(iso);
        return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    };

    if (loading) return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="animate-pulse text-gray-400 text-xl">Loading...</div>
        </div>
    );
    if (error) return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="glass p-8 rounded-2xl text-center text-red-400">{error}</div>
        </div>
    );

    return (
        <div className="p-6 max-w-6xl mx-auto">
            {/* Header */}
            <button onClick={() => navigate('/')} className="flex items-center gap-2 text-gray-400 hover:text-white transition mb-6">
                <ArrowLeft className="w-4 h-4" /> Back to Movies
            </button>

            <div className="glass rounded-2xl p-6 mb-6">
                <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-orange-400">
                    {movie?.title}
                </h1>
                <p className="text-gray-400 mt-2">{movie?.synopsis}</p>
                <div className="flex gap-4 mt-3 text-sm text-gray-500">
                    <span>⏱ {movie?.duration_minutes} min</span>
                    <span>🎬 {movie?.rating}</span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left — Cinema + Showtime selection */}
                <div className="lg:col-span-1 space-y-4">
                    {/* Step 1: Cinema */}
                    <div className="glass rounded-2xl p-5">
                        <h2 className="text-sm uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-primary" /> Step 1 — Select Cinema
                        </h2>
                        <div className="space-y-2">
                            {cinemas.map(c => (
                                <button
                                    key={c.id}
                                    onClick={() => setSelectedCinemaId(c.id)}
                                    className={`w-full text-left p-3 rounded-xl border-2 transition-all duration-200 ${
                                        selectedCinemaId === c.id
                                            ? 'border-primary bg-primary/10 text-white'
                                            : 'border-white/10 bg-white/5 text-gray-400 hover:border-white/20'
                                    }`}
                                >
                                    <p className="font-semibold text-sm">{c.name}</p>
                                    <p className="text-xs opacity-60">{c.address}, {c.city}</p>
                                </button>
                            ))}
                            {cinemas.length === 0 && <p className="text-gray-600 text-sm">No cinemas available</p>}
                        </div>
                    </div>

                    {/* Step 2: Showtime */}
                    {selectedCinemaId && (
                        <div className="glass rounded-2xl p-5">
                            <h2 className="text-sm uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-primary" /> Step 2 — Select Showtime
                            </h2>
                            <div className="space-y-2">
                                {showtimes.map(st => (
                                    <button
                                        key={st.id}
                                        onClick={() => setSelectedShowtime(st)}
                                        className={`w-full text-left p-3 rounded-xl border-2 transition-all duration-200 ${
                                            selectedShowtime?.id === st.id
                                                ? 'border-primary bg-primary/10 text-white'
                                                : 'border-white/10 bg-white/5 text-gray-400 hover:border-white/20'
                                        }`}
                                    >
                                        <div className="flex justify-between items-center">
                                            <div>
                                                <p className="font-semibold text-sm flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" /> {formatDate(st.starts_at)}
                                                </p>
                                                <p className="text-xs opacity-60 flex items-center gap-1 mt-0.5">
                                                    <Clock className="w-3 h-3" /> {formatTime(st.starts_at)}
                                                </p>
                                            </div>
                                            <span className="text-xs bg-white/10 rounded-full px-3 py-1 flex items-center gap-1">
                                                <DollarSign className="w-3 h-3" /> {st.base_price}
                                            </span>
                                        </div>
                                    </button>
                                ))}
                                {showtimes.length === 0 && (
                                    <p className="text-gray-600 text-sm">No showtimes for this movie at this cinema</p>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Right — Seat Map + Summary */}
                <div className="lg:col-span-2 space-y-4">
                    {selectedShowtime ? (
                        <>
                            <div className="glass rounded-2xl p-6">
                                <h2 className="text-sm uppercase tracking-wider text-gray-400 mb-5 flex items-center gap-2">
                                    <Armchair className="w-4 h-4 text-primary" /> Step 3 — Select Seats
                                </h2>
                                {seatsLoading ? (
                                    <div className="text-center py-12 text-gray-400 animate-pulse">Loading seat map...</div>
                                ) : seats.length > 0 ? (
                                    <SeatMap 
                                        seats={seats} 
                                        selectedSeats={selectedSeats} 
                                        onToggle={toggleSeat}
                                        occupiedSeats={occupiedSeats}
                                    />
                                ) : (
                                    <p className="text-gray-600 text-center py-8">No seats available</p>
                                )}
                            </div>

                            {/* Order Summary */}
                            {selectedSeats.length > 0 && (
                                <div className="glass rounded-2xl p-6">
                                    <h3 className="text-sm uppercase tracking-wider text-gray-400 mb-3">Order Summary</h3>
                                    <div className="space-y-2 mb-4">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-400">Movie</span>
                                            <span>{movie?.title}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-400">Cinema</span>
                                            <span>{cinemas.find(c => c.id === selectedCinemaId)?.name}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-400">Showtime</span>
                                            <span>{formatDate(selectedShowtime.starts_at)} — {formatTime(selectedShowtime.starts_at)}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-400">Seats ({selectedSeats.length})</span>
                                            <span>{selectedSeats.map(s => `${s.row_label}${s.seat_number}`).join(', ')}</span>
                                        </div>
                                        <div className="border-t border-white/10 pt-2 mt-2 flex justify-between font-bold text-lg">
                                            <span>Total</span>
                                            <span className="text-primary">${totalPrice.toFixed(2)}</span>
                                        </div>
                                    </div>
                                    <button
                                        onClick={handleBook}
                                        disabled={booking}
                                        className="w-full bg-gradient-to-r from-primary to-rose-600 font-bold py-4 rounded-xl hover:opacity-90 transition shadow-lg shadow-primary/30 disabled:opacity-50"
                                    >
                                        {booking ? 'Processing...' : `Confirm Booking — $${totalPrice.toFixed(2)}`}
                                    </button>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="glass rounded-2xl p-12 text-center">
                            <Armchair className="w-16 h-16 text-gray-700 mx-auto mb-4" />
                            <p className="text-gray-500 text-lg">Select a cinema and showtime to view available seats</p>
                        </div>
                    )}
                </div>
            </div>

            {/* ─── Payment Simulation Modal ─── */}
            {showPaymentModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
                    <div className="glass max-w-md w-full rounded-3xl p-8 border border-white/10 shadow-2xl relative overflow-hidden">
                        {/* Background Decoration */}
                        <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary/20 rounded-full blur-3xl" />
                        
                        <div className="relative text-center">
                            {isFinishing ? (
                                <div className="py-12 flex flex-col items-center animate-in fade-in zoom-in duration-500">
                                    {simulatingStatus === 'SUCCESS' ? (
                                        <>
                                            <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mb-6">
                                                <CheckCircle2 className="w-12 h-12 text-green-500" />
                                            </div>
                                            <h3 className="text-2xl font-bold text-green-500 mb-2">Payment Successful!</h3>
                                            <p className="text-gray-400">Your seats are confirmed. Enjoy the movie!</p>
                                        </>
                                    ) : (
                                        <>
                                            <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mb-6">
                                                <XCircle className="w-12 h-12 text-red-500" />
                                            </div>
                                            <h3 className="text-2xl font-bold text-red-500 mb-2">Payment Rejected</h3>
                                            <p className="text-gray-400">Your booking has been cancelled.</p>
                                        </>
                                    )}
                                </div>
                            ) : (
                                <>
                                    <div className="flex justify-center mb-6">
                                        <div className="px-4 py-2 bg-white/5 rounded-2xl border border-white/10 flex items-center gap-2">
                                            <ShieldCheck className="w-5 h-5 text-primary" />
                                            <span className="text-xs font-bold uppercase tracking-widest">Secure Simulation</span>
                                        </div>
                                    </div>
                                    
                                    <h3 className="text-2xl font-bold mb-6">Gateway Simulation</h3>
                                    
                                    <div className="bg-white/5 rounded-2xl p-5 mb-8 text-left border border-white/5">
                                        <div className="flex justify-between mb-4">
                                            <span className="text-gray-500 text-sm">Amount to Pay</span>
                                            <span className="text-xl font-bold text-primary">${totalPrice.toFixed(2)}</span>
                                        </div>
                                        <div className="space-y-2 text-xs text-gray-400">
                                            <p className="flex justify-between">
                                                <span>Booking ID</span>
                                                <span className="text-gray-200">#{currentBookingId}</span>
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <button
                                            onClick={() => handleSimulatePayment('FAILED')}
                                            className="px-6 py-4 rounded-2xl border border-red-500/20 bg-red-500/10 text-red-500 font-bold hover:bg-red-500/20 transition-all"
                                        >
                                            Reject
                                        </button>
                                        <button
                                            onClick={() => handleSimulatePayment('SUCCESS')}
                                            className="px-6 py-4 rounded-2xl bg-primary text-white font-bold hover:opacity-90 transition-all shadow-lg shadow-primary/20"
                                        >
                                            Approve
                                        </button>
                                    </div>
                                    <p className="mt-6 text-[10px] text-gray-500 uppercase tracking-tighter">
                                        Test Environment — Instant Webhook Simulation
                                    </p>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
