package com.movie.payment.messaging;

import com.movie.payment.model.OrderCreatedMessage;
import com.movie.payment.service.PaymentService;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class PaymentConsumer {

    @Autowired
    private PaymentService paymentService;

    @RabbitListener(queues = com.movie.payment.messaging.RabbitMQConfig.ORDER_CREATED_QUEUE)
    public void handleOrderCreated(OrderCreatedMessage message) {
        // Process payment and persist to DB as PENDING
        paymentService.processPayment(message.getBookingId(), message.getAmount());
        
        System.out.println("Payment recorded as PENDING for booking: " + message.getBookingId() + ". Waiting for manual approval.");
    }
}
