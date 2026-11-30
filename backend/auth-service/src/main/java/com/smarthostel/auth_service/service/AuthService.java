package com.smarthostel.auth_service.service;

import com.smarthostel.auth_service.dto.UserRequest;
import com.smarthostel.auth_service.entity.User;

import java.util.List;

/** User management (used by admin screen and by student-service). */
public interface AuthService {

    User createUser(UserRequest request);

    User getUserById(Long id);

    User getUserByUsername(String username);

    User getUserByEmail(String email);

    List<User> getAllUsers();

    User updateUser(Long id, UserRequest request);

    void deleteUser(Long id);
}
