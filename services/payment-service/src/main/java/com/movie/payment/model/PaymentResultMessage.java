package com.movie.payment.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class PaymentResultMessage implements Serializable {
    private Long bookingId;
    private String status; // SUCCESS, FAILED
    private String transactionId;
}
