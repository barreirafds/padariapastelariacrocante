package pt.pastelariacrocante.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class NifValidator implements ConstraintValidator<Nif, String> {

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        if (value == null || value.isBlank()) {
            return true;
        }
        String nif = value.trim();
        if (!nif.matches("\\d{9}")) {
            return false;
        }
        int sum = 0;
        for (int i = 0; i < 8; i++) {
            sum += (nif.charAt(i) - '0') * (9 - i);
        }
        int mod = sum % 11;
        int check = mod < 2 ? 0 : 11 - mod;
        return check == (nif.charAt(8) - '0');
    }
}
