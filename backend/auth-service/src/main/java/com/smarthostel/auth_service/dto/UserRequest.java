package com.smarthostel.auth_service.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.*;

/**
 * Used by ADMIN user-management screen and by student-service.
 * Password is mandatory on create but optional on update
 * (blank = keep the old password) - checked in AuthServiceImpl.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserRequest {

    @NotBlank(message = "Username is required")
    @Size(max = 50, message = "Username must be at most 50 characters")
    private String username;

    @NotBlank(message = "Email is required")
    @Email(message = "Enter a valid email address")
    @Size(max = 100, message = "Email is too long")
    private String email;

    @Size(min = 4, max = 72, message = "Password must be 4 to 72 characters")
    private String password;

    @Size(max = 15, message = "Mobile number must be at most 15 characters")
    private String mobileNumber;

    @NotBlank(message = "Role is required")
    @Pattern(
            regexp = "(?i)ADMIN|WARDEN|STUDENT|STAFF",
            message = "Role must be ADMIN, WARDEN, STAFF or STUDENT"
    )
    private String role;

    private Boolean enabled;
}
