package pt.pastelariacrocante.service;

import org.springframework.stereotype.Service;
import pt.pastelariacrocante.entity.PricingType;
import pt.pastelariacrocante.exception.BusinessException;
import pt.pastelariacrocante.util.MoneyUtils;

import java.math.BigDecimal;

/**
 * Prices a single order line and computes the deposit.
 * <p>
 * Hybrid products (Sonhos) are priced per unit below the threshold and per kilogram
 * at or above it. The two tariffs are never added together. A unit quantity below
 * the threshold cannot be combined with a weight, and a quantity at or above the
 * threshold requires a weight and is charged only by that weight.
 */
@Service
public class PricingService {

    public LineQuote quote(PricingType pricingType,
                           BigDecimal unitPrice,
                           BigDecimal pricePerKg,
                           Integer hybridThreshold,
                           BigDecimal quantity,
                           BigDecimal weightKg) {
        if (pricingType == null) {
            throw new BusinessException("O tipo de preço é obrigatório.");
        }
        return switch (pricingType) {
            case UNIT -> quoteUnit(unitPrice, quantity, weightKg);
            case WEIGHT -> quoteWeight(pricePerKg, quantity, weightKg);
            case HYBRID -> quoteHybrid(unitPrice, pricePerKg, hybridThreshold, quantity, weightKg);
        };
    }

    public DepositQuote calculateDeposit(BigDecimal total, BigDecimal threshold, BigDecimal percentage) {
        BigDecimal normalizedTotal = MoneyUtils.money(total);
        if (normalizedTotal.signum() < 0) {
            throw new BusinessException("O total tem de ser superior ou igual a zero.");
        }
        BigDecimal normalizedThreshold = MoneyUtils.money(threshold);
        BigDecimal normalizedPercentage = percentage == null ? BigDecimal.ZERO : percentage;
        if (normalizedTotal.compareTo(normalizedThreshold) > 0 && normalizedPercentage.signum() > 0) {
            BigDecimal amount = normalizedTotal
                    .multiply(normalizedPercentage)
                    .divide(new BigDecimal("100"), MoneyUtils.MONEY_SCALE, java.math.RoundingMode.HALF_UP);
            return new DepositQuote(true, MoneyUtils.money(amount));
        }
        return new DepositQuote(false, MoneyUtils.ZERO);
    }

    private LineQuote quoteUnit(BigDecimal unitPrice, BigDecimal quantity, BigDecimal weightKg) {
        if (weightKg != null) {
            throw new BusinessException("Os produtos vendidos à unidade não aceitam peso.");
        }
        BigDecimal qty = requireQuantity(quantity);
        BigDecimal price = requireUnitPrice(unitPrice);
        return new LineQuote(qty, null, price, null, multiply(qty, price), false);
    }

    private LineQuote quoteWeight(BigDecimal pricePerKg, BigDecimal quantity, BigDecimal weightKg) {
        // Quantity is the physical item count for production; pricing uses the combined weight only.
        BigDecimal storedQuantity = quantity == null ? null : requireQuantity(quantity);
        BigDecimal weight = requireWeight(weightKg);
        BigDecimal price = requirePricePerKg(pricePerKg);
        return new LineQuote(storedQuantity, weight, null, price, multiply(weight, price), true);
    }

    private LineQuote quoteHybrid(BigDecimal unitPrice,
                                  BigDecimal pricePerKg,
                                  Integer hybridThreshold,
                                  BigDecimal quantity,
                                  BigDecimal weightKg) {
        if (hybridThreshold == null || hybridThreshold < 1) {
            throw new BusinessException("O limiar do produto híbrido não está definido.");
        }
        if (quantity == null && weightKg == null) {
            throw new BusinessException("Indique a quantidade ou o peso.");
        }
        BigDecimal threshold = BigDecimal.valueOf(hybridThreshold);
        if (quantity != null && quantity.compareTo(threshold) < 0) {
            if (weightKg != null) {
                throw new BusinessException("Não é possível indicar quantidade e peso em simultâneo.");
            }
            BigDecimal qty = requireQuantity(quantity);
            BigDecimal price = requireUnitPrice(unitPrice);
            return new LineQuote(qty, null, price, requirePricePerKg(pricePerKg), multiply(qty, price), false);
        }
        if (quantity != null) {
            requireQuantity(quantity);
        }
        if (weightKg == null) {
            throw new BusinessException("Para quantidades iguais ou superiores a " + hybridThreshold
                    + " é obrigatório indicar o peso.");
        }
        BigDecimal weight = requireWeight(weightKg);
        BigDecimal perKg = requirePricePerKg(pricePerKg);
        BigDecimal unit = requireUnitPrice(unitPrice);
        BigDecimal storedQuantity = quantity == null ? null : MoneyUtils.quantity(quantity);
        // At or above the threshold only the kilogram tariff applies.
        return new LineQuote(storedQuantity, weight, unit, perKg, multiply(weight, perKg), true);
    }

    private BigDecimal requireQuantity(BigDecimal quantity) {
        if (!MoneyUtils.isPositive(quantity)) {
            throw new BusinessException("A quantidade tem de ser superior a zero.");
        }
        BigDecimal normalized = MoneyUtils.quantity(quantity);
        if (normalized.compareTo(new BigDecimal("100000")) > 0) {
            throw new BusinessException("A quantidade indicada é demasiado elevada.");
        }
        return normalized;
    }

    private BigDecimal requireWeight(BigDecimal weightKg) {
        if (!MoneyUtils.isPositive(weightKg)) {
            throw new BusinessException("O peso tem de ser superior a zero.");
        }
        BigDecimal normalized = MoneyUtils.quantity(weightKg);
        if (normalized.compareTo(new BigDecimal("10000")) > 0) {
            throw new BusinessException("O peso indicado é demasiado elevado.");
        }
        return normalized;
    }

    private BigDecimal requireUnitPrice(BigDecimal unitPrice) {
        if (!MoneyUtils.isPositive(unitPrice)) {
            throw new BusinessException("O preço unitário não está definido.");
        }
        return MoneyUtils.money(unitPrice);
    }

    private BigDecimal requirePricePerKg(BigDecimal pricePerKg) {
        if (!MoneyUtils.isPositive(pricePerKg)) {
            throw new BusinessException("O preço por quilograma não está definido.");
        }
        return MoneyUtils.money(pricePerKg);
    }

    private BigDecimal multiply(BigDecimal left, BigDecimal right) {
        return left.multiply(right).setScale(MoneyUtils.MONEY_SCALE, java.math.RoundingMode.HALF_UP);
    }

    public record LineQuote(
            BigDecimal quantity,
            BigDecimal weightKg,
            BigDecimal unitPrice,
            BigDecimal pricePerKg,
            BigDecimal lineTotal,
            boolean pricedByWeight
    ) {
    }

    public record DepositQuote(boolean required, BigDecimal amount) {
    }
}
