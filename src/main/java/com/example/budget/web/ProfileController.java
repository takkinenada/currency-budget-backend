package com.example.budget.web;

import com.example.budget.model.User;
import com.example.budget.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.Map;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public ProfileController(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping
    public ResponseEntity<?> getProfile(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        User user = userRepository.findByEmail(principal.getName()).orElseThrow();
        return ResponseEntity.ok(ProfileResponse.from(user));
    }

    @PatchMapping
    public ResponseEntity<?> updateNamePatch(@RequestBody UpdateNameRequest request, Principal principal) {
        return updateNameInternal(request, principal);
    }

    @PutMapping("/name")
    public ResponseEntity<?> updateNamePut(@RequestBody UpdateNameRequest request, Principal principal) {
        return updateNameInternal(request, principal);
    }

    private ResponseEntity<?> updateNameInternal(UpdateNameRequest request, Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        String rawName = request != null ? request.name() : null;
        String trimmed = rawName != null ? rawName.trim() : "";

        if (trimmed.length() < 2 || trimmed.length() > 50) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Ім'я користувача має містити від 2 до 50 символів"
            ));
        }

        // Беремо користувача виключно з JWT Principal
        User user = userRepository.findByEmail(principal.getName()).orElseThrow();
        user.setName(trimmed);
        userRepository.save(user);

        return ResponseEntity.ok(ProfileResponse.from(user));
    }

    @PutMapping("/password")
    public ResponseEntity<?> changePassword(@RequestBody ChangePasswordRequest request, Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        String currentPassword = request != null ? request.resolvedCurrentPassword() : null;
        String newPassword = request != null ? request.newPassword() : null;

        if (currentPassword == null || currentPassword.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Вкажіть поточний пароль"
            ));
        }

        User user = userRepository.findByEmail(principal.getName()).orElseThrow();

        // Перевірка поточного пароля через PasswordEncoder
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "message", "Невірний поточний пароль"
            ));
        }

        if (!isStrongPassword(newPassword)) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Новий пароль має містити щонайменше 8 символів, хоча б одну літеру та одну цифру"
            ));
        }

        if (passwordEncoder.matches(newPassword, user.getPasswordHash())) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Новий пароль має відрізнятися від поточного"
            ));
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        return ResponseEntity.ok(Map.of("message", "Пароль успішно змінено"));
    }

    private static boolean isStrongPassword(String password) {
        if (password == null || password.length() < 8) {
            return false;
        }
        boolean hasLetter = password.chars().anyMatch(Character::isLetter);
        boolean hasDigit = password.chars().anyMatch(Character::isDigit);
        return hasLetter && hasDigit;
    }

    public record UpdateNameRequest(String name) {}

    public record ChangePasswordRequest(String currentPassword, String oldPassword, String newPassword) {
        public String resolvedCurrentPassword() {
            return currentPassword != null ? currentPassword : oldPassword;
        }
    }

    public record ProfileResponse(Long id, String email, String name, LocalDateTime createdAt) {
        public static ProfileResponse from(User user) {
            return new ProfileResponse(user.getId(), user.getEmail(), user.getName(), user.getCreatedAt());
        }
    }
}
