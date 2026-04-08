package com.movie.booking.model.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class PaymentResultMessage {
    private Long bookingId;
    private String status;
    private String transactionId;
}
