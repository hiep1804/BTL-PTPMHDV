package com.movie.booking.model.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class OrderCreatedMessage {
    private Long bookingId;
    private String userId;
    private Double amount;
}
