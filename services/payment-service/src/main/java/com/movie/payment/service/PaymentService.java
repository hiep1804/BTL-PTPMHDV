package com.movie.payment.service;

import com.movie.payment.model.Payment;
import com.movie.payment.repository.PaymentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Random;
import java.util.UUID;

@Service
public class PaymentService {
    private final Random random = new Random();

    @Autowired
    private PaymentRepository paymentRepository;

    public Payment processPayment(Long bookingId, double amount) {
        Payment payment = new Payment();
        payment.setBookingId(bookingId);
        payment.setAmount(BigDecimal.valueOf(amount));
        payment.setStatus("PENDING");
        payment.setTransactionId(UUID.randomUUID().toString());
        return paymentRepository.save(payment);
    }

    public Payment savePaymentResult(Long bookingId, String status) {
        Payment payment = new Payment();
        payment.setBookingId(bookingId);
        payment.setAmount(BigDecimal.ZERO);
        payment.setStatus("PENDING"); 
        payment.setTransactionId(UUID.randomUUID().toString());
        return paymentRepository.save(payment);
    }

    public Payment finalizePayment(UUID paymentId, String status) {
        Payment payment = paymentRepository.findById(paymentId)
            .orElseThrow(() -> new RuntimeException("Payment not found"));
        payment.setStatus(status);
        return paymentRepository.save(payment);
    }

    public java.util.List<Payment> getPendingPayments() {
        return paymentRepository.findAll().stream()
            .filter(p -> "PENDING".equals(p.getStatus()))
            .collect(java.util.stream.Collectors.toList());
    }
}
