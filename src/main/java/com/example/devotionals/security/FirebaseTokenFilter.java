package com.example.devotionals.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.FirebaseToken;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Map;

/**
 * Verifies the "Authorization: Bearer <Firebase ID token>" header on every /api/** request
 * and, on success, stashes the verified {@link FirebaseToken} as a request attribute for
 * {@link RequestUserArgumentResolver} to pick up. Requests without a valid token are
 * rejected with 401 before reaching any controller.
 */
@Component
public class FirebaseTokenFilter extends OncePerRequestFilter {

    public static final String FIREBASE_TOKEN_ATTR = "firebaseToken";

    private final ObjectMapper om = new ObjectMapper();

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        // CORS preflight requests carry no Authorization header and must reach Spring's
        // CORS handling (in DispatcherServlet) unauthenticated, or the browser sees the
        // resulting 401 as a failed preflight and reports it as a CORS error.
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        String path = request.getRequestURI();
        return !path.startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {

        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            unauthorized(response, "Missing Authorization: Bearer <token> header");
            return;
        }

        String idToken = header.substring("Bearer ".length()).trim();
        try {
            FirebaseToken decoded = FirebaseAuth.getInstance().verifyIdToken(idToken);
            request.setAttribute(FIREBASE_TOKEN_ATTR, decoded);
            chain.doFilter(request, response);
        } catch (FirebaseAuthException e) {
            unauthorized(response, "Invalid or expired token");
        } catch (IllegalStateException e) {
            // FirebaseApp failed to initialize (see FirebaseConfig logs)
            unauthorized(response, "Auth service unavailable");
        }
    }

    private void unauthorized(HttpServletResponse response, String message) throws IOException {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.getWriter().write(om.writeValueAsString(Map.of("error", message)));
    }
}
