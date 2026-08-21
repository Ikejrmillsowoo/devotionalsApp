package com.example.devotionals.security;

import com.example.devotionals.entity.User;
import com.example.devotionals.repo.UserRepository;
import com.example.devotionals.web.BadRequestException;
import com.google.firebase.auth.FirebaseToken;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.MethodParameter;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.*;

import java.util.UUID;

/**
 * Resolves a {@link RequestUser} controller param from the Firebase ID token that
 * {@link FirebaseTokenFilter} already verified for this request. The Firebase UID is the
 * source of truth for identity; on first sighting of a UID we create the corresponding
 * local {@code users} row (using the email/name Firebase already verified).
 */
@Component
public class RequestUserArgumentResolver implements HandlerMethodArgumentResolver {

    private final UserRepository users;

    public RequestUserArgumentResolver(UserRepository users) {
        this.users = users;
    }

    @Override
    public boolean supportsParameter(MethodParameter parameter) {
        return parameter.getParameterType().equals(RequestUser.class);
    }

    @Override
    @Transactional
    public Object resolveArgument(MethodParameter parameter, ModelAndViewContainer mavContainer,
                                  NativeWebRequest webRequest, WebDataBinderFactory binderFactory) {

        HttpServletRequest req = webRequest.getNativeRequest(HttpServletRequest.class);
        FirebaseToken token = (FirebaseToken) req.getAttribute(FirebaseTokenFilter.FIREBASE_TOKEN_ATTR);
        if (token == null) {
            // Should be unreachable: FirebaseTokenFilter rejects unauthenticated requests before
            // they reach controllers, for every path under /api/**.
            throw new BadRequestException("No authenticated Firebase user on this request");
        }

        User user = users.findByFirebaseUid(token.getUid()).orElseGet(() -> {
            User u = new User(UUID.randomUUID());
            u.setFirebaseUid(token.getUid());
            u.setEmail(token.getEmail());
            u.setDisplayName(token.getName());
            return users.save(u);
        });

        return new RequestUser(user.getId());
    }
}
