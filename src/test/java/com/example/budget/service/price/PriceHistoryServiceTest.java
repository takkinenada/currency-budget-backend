package com.example.budget.service.price;

import com.example.budget.model.*;
import com.example.budget.repository.ComponentPriceHistoryRepository;
import com.example.budget.repository.PcComponentRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PriceHistoryServiceTest {

    @Mock PcComponentRepository componentRepository;
    @Mock ComponentPriceHistoryRepository historyRepository;

    @Test
    void calculatesAnalyticsAndNearLowestWithin5Percent() {
        PcComponent gpu = new PcComponent(
                ComponentType.GPU, "RTX 4060", "NVIDIA", new BigDecimal("10400.00"),
                null, null, 115, null, 240, 75, 65, 80
        );
        ReflectionTestUtils.setField(gpu, "id", 1L);

        Instant now = Instant.now();
        ComponentPriceHistory p1 = new ComponentPriceHistory(gpu, new BigDecimal("12000.00"), StoreType.ROZETKA, now.minus(10, ChronoUnit.DAYS));
        ComponentPriceHistory p2 = new ComponentPriceHistory(gpu, new BigDecimal("10000.00"), StoreType.COMFY, now.minus(5, ChronoUnit.DAYS));
        ComponentPriceHistory p3 = new ComponentPriceHistory(gpu, new BigDecimal("10400.00"), StoreType.ROZETKA, now.minus(1, ChronoUnit.DAYS));

        when(componentRepository.findById(1L)).thenReturn(Optional.of(gpu));
        when(historyRepository.findByComponentIdAndRecordedDateBetweenOrderByRecordedAtAsc(eq(1L), any(), any()))
                .thenReturn(List.of(p1, p2, p3));

        PriceHistoryService service = new PriceHistoryService(componentRepository, historyRepository);
        PriceHistoryService.PriceHistoryResponse res = service.getPriceHistory(1L, 30).orElseThrow();

        assertThat(res.points()).hasSize(3);
        assertThat(res.minPrice()).isEqualByComparingTo("10000.00");
        assertThat(res.maxPrice()).isEqualByComparingTo("12000.00");
        assertThat(res.avgPrice()).isEqualByComparingTo("10800.00");
        assertThat(res.changePercent()).isEqualByComparingTo("-13.33");
        // 10400 знаходиться в межах +4% від мінімуму 10000 -> true
        assertThat(res.isNearLowest()).isTrue();
    }

    @Test
    void handlesEmptyHistoryGracefully() {
        PcComponent cpu = new PcComponent(
                ComponentType.CPU, "Ryzen 5 7500F", "AMD", new BigDecimal("5200.00"),
                "AM5", MemoryType.DDR5, 65, null, null, 80, 75, 85
        );
        ReflectionTestUtils.setField(cpu, "id", 2L);

        when(componentRepository.findById(2L)).thenReturn(Optional.of(cpu));
        when(historyRepository.findByComponentIdAndRecordedDateBetweenOrderByRecordedAtAsc(eq(2L), any(), any()))
                .thenReturn(List.of());

        PriceHistoryService service = new PriceHistoryService(componentRepository, historyRepository);
        PriceHistoryService.PriceHistoryResponse res = service.getPriceHistory(2L, 7).orElseThrow();

        assertThat(res.points()).isEmpty();
        assertThat(res.minPrice()).isNull();
        assertThat(res.maxPrice()).isNull();
        assertThat(res.avgPrice()).isNull();
        assertThat(res.changePercent()).isEqualByComparingTo("0.00");
        assertThat(res.isNearLowest()).isFalse();
    }
}