package com.smarthostel.auth_service.security;

import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;

/**
 * Authenticates a request in one of two ways:
 *
 *  1. "Authorization: Bearer <jwt>"  - browser users (via API gateway)
 *  2. "X-Internal-Secret: <secret>"  - other microservices
 *     (student-service creates / deletes login accounts).
 *     The gateway strips this header from outside requests.
 *
 * NOTE: this class is deliberately NOT a @Component, it is created in
 * SecurityConfig so that Spring Boot does not register it twice.
 */
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    public static final String INTERNAL_HEADER = "X-Internal-Secret";

    private final JwtService jwtService;
    private final byte[] internalSecret;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            String internalSecret) {

        this.jwtService = jwtService;
        this.internalSecret =
                internalSecret == null
                        ? new byte[0]
                        : internalSecret.getBytes(StandardCharsets.UTF_8);
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain chain) throws ServletException, IOException {

        if (SecurityContextHolder.getContext().getAuthentication() == null) {

            String internal = request.getHeader(INTERNAL_HEADER);
            String header = request.getHeader("Authorization");

            if (internal != null && internalSecret.length > 0
                    && MessageDigest.isEqual(
                    internal.getBytes(StandardCharsets.UTF_8),
                    internalSecret)) {

                setAuthentication("internal-service", "ADMIN");

            } else if (header != null && header.startsWith("Bearer ")) {

                jwtService.parse(header.substring(7).trim())
                        .ifPresent(this::authenticate);
            }
        }

        chain.doFilter(request, response);
    }

    private void authenticate(Claims claims) {
        String role = claims.get("role", String.class);
        setAuthentication(claims.getSubject(), role);
    }

    private void setAuthentication(String principal, String role) {

        String normalized =
                role == null ? "" : role.trim().toUpperCase();

        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(
                        principal,
                        null,
                        List.of(new SimpleGrantedAuthority(
                                "ROLE_" + normalized))
                );

        SecurityContextHolder.getContext()
                .setAuthentication(authentication);
    }
}
