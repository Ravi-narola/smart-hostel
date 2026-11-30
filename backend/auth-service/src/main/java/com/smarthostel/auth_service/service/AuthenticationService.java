package com.smarthostel.auth_service.service;

import com.smarthostel.auth_service.dto.AuthResponse;
import com.smarthostel.auth_service.dto.LoginRequest;
import com.smarthostel.auth_service.dto.RegisterRequest;
import com.smarthostel.auth_service.entity.User;
import com.smarthostel.auth_service.exception.AccountDisabledException;
import com.smarthostel.auth_service.exception.DuplicateResourceException;
import com.smarthostel.auth_service.exception.InvalidCredentialsException;
import com.smarthostel.auth_service.mapper.UserMapper;
import com.smarthostel.auth_service.repository.UserRepository;
import com.smarthostel.auth_service.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class AuthenticationService {

    private static final String BAD_LOGIN = "Invalid username or password.";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final UserMapper userMapper;

    /** Used to keep response time similar when the user does not exist */
    private final String dummyHash;

    public AuthenticationService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            UserMapper userMapper) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.userMapper = userMapper;
        this.dummyHash = passwordEncoder.encode("not-a-real-password");
    }

    public AuthResponse login(LoginRequest request) {

        String identifier = request.getUsername().trim();

        // username first, then email
        Optional<User> found = userRepository.findByUsername(identifier);

        if (found.isEmpty()) {
            found = userRepository.findByEmail(identifier);
        }

        if (found.isEmpty()) {
            passwordEncoder.matches(request.getPassword(), dummyHash);
            throw new InvalidCredentialsException(BAD_LOGIN);
        }

        User user = found.get();

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new InvalidCredentialsException(BAD_LOGIN);
        }

        // checked AFTER the password so that disabled accounts
        // cannot be discovered without knowing the password
        if (!Boolean.TRUE.equals(user.getEnabled())) {
            throw new AccountDisabledException(
                    "Your account is disabled. Please contact admin.");
        }

        return buildAuthResponse(user);
    }

    /**
     * Public self-registration. The role is ALWAYS STUDENT -
     * the client can never choose it. ADMIN / WARDEN / STAFF accounts
     * are created by an admin from the User Management screen.
     */
    public AuthResponse register(RegisterRequest request) {

        String username = request.getUsername().trim();
        String email = request.getEmail().trim().toLowerCase();

        if (userRepository.existsByUsername(username)) {
            throw new DuplicateResourceException(
                    "This username is already taken.");
        }

        if (userRepository.existsByEmail(email)) {
            throw new DuplicateResourceException(
                    "An account with this email already exists.");
        }

        String mobile = request.getMobileNumber() == null
                || request.getMobileNumber().isBlank()
                ? null
                : request.getMobileNumber().trim();

        User saved = userRepository.save(
                User.builder()
                        .username(username)
                        .email(email)
                        .password(passwordEncoder.encode(request.getPassword()))
                        .mobileNumber(mobile)
                        .role("STUDENT")
                        .enabled(true)
                        .build()
        );

        return buildAuthResponse(saved);
    }

    private AuthResponse buildAuthResponse(User user) {
        return AuthResponse.builder()
                .token(jwtService.generateToken(user))
                .tokenType("Bearer")
                .expiresIn(jwtService.getExpirationSeconds())
                .user(userMapper.toResponse(user))
                .build();
    }
}
