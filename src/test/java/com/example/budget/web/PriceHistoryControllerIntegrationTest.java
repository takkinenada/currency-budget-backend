package com.example.budget.web;

import com.example.budget.model.ComponentPriceHistory;
import com.example.budget.model.PcComponent;
import com.example.budget.model.StoreType;
import com.example.budget.repository.ComponentPriceHistoryRepository;
import com.example.budget.repository.PcComponentRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PriceHistoryControllerIntegrationTest {

    @Autowired MockMvc mockMvc;
    @Autowired PcComponentRepository componentRepository;
    @Autowired ComponentPriceHistoryRepository historyRepository;

    @Test
    void returnsPriceHistoryAndAnalyticsPublicly() throws Exception {
        PcComponent component = componentRepository.findAll().stream().findFirst().orElseThrow();
        BigDecimal current = component.getPriceUah();
        BigDecimal higher = current.add(new BigDecimal("1000.00"));

        Instant now = Instant.now();
        historyRepository.save(new ComponentPriceHistory(component, higher, StoreType.ROZETKA, now.minus(10, ChronoUnit.DAYS)));
        historyRepository.save(new ComponentPriceHistory(component, current, StoreType.ROZETKA, now.minus(2, ChronoUnit.DAYS)));

        mockMvc.perform(get("/api/components/{id}/price-history", component.getId())
                        .param("days", "30"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.componentId").value(component.getId()))
                .andExpect(jsonPath("$.days").value(30))
                .andExpect(jsonPath("$.points.length()").value(2))
                .andExpect(jsonPath("$.points[0].date").isNotEmpty())
                .andExpect(jsonPath("$.points[0].priceUah").isNumber())
                .andExpect(jsonPath("$.minPrice").isNumber())
                .andExpect(jsonPath("$.maxPrice").isNumber())
                .andExpect(jsonPath("$.avgPrice").isNumber())
                .andExpect(jsonPath("$.changePercent").isNumber())
                .andExpect(jsonPath("$.isNearLowest").value(true));
    }

    @Test
    void returns404WhenComponentNotFound() throws Exception {
        mockMvc.perform(get("/api/components/999999/price-history").param("days", "7"))
                .andExpect(status().isNotFound());
    }
}