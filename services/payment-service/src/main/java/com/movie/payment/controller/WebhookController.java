package com.movie.payment.controller;

import com.movie.payment.messaging.PaymentProducer;
import com.movie.payment.model.PaymentResultMessage;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/webhook")
public class WebhookController {

    @Autowired
    private PaymentProducer paymentProducer;

    @Autowired
    private com.movie.payment.service.PaymentService paymentService;

    /**
     * Simulates a webhook from an external payment gateway.
     */
    @PostMapping("/payment")
    public ResponseEntity<?> handlePaymentWebhook(@RequestBody Map<String, Object> payload) {
        Object bookingIdObj = payload.get("bookingId");
        Long bookingId = (bookingIdObj instanceof Integer) ? ((Integer) bookingIdObj).longValue() : 
                        (bookingIdObj instanceof String) ? Long.parseLong((String) bookingIdObj) : 
                        Long.valueOf(bookingIdObj.toString());
        String status = (String) payload.get("status");

        System.out.println("Received webhook for booking: " + bookingId + " Status: " + status);

        // Persist the result from webhook
        com.movie.payment.model.Payment payment = paymentService.savePaymentResult(bookingId, status);

        PaymentResultMessage result = new PaymentResultMessage(
            bookingId,
            payment.getStatus(),
            payment.getTransactionId()
        );

        paymentProducer.sendPaymentResult(result);

        return ResponseEntity.ok(Map.of("message", "Webhook received and data persisted"));
    }
}
