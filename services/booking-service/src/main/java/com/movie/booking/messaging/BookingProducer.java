package com.movie.booking.messaging;

import com.movie.booking.config.RabbitMQConfig;
import com.movie.booking.model.dto.OrderCreatedMessage;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class BookingProducer {

    @Autowired
    private RabbitTemplate rabbitTemplate;

    public void sendOrderCreatedEvent(OrderCreatedMessage message) {
        rabbitTemplate.convertAndSend(
            RabbitMQConfig.EXCHANGE, 
            RabbitMQConfig.ORDER_CREATED_ROUTING_KEY, 
            message
        );
        System.out.println("Published order created event for booking: " + message.getBookingId());
    }
}
