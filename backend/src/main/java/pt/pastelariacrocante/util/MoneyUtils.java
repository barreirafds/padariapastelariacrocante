package pt.pastelariacrocante.util;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class MoneyUtils {

    public static final BigDecimal ZERO = new BigDecimal("0.00");
    public static final int MONEY_SCALE = 2;
    public static final int QUANTITY_SCALE = 3;

    private MoneyUtils() {
    }

    public static BigDecimal money(BigDecimal value) {
        if (value == null) {
            return ZERO;
        }
        return value.setScale(MONEY_SCALE, RoundingMode.HALF_UP);
    }

    public static BigDecimal quantity(BigDecimal value) {
        if (value == null) {
            return null;
        }
        return value.setScale(QUANTITY_SCALE, RoundingMode.HALF_UP);
    }

    public static boolean isPositive(BigDecimal value) {
        return value != null && value.signum() > 0;
    }

    public static String euro(BigDecimal value) {
        return money(value).toPlainString().replace('.', ',') + " €";
    }
}
