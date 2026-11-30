package com.smarthostel.auth_service.service;

import com.smarthostel.auth_service.entity.PasswordResetToken;
import com.smarthostel.auth_service.entity.User;
import com.smarthostel.auth_service.exception.BadRequestException;
import com.smarthostel.auth_service.repository.PasswordResetTokenRepository;
import com.smarthostel.auth_service.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class PasswordResetService {

    private static final String INVALID_OTP =
            "Invalid or expired OTP. Please request a new one.";

    private static final int RESEND_COOLDOWN_SECONDS = 60;

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    private final SecureRandom random = new SecureRandom();

    @Value("${app.auth.otp-valid-minutes:10}")
    private int otpValidMinutes;

    @Value("${app.auth.otp-max-attempts:5}")
    private int maxAttempts;

    public PasswordResetService(
            UserRepository userRepository,
            PasswordResetTokenRepository tokenRepository,
            PasswordEncoder passwordEncoder,
            EmailService emailService) {

        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
    }

    /**
     * Step 1 - user enters email.
     * Always returns normally (even for unknown emails) so that nobody
     * can use this endpoint to find out which emails are registered.
     */
    @Transactional
    public void requestReset(String rawEmail) {

        String email = rawEmail.trim();

        Optional<User> found = userRepository.findByEmail(email);

        if (found.isEmpty() || !Boolean.TRUE.equals(found.get().getEnabled())) {
            return;
        }

        User user = found.get();

        // Resend cooldown - protects against email spamming
        Optional<PasswordResetToken> existing =
                tokenRepository.findByUserId(user.getId());

        if (existing.isPresent()
                && existing.get().getCreatedAt()
                .plusSeconds(RESEND_COOLDOWN_SECONDS)
                .isAfter(LocalDateTime.now())) {
            return;
        }

        tokenRepository.deleteByUserId(user.getId());
        tokenRepository.flush();

        String otp = String.format("%06d", random.nextInt(1_000_000));

        tokenRepository.save(
                PasswordResetToken.builder()
                        .userId(user.getId())
                        .otpHash(passwordEncoder.encode(otp))
                        .expiresAt(LocalDateTime.now().plusMinutes(otpValidMinutes))
                        .attempts(0)
                        .build()
        );

        emailService.sendPasswordResetOtp(
                user.getEmail(),
                user.getUsername(),
                otp,
                otpValidMinutes
        );
    }

    /**
     * Step 2 - user enters email + OTP + new password.
     *
     * noRollbackFor: when the OTP is wrong we throw, but the increased
     * "attempts" counter (or the deleted token) must still be saved.
     */
    @Transactional(noRollbackFor = BadRequestException.class)
    public void resetPassword(
            String rawEmail,
            String otp,
            String newPassword) {

        User user = userRepository.findByEmail(rawEmail.trim())
                .orElseThrow(() -> new BadRequestException(INVALID_OTP));

        PasswordResetToken token = tokenRepository.findByUserId(user.getId())
                .orElseThrow(() -> new BadRequestException(INVALID_OTP));

        if (token.getExpiresAt().isBefore(LocalDateTime.now())) {
            tokenRepository.delete(token);
            throw new BadRequestException(INVALID_OTP);
        }

        if (token.getAttempts() >= maxAttempts) {
            tokenRepository.delete(token);
            throw new BadRequestException(
                    "Too many wrong attempts. Please request a new OTP.");
        }

        if (!passwordEncoder.matches(otp, token.getOtpHash())) {
            token.setAttempts(token.getAttempts() + 1);
            tokenRepository.save(token);
            throw new BadRequestException(INVALID_OTP);
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        tokenRepository.delete(token);
    }
}
