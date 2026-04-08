package com.movie.payment.messaging;

import com.movie.payment.model.PaymentResultMessage;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class PaymentProducer {

    @Autowired
    private RabbitTemplate rabbitTemplate;

    public void sendPaymentResult(PaymentResultMessage result) {
        rabbitTemplate.convertAndSend(
            RabbitMQConfig.EXCHANGE, 
            RabbitMQConfig.PAYMENT_RESULT_ROUTING_KEY, 
            result
        );
        System.out.println("Sent payment result for booking: " + result.getBookingId() + " Status: " + result.getStatus());
    }
}
