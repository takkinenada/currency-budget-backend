package com.example.budget.web;

import com.example.budget.model.ComponentType;
import com.example.budget.model.MemoryType;
import com.example.budget.model.PcComponent;
import com.example.budget.repository.PcComponentRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class CompatibilityControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired PcComponentRepository componentRepository;

    @Test
    void filtersMotherboardsBySocketRamTypeAndFormFactor() throws Exception {
        // Очікуємо, що для AM5 + DDR5 + Micro-ATX корпусу НЕ пройде ATX плата та AM4 плати
        mockMvc.perform(get("/api/components/compatible")
                        .param("type", "MOTHERBOARD")
                        .param("socket", "AM5")
                        .param("ramType", "DDR5")
                        .param("formFactor", "Micro-ATX"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", not(empty())))
                .andExpect(jsonPath("$[*].socket", everyItem(equalToIgnoringCase("AM5"))))
                .andExpect(jsonPath("$[*].ramType", everyItem(is("DDR5"))))
                .andExpect(jsonPath("$[*].formFactor", everyItem(not(equalToIgnoringCase("ATX")))));
    }

    @Test
    void filtersPsuByMinWattageAndCalculatesHeadroom() throws Exception {
        mockMvc.perform(get("/api/components/compatible")
                        .param("type", "PSU")
                        .param("minWattage", "650")
                        .param("baseTdpWatts", "350"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", not(empty())))
                .andExpect(jsonPath("$[0].psuWattage", greaterThanOrEqualTo(650)))
                .andExpect(jsonPath("$[0].estimatedTdpWatts").value(350))
                .andExpect(jsonPath("$[0].psuHeadroomWatts", greaterThanOrEqualTo(300)));
    }

    @Test
    void compatibilityCheckEndpointReturnsPowerAndValidation() throws Exception {
        List<PcComponent> cpus = componentRepository.findByTypeAndInStockTrue(ComponentType.CPU);
        PcComponent cpu = cpus.stream()
                .filter(c -> c.getSocket() != null && c.getMemoryType() == MemoryType.DDR5)
                .findFirst()
                .orElseThrow();
        PcComponent mb = componentRepository.findByTypeAndInStockTrue(ComponentType.MOTHERBOARD).stream()
                .filter(m -> cpu.getSocket().equalsIgnoreCase(m.getSocket()) && m.getMemoryType() == MemoryType.DDR5)
                .findFirst()
                .orElseThrow();
        PcComponent psu = componentRepository.findByTypeAndInStockTrue(ComponentType.PSU).stream()
                .filter(p -> p.getTdpWatts() != null && p.getTdpWatts() >= 600)
                .findFirst()
                .orElseThrow();

        String body = """
                {
                  "componentIds": [%d, %d, %d]
                }
                """.formatted(cpu.getId(), mb.getId(), psu.getId());

        mockMvc.perform(post("/api/components/compatibility/check")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.compatible").value(true))
                .andExpect(jsonPath("$.estimatedTdpWatts", greaterThan(100)))
                .andExpect(jsonPath("$.psuWattage").value(psu.getTdpWatts()))
                .andExpect(jsonPath("$.psuHeadroomWatts", greaterThan(0)));
    }
}