package com.example.budget.build;

import com.example.budget.model.ComponentType;
import com.example.budget.model.MemoryType;
import com.example.budget.model.PcComponent;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Service
public class BuildPowerAndCompatibilityService {

    public static final int BASE_SYSTEM_OVERHEAD_WATTS = 100;

    public PowerSummary calculatePower(List<PcComponent> parts) {
        if (parts == null || parts.isEmpty()) {
            return new PowerSummary(0, null, null);
        }

        int componentsTdp = 0;
        boolean hasTdpSource = false;
        Integer psuWattage = null;

        for (PcComponent c : parts) {
            if (c == null) continue;
            if (c.getType() == ComponentType.PSU) {
                if (c.getTdpWatts() != null) {
                    psuWattage = c.getTdpWatts();
                }
            } else if (c.getTdpWatts() != null && c.getTdpWatts() > 0) {
                componentsTdp += c.getTdpWatts();
                hasTdpSource = true;
            }
        }

        int estimatedTdpWatts = hasTdpSource ? componentsTdp + BASE_SYSTEM_OVERHEAD_WATTS : 0;
        Integer psuHeadroomWatts = psuWattage != null ? psuWattage - estimatedTdpWatts : null;

        return new PowerSummary(estimatedTdpWatts, psuWattage, psuHeadroomWatts);
    }

    public CompatibilityCheckResult validate(List<PcComponent> parts) {
        List<String> issues = new ArrayList<>();
        PowerSummary power = calculatePower(parts);

        PcComponent cpu = findFirst(parts, ComponentType.CPU);
        PcComponent mb = findFirst(parts, ComponentType.MOTHERBOARD);
        PcComponent ram = findFirst(parts, ComponentType.RAM);
        PcComponent gpu = findFirst(parts, ComponentType.GPU);
        PcComponent psu = findFirst(parts, ComponentType.PSU);
        PcComponent pcCase = findFirst(parts, ComponentType.CASE);

        // 1. Сокет CPU = сокет плати
        if (cpu != null && mb != null && cpu.getSocket() != null && mb.getSocket() != null
                && !cpu.getSocket().equalsIgnoreCase(mb.getSocket())) {
            issues.add("Сокет процесора (" + cpu.getSocket() + ") не збігається з сокетом плати (" + mb.getSocket() + ")");
        }

        // 2. Тип пам'яті CPU, плати і ОЗП
        MemoryType targetRam = mb != null && mb.getMemoryType() != null
                ? mb.getMemoryType()
                : (cpu != null ? cpu.getMemoryType() : null);

        if (cpu != null && mb != null && cpu.getMemoryType() != null && mb.getMemoryType() != null
                && cpu.getMemoryType() != mb.getMemoryType()) {
            issues.add("Тип пам'яті процесора (" + cpu.getMemoryType() + ") не підходить до плати (" + mb.getMemoryType() + ")");
        }
        if (ram != null && targetRam != null && ram.getMemoryType() != null && ram.getMemoryType() != targetRam) {
            issues.add("Тип ОЗП (" + ram.getMemoryType() + ") не підтримується системою (" + targetRam + ")");
        }

        // 3. Форм-фактор плати <= максимальний форм-фактор корпусу
        if (mb != null && pcCase != null && mb.getFormFactor() != null && pcCase.getFormFactor() != null
                && !isFormFactorCompatible(mb.getFormFactor(), pcCase.getFormFactor())) {
            issues.add("Форм-фактор плати (" + mb.getFormFactor() + ") не вміщується в корпус (" + pcCase.getFormFactor() + ")");
        }

        // 4. Довжина відеокарти <= максимальна довжина в корпусі
        if (gpu != null && pcCase != null && gpu.getLengthMm() != null && pcCase.getLengthMm() != null
                && gpu.getLengthMm() > pcCase.getLengthMm()) {
            issues.add("Довжина відеокарти (" + gpu.getLengthMm() + " мм) перевищує ліміт корпусу (" + pcCase.getLengthMm() + " мм)");
        }

        // 5. Потужність БЖ >= орієнтовне споживання
        if (psu != null && psu.getTdpWatts() != null && power.estimatedTdpWatts() > 0
                && psu.getTdpWatts() < power.estimatedTdpWatts()) {
            issues.add("Потужність БЖ (" + psu.getTdpWatts() + " Вт) менша за споживання збірки (" + power.estimatedTdpWatts() + " Вт)");
        }

        return new CompatibilityCheckResult(issues.isEmpty(), issues, power.estimatedTdpWatts(), power.psuWattage(), power.psuHeadroomWatts());
    }

    public static boolean isFormFactorCompatible(String motherboardFormFactor, String caseMaxFormFactor) {
        if (motherboardFormFactor == null || caseMaxFormFactor == null) return true;
        int mbRank = formFactorRank(motherboardFormFactor);
        int caseRank = formFactorRank(caseMaxFormFactor);
        if (mbRank > 0 && caseRank > 0) {
            return mbRank <= caseRank;
        }
        return Objects.equals(motherboardFormFactor.trim().toLowerCase(), caseMaxFormFactor.trim().toLowerCase());
    }

    public static int formFactorRank(String formFactor) {
        if (formFactor == null || formFactor.isBlank()) return 0;
        String norm = formFactor.trim().toLowerCase();
        if (norm.contains("mini-itx") || norm.contains("mini itx")) return 1;
        if (norm.contains("micro-atx") || norm.contains("micro atx") || norm.equals("matx")) return 2;
        if (norm.contains("e-atx") || norm.contains("eatx") || norm.contains("full-tower")) return 4;
        if (norm.contains("atx")) return 3;
        return 0;
    }

    public static Integer componentTdpWatts(PcComponent c) {
        return c.getType() == ComponentType.PSU ? null : c.getTdpWatts();
    }

    public static Integer componentPsuWattage(PcComponent c) {
        return c.getType() == ComponentType.PSU ? c.getTdpWatts() : null;
    }

    private static PcComponent findFirst(List<PcComponent> parts, ComponentType type) {
        return parts.stream().filter(c -> c != null && c.getType() == type).findFirst().orElse(null);
    }

    public record PowerSummary(int estimatedTdpWatts, Integer psuWattage, Integer psuHeadroomWatts) {}

    public record CompatibilityCheckResult(
            boolean compatible,
            List<String> issues,
            int estimatedTdpWatts,
            Integer psuWattage,
            Integer psuHeadroomWatts
    ) {}
}