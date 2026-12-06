package pt.pastelariacrocante.entity;

public enum OrderStatus {
    PENDING("Pendente"),
    IN_PREPARATION("Em preparação"),
    READY("Pronta"),
    DELIVERED("Entregue"),
    CANCELLED("Cancelada");

    private final String label;

    OrderStatus(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }
}
