package com.movie.payment.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class OrderCreatedMessage implements Serializable {
    private Long bookingId;
    private double amount;
    private String userId;
}
