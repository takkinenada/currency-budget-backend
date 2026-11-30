package com.example.budget.web;

import com.example.budget.build.BuildPowerAndCompatibilityService;
import com.example.budget.model.*;
import com.example.budget.repository.PcComponentRepository;
import com.example.budget.repository.SavedBuildRepository;
import com.example.budget.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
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

    @GetMapping("/components")
    @Transactional(readOnly = true)
    public ResponseEntity<List<ComponentOptionDto>> getAvailableComponents() {
        List<ComponentOptionDto> components = componentRepository.findAll().stream()
                .map(c -> new ComponentOptionDto(
                        c.getId(),
                        c.getName(),
                        c.getType() != null ? c.getType().name() : "UNKNOWN",
                        c.getPriceUah() != null ? c.getPriceUah() : BigDecimal.ZERO
                ))
                .toList();
        return ResponseEntity.ok(components);
    }

    @PostMapping("/builds")
    @Transactional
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
        build.setTitle(request.title() != null && !request.title().isBlank() ? request.title().trim() : "Моя збірка ПК");
        build.setScenario(request.scenario() != null && !request.scenario().isBlank() ? request.scenario().trim() : "GAMING");

        BigDecimal totalSavedPrice = BigDecimal.ZERO;

        for (PcComponent component : components) {
            BigDecimal componentPrice = component.getPriceUah() != null ? component.getPriceUah() : BigDecimal.ZERO;

            SavedBuildItem item = new SavedBuildItem();
            item.setSavedBuild(build);
            item.setComponent(component);
            item.setCategory(component.getType() != null ? component.getType().name() : "UNKNOWN");
            item.setSavedPriceUah(componentPrice);

            build.getItems().add(item);
            totalSavedPrice = totalSavedPrice.add(componentPrice);
        }

        build.setTotalSavedPriceUah(totalSavedPrice);
        savedBuildRepository.save(build);

        return ResponseEntity.ok("Збірку успішно збережено");
    }

    @GetMapping("/builds")
    @Transactional(readOnly = true)
    public ResponseEntity<List<BuildTrackerResponse>> getMyBuilds(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).build();
        }
        User user = userRepository.findByEmail(principal.getName()).orElseThrow();
        List<SavedBuild> builds = savedBuildRepository.findByUser(user);

        List<BuildTrackerResponse> response = builds.stream()
                .map(this::toTrackerResponse)
                .toList();

        return ResponseEntity.ok(response);
    }

    @PutMapping("/builds/{id}")
    @Transactional
    public ResponseEntity<?> updateBuild(
            @PathVariable Long id,
            @RequestBody SaveBuildRequest request,
            Principal principal
    ) {
        if (principal == null) {
            return ResponseEntity.status(401).body("Не авторизовано");
        }
        User user = userRepository.findByEmail(principal.getName()).orElseThrow();
        SavedBuild build = savedBuildRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Збірку не знайдено"));

        if (!build.getUser().getId().equals(user.getId())) {
            return ResponseEntity.status(403).body("Доступ заборонено");
        }

        if (request.title() != null && !request.title().isBlank()) {
            build.setTitle(request.title().trim());
        }
        if (request.scenario() != null && !request.scenario().isBlank()) {
            build.setScenario(request.scenario().trim());
        }

        if (request.componentIds() != null && !request.componentIds().isEmpty()) {
            List<PcComponent> components = new ArrayList<>();
            for (Long componentId : request.componentIds()) {
                PcComponent component = componentRepository.findById(componentId)
                        .orElseThrow(() -> new IllegalArgumentException("Компонент не знайдено: " + componentId));
                components.add(component);
            }

            BuildPowerAndCompatibilityService.CompatibilityCheckResult check = compatibilityService.validate(components);
            if (!check.compatible()) {
                return ResponseEntity.badRequest().body("Помилка сумісності: " + String.join("; ", check.issues()));
            }

            build.getItems().clear();
            BigDecimal totalSavedPrice = BigDecimal.ZERO;

            for (PcComponent component : components) {
                BigDecimal componentPrice = component.getPriceUah() != null ? component.getPriceUah() : BigDecimal.ZERO;

                SavedBuildItem item = new SavedBuildItem();
                item.setSavedBuild(build);
                item.setComponent(component);
                item.setCategory(component.getType() != null ? component.getType().name() : "UNKNOWN");
                item.setSavedPriceUah(componentPrice);

                build.getItems().add(item);
                totalSavedPrice = totalSavedPrice.add(componentPrice);
            }

            build.setTotalSavedPriceUah(totalSavedPrice);
        }

        SavedBuild saved = savedBuildRepository.save(build);
        return ResponseEntity.ok(toTrackerResponse(saved));
    }

    @DeleteMapping("/builds/{id}")
    @Transactional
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

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<String> handleIllegalArgument(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(ex.getMessage());
    }

    private BuildTrackerResponse toTrackerResponse(SavedBuild b) {
        BigDecimal currentTotal = BigDecimal.ZERO;
        List<ItemTrackerDto> itemDtos = new ArrayList<>();
        List<PcComponent> buildComponents = new ArrayList<>();

        if (b.getItems() != null) {
            for (SavedBuildItem item : b.getItems()) {
                PcComponent c = item.getComponent();
                if (c != null) {
                    buildComponents.add(c);
                }

                BigDecimal savedItemPrice = item.getSavedPriceUah() != null ? item.getSavedPriceUah() : BigDecimal.ZERO;
                BigDecimal currentPrice = (c != null && c.getPriceUah() != null) ? c.getPriceUah() : savedItemPrice;
                BigDecimal itemDiff = currentPrice.subtract(savedItemPrice);
                currentTotal = currentTotal.add(currentPrice);

                itemDtos.add(new ItemTrackerDto(
                        c != null ? c.getId() : null,
                        c != null ? c.getName() : "Невідомо",
                        item.getCategory(),
                        savedItemPrice,
                        currentPrice,
                        itemDiff,
                        c != null ? c.getSocket() : null,
                        c != null ? c.getMemoryType() : null,
                        c != null ? c.getFormFactor() : null,
                        c != null ? BuildPowerAndCompatibilityService.componentTdpWatts(c) : null,
                        c != null ? BuildPowerAndCompatibilityService.componentPsuWattage(c) : null
                ));
            }
        }

        BigDecimal savedTotal = b.getTotalSavedPriceUah() != null ? b.getTotalSavedPriceUah() : currentTotal;
        BigDecimal totalDiff = currentTotal.subtract(savedTotal);

        int estimatedTdp = 0;
        int psuHeadroom = 0;
        if (!buildComponents.isEmpty()) {
            BuildPowerAndCompatibilityService.PowerSummary power = compatibilityService.calculatePower(buildComponents);
            estimatedTdp = power.estimatedTdpWatts();
            psuHeadroom = power.psuHeadroomWatts();
        }

        return new BuildTrackerResponse(
                b.getId(),
                b.getTitle(),
                b.getScenario(),
                savedTotal,
                currentTotal,
                totalDiff,
                estimatedTdp,
                psuHeadroom,
                b.getCreatedAt(),
                itemDtos
        );
    }

    public record ComponentOptionDto(
            Long id,
            String name,
            String category,
            BigDecimal priceUah
    ) {}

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