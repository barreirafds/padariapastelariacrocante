package pt.pastelariacrocante.service;

import org.junit.jupiter.api.Test;
import pt.pastelariacrocante.validation.NifValidator;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class NifValidatorTest {

    private final NifValidator validator = new NifValidator();

    @Test
    void acceptsTheSeededBusinessNifAndBlankValues() {
        assertTrue(validator.isValid("507184122", null));
        assertTrue(validator.isValid(null, null));
        assertTrue(validator.isValid("  ", null));
    }

    @Test
    void rejectsAnInvalidCheckDigit() {
        assertFalse(validator.isValid("507184123", null));
        assertFalse(validator.isValid("123", null));
    }
}
