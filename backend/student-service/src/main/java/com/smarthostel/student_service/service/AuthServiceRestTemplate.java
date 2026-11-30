package com.smarthostel.student_service.service;

import org.springframework.web.client.RestTemplate;

/**
 * RestTemplate that automatically adds the shared "X-Internal-Secret"
 * header to every call going to the auth-service.
 *
 * auth-service only allows user create / lookup / delete from ADMIN
 * tokens or from a caller that knows this secret.
 *
 * Set the same value in both services:
 *     INTERNAL_SERVICE_SECRET=your-long-random-value
 * (if not set, the development default below is used on both sides)
 */
public final class AuthServiceRestTemplate {

    private static final String DEFAULT_SECRET =
            "smart-hostel-internal-secret-change-me";

    private AuthServiceRestTemplate() {
    }

    public static RestTemplate create(String authServiceUrl) {

        String secret = System.getenv("INTERNAL_SERVICE_SECRET");

        if (secret == null || secret.isBlank()) {
            secret = DEFAULT_SECRET;
        }

        final String headerValue = secret;

        RestTemplate restTemplate = new RestTemplate();

        restTemplate.getInterceptors().add((request, body, execution) -> {

            if (request.getURI().toString().startsWith(authServiceUrl)) {
                request.getHeaders().set("X-Internal-Secret", headerValue);
            }

            return execution.execute(request, body);
        });

        return restTemplate;
    }
}
