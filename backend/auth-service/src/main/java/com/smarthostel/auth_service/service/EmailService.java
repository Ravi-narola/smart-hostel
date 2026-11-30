package com.smarthostel.auth_service.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/**
 * Sends the password-reset OTP.
 *
 * If SMTP is not configured (spring.mail.host missing) the OTP is
 * printed in the auth-service console instead, so you can still test
 * the whole forgot-password flow on your laptop.
 */
@Service
public class EmailService {

    private static final Logger log =
            LoggerFactory.getLogger(EmailService.class);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${app.mail.from:no-reply@smarthostel.local}")
    private String from;

    @Value("${app.auth.log-otp-when-mail-unavailable:true}")
    private boolean logOtpWhenMailUnavailable;

    public EmailService(ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.mailSenderProvider = mailSenderProvider;
    }

    public void sendPasswordResetOtp(
            String to,
            String username,
            String otp,
            int validMinutes) {

        JavaMailSender sender = mailSenderProvider.getIfAvailable();

        if (sender == null) {
            logOtp(to, otp, "SMTP is not configured");
            return;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(from);
            message.setTo(to);
            message.setSubject("Smart Hostel - Password reset OTP");
            message.setText(
                    "Hello " + username + ",\n\n"
                            + "Your password reset OTP is: " + otp + "\n\n"
                            + "It is valid for " + validMinutes + " minutes.\n"
                            + "If you did not request this, please ignore this email.\n\n"
                            + "- Smart Hostel"
            );

            sender.send(message);

        } catch (Exception e) {
            log.error("Could not send OTP email to {}: {}", to, e.getMessage());
            logOtp(to, otp, "Email sending failed");
        }
    }

    private void logOtp(String to, String otp, String reason) {
        if (logOtpWhenMailUnavailable) {
            log.warn("{}. DEV MODE - password reset OTP for {} is {}",
                    reason, to, otp);
        } else {
            log.warn("{}. OTP for {} was not delivered.", reason, to);
        }
    }
}
