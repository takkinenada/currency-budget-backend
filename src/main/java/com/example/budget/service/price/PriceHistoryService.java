package com.example.budget.service.price;

import com.example.budget.model.ComponentPriceHistory;
import com.example.budget.model.PcComponent;
import com.example.budget.repository.ComponentPriceHistoryRepository;
import com.example.budget.repository.PcComponentRepository;
import com.fasterxml.jackson.annotation.JsonProperty;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

@Service
public class PriceHistoryService {

    private static final ZoneId KYIV_ZONE = ZoneId.of("Europe/Kyiv");
    private static final BigDecimal NEAR_LOWEST_MULTIPLIER = new BigDecimal("1.05"); // +5% від мінімуму

    private final PcComponentRepository componentRepository;
    private final ComponentPriceHistoryRepository historyRepository;

    public PriceHistoryService(
            PcComponentRepository componentRepository,
            ComponentPriceHistoryRepository historyRepository
    ) {
        this.componentRepository = componentRepository;
        this.historyRepository = historyRepository;
    }

    @Transactional(readOnly = true)
    public Optional<PriceHistoryResponse> getPriceHistory(Long componentId, int days) {
        Optional<PcComponent> componentOpt = componentRepository.findById(componentId);
        if (componentOpt.isEmpty()) {
            return Optional.empty();
        }

        PcComponent component = componentOpt.get();
        LocalDate today = LocalDate.now(KYIV_ZONE);
        LocalDate periodFrom = today.minusDays(days);
        LocalDate thirtyDaysFrom = today.minusDays(30);
        LocalDate fetchFrom = periodFrom.isBefore(thirtyDaysFrom) ? periodFrom : thirtyDaysFrom;

        List<ComponentPriceHistory> allFetched = historyRepository
                .findByComponentIdAndRecordedDateBetweenOrderByRecordedAtAsc(componentId, fetchFrom, today);

        List<PricePointDto> points = allFetched.stream()
                .filter(h -> !h.getRecordedDate().isBefore(periodFrom))
                .map(h -> new PricePointDto(h.getRecordedDate(), h.getPriceUah()))
                .toList();

        // Мінімум за останні 30 днів для розрахунку прапорця isNearLowest
        Optional<BigDecimal> min30Days = allFetched.stream()
                .filter(h -> !h.getRecordedDate().isBefore(thirtyDaysFrom))
                .map(ComponentPriceHistory::getPriceUah)
                .min(BigDecimal::compareTo);

        BigDecimal currentPrice = component.getPriceUah();
        boolean isNearLowest = isNearLowestPrice(currentPrice, min30Days.orElse(null));

        if (points.isEmpty()) {
            return Optional.of(new PriceHistoryResponse(
                    component.getId(),
                    component.getName(),
                    days,
                    currentPrice,
                    List.of(),
                    null,
                    null,
                    null,
                    BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP),
                    isNearLowest
            ));
        }

        BigDecimal minPrice = points.stream()
                .map(PricePointDto::priceUah)
                .min(BigDecimal::compareTo)
                .orElse(null);

        BigDecimal maxPrice = points.stream()
                .map(PricePointDto::priceUah)
                .max(BigDecimal::compareTo)
                .orElse(null);

        BigDecimal sum = points.stream()
                .map(PricePointDto::priceUah)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal avgPrice = sum.divide(BigDecimal.valueOf(points.size()), 2, RoundingMode.HALF_UP);

        BigDecimal changePercent = calculateChangePercent(points);

        return Optional.of(new PriceHistoryResponse(
                component.getId(),
                component.getName(),
                days,
                currentPrice,
                points,
                minPrice,
                maxPrice,
                avgPrice,
                changePercent,
                isNearLowest
        ));
    }

    private BigDecimal calculateChangePercent(List<PricePointDto> points) {
        if (points.size() < 2) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        BigDecimal first = points.get(0).priceUah();
        BigDecimal last = points.get(points.size() - 1).priceUah();
        if (first == null || first.compareTo(BigDecimal.ZERO) <= 0 || last == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return last.subtract(first)
                .multiply(BigDecimal.valueOf(100))
                .divide(first, 2, RoundingMode.HALF_UP);
    }

    private boolean isNearLowestPrice(BigDecimal currentPrice, BigDecimal min30Days) {
        if (currentPrice == null || min30Days == null || min30Days.compareTo(BigDecimal.ZERO) <= 0) {
            return false;
        }
        BigDecimal threshold = min30Days.multiply(NEAR_LOWEST_MULTIPLIER);
        return currentPrice.compareTo(threshold) <= 0;
    }

    public record PricePointDto(
            LocalDate date,
            BigDecimal priceUah
    ) {}

    public record PriceHistoryResponse(
            Long componentId,
            String componentName,
            int days,
            BigDecimal currentPriceUah,
            List<PricePointDto> points,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            BigDecimal avgPrice,
            BigDecimal changePercent,
            @JsonProperty("isNearLowest") boolean isNearLowest
    ) {}
}