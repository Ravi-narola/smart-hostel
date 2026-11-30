package com.smarthostel.auth_service.mapper;

import com.smarthostel.auth_service.dto.UserRequest;
import com.smarthostel.auth_service.dto.UserResponse;
import com.smarthostel.auth_service.entity.User;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {

    /** NOTE: password is copied as-is here; the service encodes it. */
    public User toEntity(UserRequest request) {
        return User.builder()
                .username(request.getUsername().trim())
                .email(request.getEmail().trim().toLowerCase())
                .password(request.getPassword())
                .mobileNumber(blankToNull(request.getMobileNumber()))
                .role(request.getRole().trim().toUpperCase())
                .enabled(request.getEnabled() != null
                        ? request.getEnabled()
                        : true)
                .build();
    }

    /** Password is NEVER included. */
    public UserResponse toResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .mobileNumber(user.getMobileNumber())
                .role(user.getRole())
                .enabled(user.getEnabled())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
