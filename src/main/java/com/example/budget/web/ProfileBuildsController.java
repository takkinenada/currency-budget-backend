package com.example.budget.web;

import com.example.budget.build.BuildPowerAndCompatibilityService;
import com.example.budget.model.*;
import com.example.budget.repository.PcComponentRepository;
import com.example.budget.repository.SavedBuildRepository;
import com.example.budget.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.security.Principal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api/profile")
public class ProfileBuildsController {

    private final SavedBuildRepository savedBuildRepository;
    private final UserRepository userRepository;
    private final PcComponentRepository componentRepository;
    private final BuildPowerAndCompatibilityService compatibilityService;

    public ProfileBuildsController(
            SavedBuildRepository savedBuildRepository,
            UserRepository userRepository,
            PcComponentRepository componentRepository,
            BuildPowerAndCompatibilityService compatibilityService
    ) {
        this.savedBuildRepository = savedBuildRepository;
        this.userRepository = userRepository;
        this.componentRepository = componentRepository;
        this.compatibilityService = compatibilityService;
    }

    @PostMapping("/builds")
    public ResponseEntity<?> saveBuild(@RequestBody SaveBuildRequest request, Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).body("Не авторизовано");
        }

        List<PcComponent> components = new ArrayList<>();
        if (request.componentIds() != null) {
            for (Long componentId : request.componentIds()) {
                PcComponent component = componentRepository.findById(componentId)
                        .orElseThrow(() -> new IllegalArgumentException("Компонент не знайдено: " + componentId));
                components.add(component);
            }
        }

        BuildPowerAndCompatibilityService.CompatibilityCheckResult check = compatibilityService.validate(components);
        if (!check.compatible()) {
            return ResponseEntity.badRequest().body("Помилка сумісності: " + String.join("; ", check.issues()));
        }

        User user = userRepository.findByEmail(principal.getName()).orElseThrow();

        SavedBuild build = new SavedBuild();
        build.setUser(user);
        build.setTitle(request.title() != null ? request.title() : "Моя збірка ПК");
        build.setScenario(request.scenario() != null ? request.scenario() : "GAMING");

        BigDecimal totalSavedPrice = BigDecimal.ZERO;

        for (PcComponent component : components) {
            SavedBuildItem item = new SavedBuildItem();
            item.setSavedBuild(build);
            item.setComponent(component);
            item.setCategory(component.getType() != null ? component.getType().name() : "UNKNOWN");
            item.setSavedPriceUah(component.getPriceUah());

            build.getItems().add(item);
            totalSavedPrice = totalSavedPrice.add(component.getPriceUah());
        }

        build.setTotalSavedPriceUah(totalSavedPrice);
        savedBuildRepository.save(build);

        return ResponseEntity.ok("Збірку успішно збережено");
    }

    @GetMapping("/builds")
    public ResponseEntity<List<BuildTrackerResponse>> getMyBuilds(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).build();
        }
        User user = userRepository.findByEmail(principal.getName()).orElseThrow();
        List<SavedBuild> builds = savedBuildRepository.findByUser(user);

        List<BuildTrackerResponse> response = builds.stream().map(b -> {
            BigDecimal currentTotal = BigDecimal.ZERO;
            List<ItemTrackerDto> itemDtos = new ArrayList<>();
            List<PcComponent> buildComponents = new ArrayList<>();

            for (SavedBuildItem item : b.getItems()) {
                PcComponent c = item.getComponent();
                if (c != null) {
                    buildComponents.add(c);
                }

                BigDecimal currentPrice = c != null ? c.getPriceUah() : item.getSavedPriceUah();
                BigDecimal itemDiff = currentPrice.subtract(item.getSavedPriceUah());
                currentTotal = currentTotal.add(currentPrice);

                itemDtos.add(new ItemTrackerDto(
                        c != null ? c.getId() : null,
                        c != null ? c.getName() : "Невідомо",
                        item.getCategory(),
                        item.getSavedPriceUah(),
                        currentPrice,
                        itemDiff,
                        c != null ? c.getSocket() : null,
                        c != null ? c.getMemoryType() : null,
                        c != null ? c.getFormFactor() : null,
                        c != null ? BuildPowerAndCompatibilityService.componentTdpWatts(c) : null,
                        c != null ? BuildPowerAndCompatibilityService.componentPsuWattage(c) : null
                ));
            }

            BigDecimal totalDiff = currentTotal.subtract(b.getTotalSavedPriceUah());
            BuildPowerAndCompatibilityService.PowerSummary power = compatibilityService.calculatePower(buildComponents);

            return new BuildTrackerResponse(
                    b.getId(),
                    b.getTitle(),
                    b.getScenario(),
                    b.getTotalSavedPriceUah(),
                    currentTotal,
                    totalDiff,
                    power.estimatedTdpWatts(),
                    power.psuHeadroomWatts(),
                    b.getCreatedAt(),
                    itemDtos
            );
        }).toList();

        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/builds/{id}")
    public ResponseEntity<?> deleteBuild(@PathVariable Long id, Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).build();
        }
        User user = userRepository.findByEmail(principal.getName()).orElseThrow();
        SavedBuild build = savedBuildRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Збірку не знайдено"));

        if (!build.getUser().getId().equals(user.getId())) {
            return ResponseEntity.status(403).body("Доступ заборонено");
        }

        savedBuildRepository.delete(build);
        return ResponseEntity.ok("Збірку видалено");
    }

    public record SaveBuildRequest(String title, String scenario, List<Long> componentIds) {}

    public record ItemTrackerDto(
            Long componentId,
            String componentName,
            String category,
            BigDecimal savedPriceUah,
            BigDecimal currentPriceUah,
            BigDecimal priceDiffUah,
            String socket,
            MemoryType ramType,
            String formFactor,
            Integer tdpWatts,
            Integer psuWattage
    ) {}

    public record BuildTrackerResponse(
            Long buildId,
            String title,
            String scenario,
            BigDecimal savedTotalPriceUah,
            BigDecimal currentTotalPriceUah,
            BigDecimal priceDiffUah,
            Integer estimatedTdpWatts,
            Integer psuHeadroomWatts,
            LocalDateTime createdAt,
            List<ItemTrackerDto> items
    ) {}
}