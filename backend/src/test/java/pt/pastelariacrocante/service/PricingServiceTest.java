package pt.pastelariacrocante.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import pt.pastelariacrocante.entity.PricingType;
import pt.pastelariacrocante.exception.BusinessException;
import pt.pastelariacrocante.service.PricingService.DepositQuote;
import pt.pastelariacrocante.service.PricingService.LineQuote;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PricingServiceTest {

    private static final BigDecimal SONHOS_UNIT = new BigDecimal("1.30");
    private static final BigDecimal SONHOS_KG = new BigDecimal("20.00");
    private static final int SONHOS_THRESHOLD = 5;
    private static final BigDecimal THRESHOLD = new BigDecimal("50.00");
    private static final BigDecimal PERCENTAGE = new BigDecimal("50");

    private PricingService pricingService;

    @BeforeEach
    void setUp() {
        pricingService = new PricingService();
    }

    @Test
    void sonhosQuantity1IsPricedPerUnit() {
        LineQuote quote = sonhos(new BigDecimal("1"), null);

        assertEquals(new BigDecimal("1.30"), quote.lineTotal());
        assertFalse(quote.pricedByWeight());
        assertEquals(new BigDecimal("1.000"), quote.quantity());
    }

    @Test
    void sonhosQuantity4IsPricedPerUnit() {
        LineQuote quote = sonhos(new BigDecimal("4"), null);

        assertEquals(new BigDecimal("5.20"), quote.lineTotal());
        assertFalse(quote.pricedByWeight());
    }

    @Test
    void sonhosQuantity5RequiresWeightAndIsPricedOnlyPerKilogram() {
        BusinessException missingWeight = assertThrows(BusinessException.class, () -> sonhos(new BigDecimal("5"), null));
        assertTrue(missingWeight.getMessage().contains("peso"));

        LineQuote quote = sonhos(new BigDecimal("5"), new BigDecimal("1"));

        assertEquals(new BigDecimal("20.00"), quote.lineTotal());
        assertTrue(quote.pricedByWeight());
        assertEquals(new BigDecimal("5.000"), quote.quantity());
        assertEquals(new BigDecimal("1.000"), quote.weightKg());
    }

    @Test
    void sonhosQuantity10IsNotChargedPerUnit() {
        LineQuote quote = sonhos(new BigDecimal("10"), new BigDecimal("2"));

        assertEquals(new BigDecimal("40.00"), quote.lineTotal());
        assertTrue(quote.pricedByWeight());
        assertEquals(0, quote.lineTotal().compareTo(new BigDecimal("40.00")));
    }

    @Test
    void hybridNeverAppliesUnitAndKilogramTariffsTogether() {
        BusinessException both = assertThrows(BusinessException.class,
                () -> sonhos(new BigDecimal("3"), new BigDecimal("0.500")));
        assertTrue(both.getMessage().toLowerCase().contains("simultâneo"));

        LineQuote quote = sonhos(new BigDecimal("5"), new BigDecimal("0.750"));
        BigDecimal unitOnly = new BigDecimal("6.50");
        BigDecimal summed = unitOnly.add(new BigDecimal("15.00"));

        assertEquals(new BigDecimal("15.00"), quote.lineTotal());
        assertTrue(quote.lineTotal().compareTo(unitOnly) != 0);
        assertTrue(quote.lineTotal().compareTo(summed) != 0);
    }

    @Test
    void depositIsWaivedAtAndBelowThreshold() {
        DepositQuote forty = pricingService.calculateDeposit(new BigDecimal("40.00"), THRESHOLD, PERCENTAGE);
        DepositQuote fifty = pricingService.calculateDeposit(new BigDecimal("50"), THRESHOLD, PERCENTAGE);

        assertFalse(forty.required());
        assertEquals(new BigDecimal("0.00"), forty.amount());
        assertFalse(fifty.required());
        assertEquals(new BigDecimal("0.00"), fifty.amount());
    }

    @Test
    void depositIsHalfWhenTotalExceedsThreshold() {
        DepositQuote sixty = pricingService.calculateDeposit(new BigDecimal("60.00"), THRESHOLD, PERCENTAGE);
        DepositQuote rounded = pricingService.calculateDeposit(new BigDecimal("50.01"), THRESHOLD, PERCENTAGE);

        assertTrue(sixty.required());
        assertEquals(new BigDecimal("30.00"), sixty.amount());
        assertTrue(rounded.required());
        assertEquals(new BigDecimal("25.01"), rounded.amount());
    }

    @Test
    void weightProductUsesKilogramPriceAndHalfUp() {
        LineQuote bolo = pricingService.quote(
                PricingType.WEIGHT,
                null,
                new BigDecimal("21.90"),
                null,
                null,
                new BigDecimal("1.5"));
        LineQuote rounded = pricingService.quote(
                PricingType.WEIGHT,
                null,
                new BigDecimal("21.90"),
                null,
                null,
                new BigDecimal("0.125"));

        assertEquals(new BigDecimal("32.85"), bolo.lineTotal());
        assertTrue(bolo.pricedByWeight());
        assertEquals(new BigDecimal("2.74"), rounded.lineTotal());
    }

    @Test
    void weightProductAcceptsOptionalQuantityWithoutMultiplyingIt() {
        LineQuote withCount = pricingService.quote(
                PricingType.WEIGHT, null, new BigDecimal("21.90"), null, new BigDecimal("2"), new BigDecimal("3"));
        assertEquals(new BigDecimal("65.70"), withCount.lineTotal());
        assertEquals(new BigDecimal("2.000"), withCount.quantity());
        assertEquals(new BigDecimal("3.000"), withCount.weightKg());

        assertThrows(BusinessException.class, () -> pricingService.quote(
                PricingType.UNIT, new BigDecimal("1.50"), null, null, new BigDecimal("2"), new BigDecimal("0.2")));

        LineQuote unit = pricingService.quote(
                PricingType.UNIT, new BigDecimal("1.50"), null, null, new BigDecimal("2"), null);
        assertEquals(new BigDecimal("3.00"), unit.lineTotal());
    }

    @Test
    void receiptExampleTotalsMatchBusinessRules() {
        LineQuote bolo = pricingService.quote(
                PricingType.WEIGHT, null, new BigDecimal("21.90"), null, new BigDecimal("1"), new BigDecimal("1.5"));
        LineQuote filhoses = pricingService.quote(
                PricingType.UNIT, new BigDecimal("1.50"), null, null, new BigDecimal("10"), null);
        LineQuote sonhos = sonhos(new BigDecimal("4"), null);
        BigDecimal total = bolo.lineTotal().add(filhoses.lineTotal()).add(sonhos.lineTotal());
        DepositQuote deposit = pricingService.calculateDeposit(total, THRESHOLD, PERCENTAGE);

        assertEquals(new BigDecimal("32.85"), bolo.lineTotal());
        assertEquals(new BigDecimal("15.00"), filhoses.lineTotal());
        assertEquals(new BigDecimal("5.20"), sonhos.lineTotal());
        assertEquals(new BigDecimal("53.05"), total);
        assertTrue(deposit.required());
        assertEquals(new BigDecimal("26.53"), deposit.amount());
    }

    private LineQuote sonhos(BigDecimal quantity, BigDecimal weightKg) {
        return pricingService.quote(PricingType.HYBRID, SONHOS_UNIT, SONHOS_KG, SONHOS_THRESHOLD, quantity, weightKg);
    }
}
