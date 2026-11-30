package com.smarthostel.auth_service.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuthResponse {

    private String token;

    @Builder.Default
    private String tokenType = "Bearer";

    /** Token lifetime in seconds */
    private long expiresIn;

    private UserResponse user;
}
