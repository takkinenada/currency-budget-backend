package com.example.budget.repository;

import com.example.budget.model.ComponentPriceHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ComponentPriceHistoryRepository extends JpaRepository<ComponentPriceHistory, Long> {

    List<ComponentPriceHistory> findByComponentIdOrderByRecordedAtAsc(Long componentId);

    List<ComponentPriceHistory> findByComponentIdAndRecordedDateBetweenOrderByRecordedAtAsc(
            Long componentId, LocalDate from, LocalDate to
    );

    List<ComponentPriceHistory> findByComponentIdAndRecordedAtBetweenOrderByRecordedAtAsc(
            Long componentId, Instant from, Instant to
    );

    boolean existsByComponentIdAndRecordedDateAndPriceUah(
            Long componentId, LocalDate recordedDate, BigDecimal priceUah
    );

    Optional<ComponentPriceHistory> findTopByComponentIdOrderByRecordedAtDesc(Long componentId);
}