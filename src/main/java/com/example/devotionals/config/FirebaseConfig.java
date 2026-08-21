package com.example.devotionals.config;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;

/**
 * Initializes the Firebase Admin SDK so {@link com.example.devotionals.security.FirebaseTokenFilter}
 * can verify ID tokens issued by the frontend's Firebase Auth client.
 *
 * Credentials resolution order:
 *  1. app.firebase.credentials-path (explicit service-account JSON file path)
 *  2. GOOGLE_APPLICATION_CREDENTIALS env var / other ADC sources (GoogleCredentials.getApplicationDefault())
 */
@Component
public class FirebaseConfig {

    private static final Logger log = LoggerFactory.getLogger(FirebaseConfig.class);

    @Value("${app.firebase.credentials-path:}")
    private String credentialsPath;

    @PostConstruct
    public void init() {
        if (!FirebaseApp.getApps().isEmpty()) {
            return;
        }
        try {
            GoogleCredentials credentials;
            if (credentialsPath != null && !credentialsPath.isBlank()) {
                try (InputStream in = new FileInputStream(credentialsPath)) {
                    credentials = GoogleCredentials.fromStream(in);
                }
            } else {
                credentials = GoogleCredentials.getApplicationDefault();
            }

            FirebaseOptions options = FirebaseOptions.builder()
                    .setCredentials(credentials)
                    .build();
            FirebaseApp.initializeApp(options);
            log.info("Firebase Admin SDK initialized");
        } catch (IOException e) {
            log.error("Failed to initialize Firebase Admin SDK. Set app.firebase.credentials-path " +
                    "or GOOGLE_APPLICATION_CREDENTIALS to a valid service-account JSON file. " +
                    "Authenticated endpoints will reject all requests until this is fixed.", e);
        }
    }
}
