package com.smarthostel.auth_service.service;

import com.smarthostel.auth_service.dto.UserRequest;
import com.smarthostel.auth_service.entity.User;
import com.smarthostel.auth_service.exception.BadRequestException;
import com.smarthostel.auth_service.exception.DuplicateResourceException;
import com.smarthostel.auth_service.exception.ResourceNotFoundException;
import com.smarthostel.auth_service.mapper.UserMapper;
import com.smarthostel.auth_service.repository.PasswordResetTokenRepository;
import com.smarthostel.auth_service.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserMapper userMapper;

    @Override
    public User createUser(UserRequest request) {

        if (request.getPassword() == null
                || request.getPassword().isBlank()) {
            throw new BadRequestException("Password is required");
        }

        User user = userMapper.toEntity(request);

        if (userRepository.existsByUsername(user.getUsername())) {
            throw new DuplicateResourceException(
                    "Username already exists: " + user.getUsername());
        }

        if (userRepository.existsByEmail(user.getEmail())) {
            throw new DuplicateResourceException(
                    "Email already exists: " + user.getEmail());
        }

        user.setPassword(passwordEncoder.encode(user.getPassword()));

        return userRepository.save(user);
    }

    @Override
    public User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with id: " + id));
    }

    @Override
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @Override
    public User getUserByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with username: " + username));
    }

    @Override
    public User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with email: " + email));
    }

    @Override
    public User updateUser(Long id, UserRequest request) {

        User existing = getUserById(id);

        String username = request.getUsername().trim();
        String email = request.getEmail().trim().toLowerCase();

        userRepository.findByUsername(username)
                .filter(other -> !other.getId().equals(id))
                .ifPresent(other -> {
                    throw new DuplicateResourceException(
                            "Username already exists: " + username);
                });

        userRepository.findByEmail(email)
                .filter(other -> !other.getId().equals(id))
                .ifPresent(other -> {
                    throw new DuplicateResourceException(
                            "Email already exists: " + email);
                });

        existing.setUsername(username);
        existing.setEmail(email);
        existing.setMobileNumber(
                request.getMobileNumber() == null
                        || request.getMobileNumber().isBlank()
                        ? null
                        : request.getMobileNumber().trim());
        existing.setRole(request.getRole().trim().toUpperCase());

        if (request.getEnabled() != null) {
            existing.setEnabled(request.getEnabled());
        }

        // blank password = keep the old one
        if (request.getPassword() != null
                && !request.getPassword().isBlank()) {
            existing.setPassword(
                    passwordEncoder.encode(request.getPassword()));
        }

        return userRepository.save(existing);
    }

    @Override
    @Transactional
    public void deleteUser(Long id) {

        User user = getUserById(id);

        tokenRepository.deleteByUserId(user.getId());
        userRepository.delete(user);
    }
}
