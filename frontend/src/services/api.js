const GATEWAY = 'http://localhost:8888';

// ─── Auth ───
export const login = async (email, password) => {
  const res = await fetch(`${GATEWAY}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  if (!res.ok) throw new Error('Login failed');
  return res.json();
};

export const register = async (userData) => {
  const res = await fetch(`${GATEWAY}/api/users/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData)
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.message || 'Registration failed');
  }
  return res.json();
};

// ─── Movies ───
export const fetchMovies = async () => {
  const res = await fetch(`${GATEWAY}/api/v1/movies`);
  if (!res.ok) throw new Error('Failed to fetch movies');
  return res.json();
};

export const fetchMovie = async (id) => {
  const res = await fetch(`${GATEWAY}/api/v1/movies/${id}`);
  if (!res.ok) throw new Error('Failed to fetch movie');
  return res.json();
};

// ─── Cinemas ───
export const fetchCinemas = async () => {
  const res = await fetch(`${GATEWAY}/api/v1/cinemas`);
  if (!res.ok) throw new Error('Failed to fetch cinemas');
  return res.json();
};

// ─── Showtimes ───
export const fetchShowtimes = async (movieId, cinemaId) => {
  const params = new URLSearchParams();
  if (movieId) params.append('movie_id', movieId);
  if (cinemaId) params.append('cinema_id', cinemaId);
  const res = await fetch(`${GATEWAY}/api/v1/showtimes?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch showtimes');
  return res.json();
};

export const fetchShowtime = async (id) => {
  const res = await fetch(`${GATEWAY}/api/v1/showtimes/${id}`);
  if (!res.ok) throw new Error('Failed to fetch showtime');
  return res.json();
};

// ─── Seats ───
export const fetchSeats = async (showtimeId) => {
  const res = await fetch(`${GATEWAY}/api/v1/showtimes/${showtimeId}/seats`);
  if (!res.ok) throw new Error('Failed to fetch seats');
  return res.json();
};

// ─── Booking ───
export const fetchUserBookings = async (userId, token) => {
  const res = await fetch(`${GATEWAY}/api/bookings/user/${userId}`, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  if (!res.ok) throw new Error('Failed to fetch user bookings');
  return res.json();
};

export const fetchShowtimeBookings = async (showtimeId) => {
  const res = await fetch(`${GATEWAY}/api/bookings/showtime/${showtimeId}`);
  if (!res.ok) throw new Error('Failed to fetch showtime bookings');
  return res.json();
};

export const createBooking = async (bookingData, token) => {
  const res = await fetch(`${GATEWAY}/api/bookings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(bookingData)
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || data.message || 'Booking failed');
  }
  return res.json();
};

// ─── Payment Simulation ───
export const fetchPendingPayments = async () => {
  const res = await fetch(`${GATEWAY}/api/payments/pending`);
  if (!res.ok) throw new Error('Failed to fetch pending payments');
  return res.json();
};

export const processPayment = async (paymentId, status) => {
  const res = await fetch(`${GATEWAY}/api/payments/process`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ paymentId, status })
  });
  if (!res.ok) throw new Error('Failed to process payment');
  return res.json();
};

export const simulatePayment = async (bookingId, status) => {
  const res = await fetch(`${GATEWAY}/api/webhook/payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bookingId, status })
  });
  if (!res.ok) throw new Error('Failed to simulate payment');
  return res.json();
};
