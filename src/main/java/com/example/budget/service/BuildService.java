package com.example.budget.service;

import com.example.budget.build.*;
import com.example.budget.dto.BuildRequest;
import com.example.budget.dto.BuildResponse;
import com.example.budget.dto.BuildResultResponse;
import com.example.budget.model.ComponentOffer;
import com.example.budget.model.Currency;
import com.example.budget.model.PcComponent;
import com.example.budget.repository.ComponentOfferRepository;
import com.example.budget.repository.PcComponentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class BuildService {

    private final PcComponentRepository repository;
    private final CurrencyConversionService conversion;
    private final ComponentOfferRepository offerRepository;
    private final BuildGenerator generator = new BuildGenerator();

    @Autowired
    public BuildService(
            PcComponentRepository repository,
            CurrencyConversionService conversion,
            ComponentOfferRepository offerRepository
    ) {
        this.repository = repository;
        this.conversion = conversion;
        this.offerRepository = offerRepository;
    }

    /** Конструктор для зворотної сумісності зі старими тестами. */
    public BuildService(PcComponentRepository repository, CurrencyConversionService conversion) {
        this(repository, conversion, null);
    }

    @Transactional(readOnly = true)
    public BuildResultResponse generate(BuildRequest request) {
        BigDecimal budgetUah = conversion.convert(request.budget(), request.currency(), Currency.UAH);

        List<PcComponent> catalog = repository.findAll();
        applyBestInStockOffers(catalog);

        List<GeneratedBuild> generated = generator.generate(
                catalog, budgetUah, ComponentFilter.of(request.brands()));

        if (generated.isEmpty()) {
            throw new NoBuildPossibleException(
                    "Не вдалося скласти сумісну збірку за таким бюджетом і брендами. "
                            + "Збільште бюджет або приберіть частину обмежень за брендами.");
        }

        List<BuildResponse> builds = generated.stream()
                .map(g -> toResponse(g, request.currency()))
                .toList();
        return new BuildResultResponse(request.budget(), request.currency(), budgetUah, builds);
    }

    private void applyBestInStockOffers(List<PcComponent> catalog) {
        if (offerRepository == null) {
            return;
        }
        Map<Long, List<ComponentOffer>> offersByComponentId = offerRepository.findAll().stream()
                .filter(o -> o.getComponent() != null && o.getComponent().getId() != null)
                .collect(Collectors.groupingBy(o -> o.getComponent().getId()));

        for (PcComponent c : catalog) {
            List<ComponentOffer> offers = offersByComponentId.get(c.getId());
            if (offers == null || offers.isEmpty()) {
                continue;
            }
            Optional<ComponentOffer> bestOffer = offers.stream()
                    .filter(ComponentOffer::isInStock)
                    .min(Comparator.comparing(ComponentOffer::getPriceUah));

            if (bestOffer.isPresent()) {
                ComponentOffer best = bestOffer.get();
                c.setInStock(true);
                c.setPriceUah(best.getPriceUah());
                c.setShopUrl(best.getProductUrl());
                c.setStoreName(best.getStoreName());
            } else {
                c.setInStock(false);
            }
        }
    }

    private BuildResponse toResponse(GeneratedBuild generated, Currency currency) {
        PcBuild build = generated.build();
        BuildPowerAndCompatibilityService.PowerSummary power = powerService.calculatePower(build.parts());

        List<BuildResponse.Part> parts = build.parts().stream()
                .map(c -> new BuildResponse.Part(
                        c.getId(),
                        c.getType(),
                        c.getName(),
                        c.getShortSpec(),
                        c.getBrand(),
                        c.getStoreName(),
                        c.isInStock(),
                        c.getShopUrl(),
                        buildAffiliatePath(c.getId()),
                        conversion.convert(c.getPriceUah(), Currency.UAH, currency),
                        c.getPriceUah(),
                        c.getSocket(),
                        c.getMemoryType(),
                        c.getFormFactor(),
                        BuildPowerAndCompatibilityService.componentTdpWatts(c),
                        BuildPowerAndCompatibilityService.componentPsuWattage(c)))
                .toList();

        return new BuildResponse(
                generated.profile(),
                generated.profile().title(),
                generated.profile().description(),
                parts,
                conversion.convert(build.totalPrice(), Currency.UAH, currency),
                build.totalPrice(),
                round1(build.performanceScore()),
                round1(build.techScore()),
                power.estimatedTdpWatts(),
                power.psuHeadroomWatts());
    }

    private static String buildAffiliatePath(Long componentId) {
        return componentId != null ? "/api/affiliate/go/" + componentId : null;
    }

    private static double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
    private final BuildPowerAndCompatibilityService powerService = new BuildPowerAndCompatibilityService();
}