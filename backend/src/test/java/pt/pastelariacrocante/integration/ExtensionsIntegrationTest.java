package pt.pastelariacrocante.integration;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MvcResult;
import pt.pastelariacrocante.entity.BusinessSettings;
import pt.pastelariacrocante.entity.Product;
import pt.pastelariacrocante.repository.BusinessSettingsRepository;
import pt.pastelariacrocante.util.TimeUtils;

import java.math.BigDecimal;

import static org.hamcrest.Matchers.closeTo;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ExtensionsIntegrationTest extends IntegrationTestSupport {

    @Autowired
    private BusinessSettingsRepository businessSettingsRepository;

    @Test
    void settingsKeepDefaultsWhenOmittedAndOrderNumbersUsePrefix() throws Exception {
        MockHttpSession admin = login(ADMIN_USERNAME, ADMIN_PASSWORD);
        try {
            mockMvc.perform(put("/api/settings")
                            .session(admin)
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(settingsJson("")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.receiptFooter").value("Obrigado pela sua preferência!"))
                    .andExpect(jsonPath("$.orderPrefix").value("ENC"))
                    .andExpect(jsonPath("$.defaultPrintFormat").value("MM80"))
                    .andExpect(jsonPath("$.seasonalOrdersEnabled").value(true))
                    .andExpect(jsonPath("$.seasonalStartMonth").value(12))
                    .andExpect(jsonPath("$.seasonalStartDay").value(2))
                    .andExpect(jsonPath("$.seasonalEndDay").value(26));

            mockMvc.perform(put("/api/settings")
                            .session(admin)
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(settingsJson("\"orderPrefix\":\"bad prefix\"")))
                    .andExpect(status().isBadRequest());

            mockMvc.perform(put("/api/settings")
                            .session(admin)
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(settingsJson("\"seasonalStartMonth\":2,\"seasonalStartDay\":31")))
                    .andExpect(status().isBadRequest());

            mockMvc.perform(put("/api/settings")
                            .session(admin)
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(settingsJson("""
                                    "email":"Loja@Example.com","orderPrefix":"nat","defaultPrintFormat":"mm80","showLogoOnReceipt":false,"seasonalStartDay":3
                                    """.trim())))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.email").value("loja@example.com"))
                    .andExpect(jsonPath("$.orderPrefix").value("NAT"))
                    .andExpect(jsonPath("$.defaultPrintFormat").value("MM80"))
                    .andExpect(jsonPath("$.showLogoOnReceipt").value(false))
                    .andExpect(jsonPath("$.seasonalStartDay").value(3))
                    .andExpect(jsonPath("$.seasonalStartMonth").value(12))
                    .andExpect(jsonPath("$.receiptFooter").value("Obrigado pela sua preferência!"));

            long azevias = productId("Azevias de Grão");
            MvcResult created = mockMvc.perform(post("/api/orders")
                            .session(admin)
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(orderJson("Balcão", "2099-01-02T11:00:00", """
                                    {"productId":%d,"quantity":1}
                                    """.formatted(azevias))))
                    .andExpect(status().isCreated())
                    .andReturn();
            String orderNumber = objectMapper.readTree(created.getResponse().getContentAsString()).get("orderNumber").asText();
            assertTrue(orderNumber.startsWith("NAT-" + TimeUtils.now().getYear() + "-"), orderNumber);
        } finally {
            restoreSettings();
        }
    }

    @Test
    void finalWeightIsBilledAndOverpaymentIsSettled() throws Exception {
        MockHttpSession admin = login(ADMIN_USERNAME, ADMIN_PASSWORD);
        long broa = productId("Broa Castelar");
        String pickup = "2099-03-03T15:00:00";

        MvcResult created = mockMvc.perform(post("/api/orders")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderJson("Carlos", pickup, """
                                {"productId":%d,"quantity":2,"weightKg":3,"finalWeightKg":4}
                                """.formatted(broa))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.total", closeTo(86.00, 0.001)))
                .andExpect(jsonPath("$.depositRequired").value(true))
                .andExpect(jsonPath("$.depositAmount", closeTo(43.00, 0.001)))
                .andExpect(jsonPath("$.items[0].quantity", closeTo(2.0, 0.001)))
                .andExpect(jsonPath("$.items[0].weightKg", closeTo(4.0, 0.001)))
                .andExpect(jsonPath("$.items[0].estimatedWeightKg", closeTo(3.0, 0.001)))
                .andExpect(jsonPath("$.items[0].finalWeightKg", closeTo(4.0, 0.001)))
                .andExpect(jsonPath("$.items[0].estimatedSubtotal", closeTo(64.50, 0.001)))
                .andExpect(jsonPath("$.items[0].finalSubtotal", closeTo(86.00, 0.001)))
                .andExpect(jsonPath("$.items[0].lineTotal", closeTo(86.00, 0.001)))
                .andReturn();
        JsonNode order = objectMapper.readTree(created.getResponse().getContentAsString());
        long orderId = order.get("id").asLong();
        int version = order.get("version").asInt();

        MvcResult paid = mockMvc.perform(post("/api/orders/" + orderId + "/payments")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"amount":86.00,"method":"CASH","version":%d}
                                """.formatted(version)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andReturn();
        int paidVersion = objectMapper.readTree(paid.getResponse().getContentAsString()).get("version").asInt();

        mockMvc.perform(put("/api/orders/" + orderId)
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"customerName":"Carlos","pickupAt":"%s","items":[{"productId":%d,"quantity":2,"weightKg":3,"finalWeightKg":2}],"version":%d}
                                """.formatted(pickup, broa, paidVersion)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total", closeTo(43.00, 0.001)))
                .andExpect(jsonPath("$.amountPaid", closeTo(43.00, 0.001)))
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.depositRequired").value(false))
                .andExpect(jsonPath("$.items[0].estimatedSubtotal", closeTo(64.50, 0.001)))
                .andExpect(jsonPath("$.items[0].finalSubtotal", closeTo(43.00, 0.001)))
                .andExpect(jsonPath("$.items[0].lineTotal", closeTo(43.00, 0.001)))
                .andReturn();
        JsonNode settled = objectMapper.readTree(mockMvc.perform(get("/api/orders/" + orderId).session(admin))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString());
        boolean refunded = false;
        for (JsonNode payment : settled.get("payments")) {
            if ("REFUND".equals(payment.get("transactionType").asText())
                    && payment.get("amount").decimalValue().compareTo(new BigDecimal("43.00")) == 0) {
                refunded = true;
            }
        }
        assertTrue(refunded);
    }

    @Test
    void priceHistoryRecordsPriceChangesAndDescriptionIsKeptWhenOmitted() throws Exception {
        MockHttpSession admin = login(ADMIN_USERNAME, ADMIN_PASSWORD);
        MockHttpSession employee = login(EMPLOYEE_USERNAME, EMPLOYEE_PASSWORD);
        long broa = productId("Broa Castelar");
        try {
            mockMvc.perform(put("/api/products/" + broa)
                            .session(admin)
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"name":"Broa Castelar","category":"Especialidades","pricingType":"WEIGHT","pricePerKg":22.00,"description":"Pão tradicional.","active":true}
                                    """))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.description").value("Pão tradicional."))
                    .andExpect(jsonPath("$.pricePerKg", closeTo(22.00, 0.001)));

            mockMvc.perform(put("/api/products/" + broa)
                            .session(admin)
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"name":"Broa Castelar","category":"Especialidades","pricingType":"WEIGHT","pricePerKg":22.00,"active":true}
                                    """))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.description").value("Pão tradicional."));

            mockMvc.perform(get("/api/products/" + broa + "/price-history").session(employee))
                    .andExpect(status().isForbidden());

            mockMvc.perform(get("/api/products/" + broa + "/price-history").session(admin))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].previousPricePerKg", closeTo(21.50, 0.001)))
                    .andExpect(jsonPath("$[0].newPricePerKg", closeTo(22.00, 0.001)))
                    .andExpect(jsonPath("$[0].previousPricingType").value("WEIGHT"))
                    .andExpect(jsonPath("$[0].newPricingType").value("WEIGHT"))
                    .andExpect(jsonPath("$[0].changedBy").value("Administrador"))
                    .andExpect(jsonPath("$.length()").value(2))
                    .andExpect(jsonPath("$[1].previousPricePerKg", closeTo(20.00, 0.001)))
                    .andExpect(jsonPath("$[1].newPricePerKg", closeTo(21.50, 0.001)));
        } finally {
            Product product = productRepository.findByName("Broa Castelar").orElseThrow();
            product.setPricePerKg(new BigDecimal("21.50"));
            product.setDescription(null);
            product.setImageUrl(null);
            productRepository.saveAndFlush(product);
        }
    }

    @Test
    void customerPhoneBirthdayConsentsAndGdprAnonymize() throws Exception {
        MockHttpSession admin = login(ADMIN_USERNAME, ADMIN_PASSWORD);
        MockHttpSession employee = login(EMPLOYEE_USERNAME, EMPLOYEE_PASSWORD);

        mockMvc.perform(post("/api/customers")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Ana Futura","phone":"912345678","birthday":"2999-01-01"}
                                """))
                .andExpect(status().isBadRequest());

        MvcResult created = mockMvc.perform(post("/api/customers")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Ana Costa","phone":"+351 912 345 678","email":"Ana@Example.com","birthday":"1984-03-15","notes":"Prefere levantamento de manhã"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.phone").value("+351 912 345 678"))
                .andExpect(jsonPath("$.phoneNormalized").value("351912345678"))
                .andExpect(jsonPath("$.email").value("ana@example.com"))
                .andExpect(jsonPath("$.birthday").value("1984-03-15"))
                .andReturn();
        long customerId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        String customerPage = mockMvc.perform(get("/api/customers").session(admin).param("q", "351912345678"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        boolean foundPhone = false;
        for (JsonNode row : objectMapper.readTree(customerPage).get("content")) {
            if (row.get("id").asLong() == customerId && "351912345678".equals(row.get("phoneNormalized").asText())) {
                foundPhone = true;
            }
        }
        assertTrue(foundPhone);

        MvcResult consent = mockMvc.perform(post("/api/customers/" + customerId + "/marketing-consents")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"channel":"EMAIL","consentGranted":true,"notes":"Balcão"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.channel").value("EMAIL"))
                .andExpect(jsonPath("$.consentGranted").value(true))
                .andExpect(jsonPath("$.revokedAt").value(nullValue()))
                .andReturn();
        long consentId = objectMapper.readTree(consent.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/customers/" + customerId + "/marketing-consents")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"channel":"EMAIL","consentGranted":true}
                                """))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/customers/" + customerId + "/marketing-consents").session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));

        mockMvc.perform(post("/api/customers/" + customerId + "/marketing-consents/" + consentId + "/revoke")
                        .session(admin)
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.consentGranted").value(false))
                .andExpect(jsonPath("$.revokedAt").isNotEmpty());

        mockMvc.perform(post("/api/customers/" + customerId + "/anonymize")
                        .session(employee)
                        .with(csrf()))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/customers/" + customerId + "/anonymize")
                        .session(admin)
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Cliente anonimizado"))
                .andExpect(jsonPath("$.phone").value(nullValue()))
                .andExpect(jsonPath("$.phoneNormalized").value(nullValue()))
                .andExpect(jsonPath("$.email").value(nullValue()))
                .andExpect(jsonPath("$.birthday").value(nullValue()))
                .andExpect(jsonPath("$.active").value(false));

        MvcResult linked = mockMvc.perform(post("/api/customers")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Rita Aberta","phone":"960111222","notes":"Consentimento de marketing: EMAIL\\nSem lactose"}
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long ritaId = objectMapper.readTree(linked.getResponse().getContentAsString()).get("id").asLong();
        long azevias = productId("Azevias de Grão");
        MvcResult order = mockMvc.perform(post("/api/orders")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"customerId":%d,"pickupAt":"2099-04-04T12:00:00","items":[{"productId":%d,"quantity":1}]}
                                """.formatted(ritaId, azevias)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.customerName").value("Rita Aberta"))
                .andReturn();
        JsonNode openOrder = objectMapper.readTree(order.getResponse().getContentAsString());

        mockMvc.perform(get("/api/customers/" + ritaId).session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderCount").value(1))
                .andExpect(jsonPath("$.totalOrderValue", closeTo(1.50, 0.001)))
                .andExpect(jsonPath("$.lastOrderAt").value("2099-04-04T12:00:00"));

        mockMvc.perform(get("/api/customers").session(admin).param("q", "Rita Aberta"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].orderCount").value(1))
                .andExpect(jsonPath("$.content[0].totalOrderValue", closeTo(1.50, 0.001)));

        mockMvc.perform(post("/api/customers/" + ritaId + "/anonymize")
                        .session(admin)
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Rita Aberta"))
                .andExpect(jsonPath("$.active").value(false))
                .andExpect(jsonPath("$.notes").value("Sem lactose"));

        mockMvc.perform(get("/api/orders/" + openOrder.get("id").asLong()).session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customerName").value("Rita Aberta"));

        mockMvc.perform(patch("/api/orders/" + openOrder.get("id").asLong() + "/status")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"CANCELLED","version":%d}
                                """.formatted(openOrder.get("version").asInt())))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/customers/" + ritaId + "/anonymize")
                        .session(admin)
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Cliente anonimizado"))
                .andExpect(jsonPath("$.phone").value(nullValue()));

        mockMvc.perform(get("/api/orders/" + openOrder.get("id").asLong()).session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customerName").value("Cliente anonimizado"))
                .andExpect(jsonPath("$.customerPhone").value(nullValue()));
    }

    @Test
    void productionTracksPreparedProgress() throws Exception {
        MockHttpSession admin = login(ADMIN_USERNAME, ADMIN_PASSWORD);
        long azevias = productId("Azevias de Grão");
        MvcResult created = mockMvc.perform(post("/api/orders")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderJson("Forno", "2099-06-15T10:00:00", """
                                {"productId":%d,"quantity":3}
                                """.formatted(azevias))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.items[0].estimatedSubtotal", closeTo(4.50, 0.001)))
                .andExpect(jsonPath("$.items[0].finalSubtotal").value(nullValue()))
                .andExpect(jsonPath("$.items[0].estimatedWeightKg").value(nullValue()))
                .andReturn();
        JsonNode order = objectMapper.readTree(created.getResponse().getContentAsString());
        long orderId = order.get("id").asLong();
        long orderItemId = order.get("items").get(0).get("id").asLong();

        MvcResult plan = mockMvc.perform(get("/api/production").session(admin).param("date", "2099-06-15"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.date").value("2099-06-15"))
                .andExpect(jsonPath("$.orders").isArray())
                .andExpect(jsonPath("$.items").isArray())
                .andReturn();
        JsonNode production = objectMapper.readTree(plan.getResponse().getContentAsString());
        JsonNode line = findLine(production, orderId, orderItemId);
        assertTrue(line.get("productionItemId").asLong() > 0);
        assertEquals("PENDING", line.get("productionStatus").asText());
        assertEquals(0, line.get("preparedQuantity").decimalValue().compareTo(BigDecimal.ZERO));

        mockMvc.perform(post("/api/production/items/" + orderItemId + "/prepare")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"preparedQuantity":1,"status":"IN_PROGRESS"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderItemId").value(orderItemId))
                .andExpect(jsonPath("$.preparedQuantity", closeTo(1.0, 0.001)))
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.preparedBy").value("Administrador"));

        MvcResult updated = mockMvc.perform(get("/api/production").session(admin).param("date", "2099-06-15"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode updatedPlan = objectMapper.readTree(updated.getResponse().getContentAsString());
        JsonNode prepared = findLine(updatedPlan, orderId, orderItemId);
        assertEquals("IN_PROGRESS", prepared.get("productionStatus").asText());
        assertEquals(0, prepared.get("preparedQuantity").decimalValue().compareTo(new BigDecimal("1.000")));

        JsonNode aggregate = null;
        for (JsonNode item : updatedPlan.get("items")) {
            if (item.get("productId").asLong() == azevias) {
                aggregate = item;
            }
        }
        assertNotNull(aggregate);
        assertEquals(0, aggregate.get("totalQuantity").decimalValue().compareTo(new BigDecimal("3.000")));
        assertEquals(0, aggregate.get("preparedQuantity").decimalValue().compareTo(new BigDecimal("1.000")));
        assertEquals(0, aggregate.get("remainingQuantity").decimalValue().compareTo(new BigDecimal("2.000")));
    }

    private JsonNode findLine(JsonNode production, long orderId, long orderItemId) {
        for (JsonNode order : production.get("orders")) {
            if (order.get("id").asLong() != orderId) {
                continue;
            }
            for (JsonNode item : order.get("items")) {
                if (item.get("id").asLong() == orderItemId) {
                    return item;
                }
            }
        }
        throw new AssertionError("Linha de produção não encontrada.");
    }

    private void restoreSettings() {
        BusinessSettings settings = businessSettingsRepository.findById(BusinessSettings.SINGLETON_ID).orElseThrow();
        settings.setEmail(null);
        settings.setLogoUrl(null);
        settings.setReceiptFooter(BusinessSettings.DEFAULT_RECEIPT_FOOTER);
        settings.setOrderPrefix(BusinessSettings.DEFAULT_ORDER_PREFIX);
        settings.setDefaultPrintFormat(BusinessSettings.DEFAULT_PRINT_FORMAT);
        settings.setShowLogoOnReceipt(Boolean.TRUE);
        settings.setSeasonalOrdersEnabled(Boolean.TRUE);
        settings.setSeasonalStartMonth(BusinessSettings.DEFAULT_SEASONAL_START_MONTH);
        settings.setSeasonalStartDay(BusinessSettings.DEFAULT_SEASONAL_START_DAY);
        settings.setSeasonalEndMonth(BusinessSettings.DEFAULT_SEASONAL_END_MONTH);
        settings.setSeasonalEndDay(BusinessSettings.DEFAULT_SEASONAL_END_DAY);
        businessSettingsRepository.saveAndFlush(settings);
    }

    private String settingsJson(String extraFields) {
        String extra = extraFields == null || extraFields.isBlank() ? "" : "," + extraFields;
        return """
                {"businessName":"Pastelaria Crocante","nif":"507184122","phone":"214 445 900","mobile":"960 097 264","slogan":"A diferença da Qualidade","timezone":"Europe/Lisbon","depositThreshold":50.00,"depositPercentage":50.00,"overdueMinutes":30%s}
                """.formatted(extra);
    }

    private String orderJson(String customerName, String pickupAt, String itemJson) {
        return """
                {"customerName":"%s","pickupAt":"%s","items":[%s]}
                """.formatted(customerName, pickupAt, itemJson.trim());
    }
}
