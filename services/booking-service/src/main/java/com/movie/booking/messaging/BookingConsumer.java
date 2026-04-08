package com.movie.booking.messaging;

import com.movie.booking.config.RabbitMQConfig;
import com.movie.booking.model.dto.PaymentResultMessage;
import com.movie.booking.service.BookingService;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class BookingConsumer {

    @Autowired
    private BookingService bookingService;

    @RabbitListener(queues = RabbitMQConfig.PAYMENT_RESULT_QUEUE)
    public void handlePaymentResult(PaymentResultMessage message) {
        System.out.println("Received payment result for booking " + message.getBookingId() + " Status: " + message.getStatus());
        if ("SUCCESS".equalsIgnoreCase(message.getStatus())) {
            bookingService.confirmBooking(message.getBookingId());
        } else {
            bookingService.cancelBooking(message.getBookingId());
        }
    }
}
