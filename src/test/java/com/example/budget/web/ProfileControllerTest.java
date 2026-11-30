package com.example.budget.web;

import com.example.budget.model.User;
import com.example.budget.repository.UserRepository;
import com.example.budget.security.JwtTokenProvider;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ProfileControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired UserRepository userRepository;
    @Autowired PasswordEncoder passwordEncoder;
    @Autowired JwtTokenProvider jwtTokenProvider;

    @Test
    void profileEndpointsRequireAuthentication() throws Exception {
        mockMvc.perform(patch("/api/profile")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Alex\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(put("/api/profile/password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"Pass1234\",\"newPassword\":\"NewPass123\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void updateNameValidatesLengthAndUpdatesCurrentUser() throws Exception {
        String token = createTestUserAndToken("profile1@test.com", "Pass1234");

        // Занадто коротке ім'я -> 400
        mockMvc.perform(patch("/api/profile")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"A\"}"))
                .andExpect(status().isBadRequest());

        // Валідне ім'я -> 200 і оновлений профіль
        mockMvc.perform(patch("/api/profile")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Максим\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("profile1@test.com"))
                .andExpect(jsonPath("$.name").value("Максим"));
    }

    @Test
    void changePasswordChecksCurrentAndComplexity() throws Exception {
        String token = createTestUserAndToken("profile2@test.com", "OldPass123");

        // Невірний поточний пароль -> 403
        mockMvc.perform(put("/api/profile/password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"Wrong123\",\"newPassword\":\"NewPass123\"}"))
                .andExpect(status().isForbidden());

        // Слабкий новий пароль (без літер / короткий) -> 400
        mockMvc.perform(put("/api/profile/password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"OldPass123\",\"newPassword\":\"1234567\"}"))
                .andExpect(status().isBadRequest());

        // Коректна зміна -> 200
        mockMvc.perform(put("/api/profile/password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"OldPass123\",\"newPassword\":\"NewPass123\"}"))
                .andExpect(status().isOk());

        User updated = userRepository.findByEmail("profile2@test.com").orElseThrow();
        assertThat(passwordEncoder.matches("NewPass123", updated.getPasswordHash())).isTrue();
    }

    private String createTestUserAndToken(String email, String rawPassword) {
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        userRepository.save(user);

        org.springframework.security.core.userdetails.User details =
                new org.springframework.security.core.userdetails.User(
                        email, user.getPasswordHash(), java.util.List.of());
        return jwtTokenProvider.generateToken(details);
    }
}