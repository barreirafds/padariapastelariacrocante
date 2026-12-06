package pt.pastelariacrocante.util;

import pt.pastelariacrocante.exception.BusinessException;

public final class PasswordPolicy {

    public static final String MESSAGE =
            "A palavra-passe deve ter pelo menos 8 caracteres, incluindo letras e números.";

    private PasswordPolicy() {
    }

    public static void requireValid(String password) {
        if (password == null || !password.matches("^(?=.*[A-Za-z])(?=.*\\d).{8,100}$")) {
            throw new BusinessException(MESSAGE);
        }
    }
}
