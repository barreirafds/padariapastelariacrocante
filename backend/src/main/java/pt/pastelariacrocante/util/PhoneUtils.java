package pt.pastelariacrocante.util;

import pt.pastelariacrocante.exception.BusinessException;

public final class PhoneUtils {

    private PhoneUtils() {
    }

    /**
     * Keeps digits only. A leading country code stays when the raw value includes one
     * ({@code +351…} or {@code 00351…}). Local numbers are not given a country code.
     */
    public static String normalize(String phone) {
        String value = TextUtils.blankToNull(phone);
        if (value == null) {
            return null;
        }
        StringBuilder digits = new StringBuilder(value.length());
        for (int i = 0; i < value.length(); i++) {
            char character = value.charAt(i);
            if (character >= '0' && character <= '9') {
                digits.append(character);
            }
        }
        if (digits.isEmpty()) {
            return null;
        }
        if (digits.length() > 40) {
            throw new BusinessException("O telefone é demasiado longo.");
        }
        return digits.toString();
    }
}
