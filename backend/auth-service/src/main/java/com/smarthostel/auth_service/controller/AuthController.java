package com.smarthostel.auth_service.controller;

import com.smarthostel.auth_service.dto.UserRequest;
import com.smarthostel.auth_service.dto.UserResponse;
import com.smarthostel.auth_service.entity.User;
import com.smarthostel.auth_service.mapper.UserMapper;
import com.smarthostel.auth_service.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * User management. Access: ADMIN / WARDEN (or student-service through
 * the internal secret). Responses never contain the password.
 */
@RestController
@RequestMapping("/api/auth/users")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UserMapper userMapper;

    @GetMapping
    public ResponseEntity<List<UserResponse>> getAllUsers() {
        return ResponseEntity.ok(
                authService.getAllUsers()
                        .stream()
                        .map(userMapper::toResponse)
                        .toList()
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getUserById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                userMapper.toResponse(authService.getUserById(id)));
    }

    @GetMapping("/username/{username}")
    public ResponseEntity<UserResponse> getUserByUsername(
            @PathVariable String username) {

        return ResponseEntity.ok(
                userMapper.toResponse(authService.getUserByUsername(username)));
    }

    @GetMapping("/email/{email}")
    public ResponseEntity<UserResponse> getUserByEmail(
            @PathVariable String email) {

        return ResponseEntity.ok(
                userMapper.toResponse(authService.getUserByEmail(email)));
    }

    @PostMapping
    public ResponseEntity<UserResponse> createUser(
            @Valid @RequestBody UserRequest request) {

        User created = authService.createUser(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(userMapper.toResponse(created));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UserRequest request) {

        return ResponseEntity.ok(
                userMapper.toResponse(authService.updateUser(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {

        authService.deleteUser(id);

        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/username/{username}")
    public ResponseEntity<Void> deleteUserByUsername(
            @PathVariable String username) {

        User user = authService.getUserByUsername(username);

        authService.deleteUser(user.getId());

        return ResponseEntity.noContent().build();
    }
}
