package com.movie.payment.controller;

import com.movie.payment.messaging.PaymentProducer;
import com.movie.payment.model.Payment;
import com.movie.payment.model.PaymentResultMessage;
import com.movie.payment.service.PaymentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Controller
@CrossOrigin(origins = "*")
public class PaymentWebController {

    @Autowired
    private PaymentService paymentService;

    @Autowired
    private PaymentProducer paymentProducer;

    @GetMapping("/")
    public String index() {
        return "forward:/index.html";
    }

    @GetMapping("/api/payments/pending")
    @ResponseBody
    public List<Payment> getPendingPayments() {
        return paymentService.getPendingPayments();
    }

    @PostMapping("/api/payments/process")
    @ResponseBody
    public ResponseEntity<?> processPayment(@RequestBody Map<String, String> request) {
        UUID paymentId = UUID.fromString(request.get("paymentId"));
        String status = request.get("status");

        Payment payment = paymentService.finalizePayment(paymentId, status);

        // Notify the system (Saga)
        PaymentResultMessage result = new PaymentResultMessage(
                payment.getBookingId(),
                payment.getStatus(),
                payment.getTransactionId());
        paymentProducer.sendPaymentResult(result);

        return ResponseEntity.ok(Map.of("message", "Payment processed and result published"));
    }
}
