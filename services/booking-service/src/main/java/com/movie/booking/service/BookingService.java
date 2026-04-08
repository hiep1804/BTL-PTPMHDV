package com.movie.booking.service;

import com.movie.booking.messaging.BookingProducer;
import com.movie.booking.model.Booking;
import com.movie.booking.model.BookingStatus;
import com.movie.booking.model.dto.OrderCreatedMessage;
import com.movie.booking.repository.BookingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.TimeUnit;

@Service
public class BookingService {

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private BookingProducer bookingProducer;

    @Autowired
    private RedisTemplate<String, Object> redisTemplate;

    @Transactional
    public Booking createBooking(Booking request) {
        String lockKey = "lock:showtime:" + request.getShowtimeId() + ":seats:" + request.getSeatIds();
        
        Boolean acquired = redisTemplate.opsForValue().setIfAbsent(lockKey, "LOCKED", 10, TimeUnit.MINUTES);
        if (Boolean.FALSE.equals(acquired)) {
            throw new RuntimeException("Seats are already locked or booked by someone else.");
        }

        try {
            request.setStatus(BookingStatus.PENDING);
            Booking savedBooking = bookingRepository.save(request);

            bookingProducer.sendOrderCreatedEvent(new OrderCreatedMessage(
                savedBooking.getId(),
                savedBooking.getUserId(),
                savedBooking.getTotalAmount()
            ));

            return savedBooking;
        } catch (Exception e) {
            redisTemplate.delete(lockKey);
            throw e;
        }
    }

    public List<Booking> getUserBookings(String userId) {
        return bookingRepository.findByUserId(userId);
    }

    public List<Booking> getShowtimeBookings(Long showtimeId) {
        return bookingRepository.findByShowtimeIdAndStatusNot(showtimeId, BookingStatus.CANCELLED);
    }

    @Transactional
    public void confirmBooking(Long bookingId) {
        Optional<Booking> opt = bookingRepository.findById(bookingId);
        if (opt.isPresent()) {
            Booking booking = opt.get();
            booking.setStatus(BookingStatus.CONFIRMED);
            bookingRepository.save(booking);
            System.out.println("Booking " + bookingId + " has been CONFIRMED.");
        }
    }

    @Transactional
    public void cancelBooking(Long bookingId) {
        Optional<Booking> opt = bookingRepository.findById(bookingId);
        if (opt.isPresent()) {
            Booking booking = opt.get();
            booking.setStatus(BookingStatus.CANCELLED);
            bookingRepository.save(booking);
            
            String lockKey = "lock:showtime:" + booking.getShowtimeId() + ":seats:" + booking.getSeatIds();
            redisTemplate.delete(lockKey);
            
            System.out.println("Booking " + bookingId + " has been CANCELLED and seats released.");
        }
    }
}
