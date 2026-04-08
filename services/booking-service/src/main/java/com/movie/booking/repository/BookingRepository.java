package com.movie.booking.repository;

import com.movie.booking.model.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {
    List<Booking> findByUserId(String userId);
    List<Booking> findByShowtimeIdAndStatusNot(Long showtimeId, com.movie.booking.model.BookingStatus status);
}
