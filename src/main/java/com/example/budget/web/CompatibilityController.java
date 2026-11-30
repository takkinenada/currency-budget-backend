package com.example.budget.web;

import com.example.budget.build.BuildPowerAndCompatibilityService;
import com.example.budget.model.ComponentType;
import com.example.budget.model.MemoryType;
import com.example.budget.model.PcComponent;
import com.example.budget.model.StoreType;
import com.example.budget.repository.PcComponentRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/components")
public class CompatibilityController {

    private final PcComponentRepository componentRepository;
    private final BuildPowerAndCompatibilityService compatibilityService;

    public CompatibilityController(
            PcComponentRepository componentRepository,
            BuildPowerAndCompatibilityService compatibilityService
    ) {
        this.componentRepository = componentRepository;
        this.compatibilityService = compatibilityService;
    }

    @GetMapping("/compatible")
    public ResponseEntity<List<CompatibleComponentDto>> getCompatibleComponents(
            @RequestParam ComponentType type,
            @RequestParam(required = false) String socket,
            @RequestParam(required = false) MemoryType ramType,
            @RequestParam(required = false) MemoryType memoryType,
            @RequestParam(required = false) String formFactor,
            @RequestParam(required = false) Integer minWattage,
            @RequestParam(required = false) Integer maxLengthMm,
            @RequestParam(required = false) Integer baseTdpWatts,
            @RequestParam(required = false) Integer psuWattage
    ) {
        MemoryType effectiveRamType = ramType != null ? ramType : memoryType;
        List<PcComponent> candidates = componentRepository.findByTypeAndInStockTrue(type);

        List<CompatibleComponentDto> filtered = candidates.stream()
                .filter(c -> matchesFilters(type, c, socket, effectiveRamType, formFactor, minWattage, maxLengthMm))
                .map(c -> toDto(type, c, baseTdpWatts, psuWattage))
                .toList();

        return ResponseEntity.ok(filtered);
    }

    @PostMapping("/compatibility/check")
    public ResponseEntity<BuildPowerAndCompatibilityService.CompatibilityCheckResult> checkCompatibility(
            @RequestBody CompatibilityCheckRequest request
    ) {
        List<PcComponent> parts = request.componentIds() == null
                ? List.of()
                : componentRepository.findAllById(request.componentIds());

        return ResponseEntity.ok(compatibilityService.validate(parts));
    }

    private boolean matchesFilters(
            ComponentType type,
            PcComponent c,
            String socket,
            MemoryType ramType,
            String formFactor,
            Integer minWattage,
            Integer maxLengthMm
    ) {
        // 1. Сокет (для CPU та материнських плат)
        if (socket != null && !socket.isBlank() && (type == ComponentType.CPU || type == ComponentType.MOTHERBOARD)) {
            if (c.getSocket() == null || !c.getSocket().equalsIgnoreCase(socket.trim())) {
                return false;
            }
        }

        // 2. Тип пам'яті (для CPU, материнських плат і RAM)
        if (ramType != null && (type == ComponentType.CPU || type == ComponentType.MOTHERBOARD || type == ComponentType.RAM)) {
            if (c.getMemoryType() == null || c.getMemoryType() != ramType) {
                return false;
            }
        }

        // 3. Форм-фактор (для материнської плати і корпусу)
        if (formFactor != null && !formFactor.isBlank()) {
            if (type == ComponentType.MOTHERBOARD) {
                if (c.getFormFactor() != null
                        && !BuildPowerAndCompatibilityService.isFormFactorCompatible(c.getFormFactor(), formFactor)) {
                    return false;
                }
            } else if (type == ComponentType.CASE) {
                if (c.getFormFactor() != null
                        && !BuildPowerAndCompatibilityService.isFormFactorCompatible(formFactor, c.getFormFactor())) {
                    return false;
                }
            }
        }

        // 4. Мінімальна потужність для БЖ
        if (minWattage != null && type == ComponentType.PSU) {
            if (c.getTdpWatts() == null || c.getTdpWatts() < minWattage) {
                return false;
            }
        }

        // 5. Довжина відеокарти / ліміт корпусу
        if (maxLengthMm != null) {
            if (type == ComponentType.GPU && c.getLengthMm() != null && c.getLengthMm() > maxLengthMm) {
                return false;
            }
            if (type == ComponentType.CASE && c.getLengthMm() != null && c.getLengthMm() < maxLengthMm) {
                return false;
            }
        }

        return true;
    }

    private CompatibleComponentDto toDto(ComponentType type, PcComponent c, Integer baseTdpWatts, Integer currentPsuWattage) {
        Integer partTdp = BuildPowerAndCompatibilityService.componentTdpWatts(c);
        Integer partPsu = BuildPowerAndCompatibilityService.componentPsuWattage(c);

        Integer estimatedTdp = null;
        Integer headroom = null;

        if (type == ComponentType.PSU && partPsu != null) {
            estimatedTdp = baseTdpWatts;
            if (estimatedTdp != null) {
                headroom = partPsu - estimatedTdp;
            }
        } else {
            if (baseTdpWatts != null) {
                estimatedTdp = baseTdpWatts + (partTdp != null ? partTdp : 0);
            } else if (partTdp != null) {
                estimatedTdp = partTdp + BuildPowerAndCompatibilityService.BASE_SYSTEM_OVERHEAD_WATTS;
            }
            if (currentPsuWattage != null && estimatedTdp != null) {
                headroom = currentPsuWattage - estimatedTdp;
            }
        }

        return new CompatibleComponentDto(
                c.getId(),
                c.getType(),
                c.getName(),
                c.getShortSpec(),
                c.getBrand(),
                c.getPriceUah(),
                c.getStoreName(),
                c.isInStock(),
                c.getShopUrl(),
                c.getId() != null ? "/api/affiliate/go/" + c.getId() : null,
                c.getSocket(),
                c.getMemoryType(),
                c.getFormFactor(),
                partTdp,
                partPsu,
                estimatedTdp,
                headroom
        );
    }

    public record CompatibilityCheckRequest(List<Long> componentIds) {}

    public record CompatibleComponentDto(
            Long id,
            ComponentType type,
            String name,
            String shortSpec,
            String brand,
            BigDecimal priceUah,
            StoreType storeName,
            boolean inStock,
            String shopUrl,
            String affiliateUrl,
            String socket,
            MemoryType ramType,
            String formFactor,
            Integer tdpWatts,
            Integer psuWattage,
            Integer estimatedTdpWatts,
            Integer psuHeadroomWatts
    ) {}
}