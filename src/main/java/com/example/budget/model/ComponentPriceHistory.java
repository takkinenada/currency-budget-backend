package com.example.budget.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

@Entity
@Table(
        name = "component_price_history",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uq_component_price_history_day",
                        columnNames = {"component_id", "recorded_date", "price_uah"}
                )
        },
        indexes = {
                @Index(name = "idx_price_history_component_date", columnList = "component_id, recorded_date"),
                @Index(name = "idx_price_history_component_at", columnList = "component_id, recorded_at")
        }
)
public class ComponentPriceHistory {

    private static final ZoneId KYIV_ZONE = ZoneId.of("Europe/Kyiv");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "component_id", nullable = false)
    private PcComponent component;

    @Column(name = "price_uah", nullable = false, precision = 19, scale = 2)
    private BigDecimal priceUah;

    @Enumerated(EnumType.STRING)
    @Column(name = "store_name", length = 32)
    private StoreType storeName;

    @Column(name = "recorded_date", nullable = false)
    private LocalDate recordedDate;

    @Column(name = "recorded_at", nullable = false)
    private Instant recordedAt;

    protected ComponentPriceHistory() {
    }

    public ComponentPriceHistory(PcComponent component, BigDecimal priceUah, StoreType storeName, Instant recordedAt) {
        this.component = component;
        this.priceUah = priceUah;
        this.storeName = storeName;
        this.recordedAt = recordedAt != null ? recordedAt : Instant.now();
        this.recordedDate = LocalDate.ofInstant(this.recordedAt, KYIV_ZONE);
    }

    public Long getId() { return id; }
    public PcComponent getComponent() { return component; }
    public BigDecimal getPriceUah() { return priceUah; }
    public StoreType getStoreName() { return storeName; }
    public LocalDate getRecordedDate() { return recordedDate; }
    public Instant getRecordedAt() { return recordedAt; }
}