package pt.pastelariacrocante.integration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MvcResult;
import pt.pastelariacrocante.entity.BusinessSettings;
import pt.pastelariacrocante.repository.BusinessSettingsRepository;
import pt.pastelariacrocante.service.OrderNumberService;
import pt.pastelariacrocante.util.TimeUtils;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.hamcrest.Matchers.closeTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.matchesPattern;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class OrderIntegrationTest extends IntegrationTestSupport {

    @Autowired
    private BusinessSettingsRepository businessSettingsRepository;

    @Autowired
    private OrderNumberService orderNumberService;

    @Test
    void seedContainsFortyProductsAndBusinessSettings() throws Exception {
        // V2 seeds 40; V6 adds 3 breads; V8 adds Bolo Crocante and Pão de Forma; V10 adds 7 paper-slip products; V11 adds tequenho doses and Travesseiro de Noiva.
        assertEquals(56, productRepository.count());
        BusinessSettings settings = businessSettingsRepository.findById(BusinessSettings.SINGLETON_ID).orElseThrow();
        assertEquals("Pastelaria Crocante", settings.getBusinessName());
        assertEquals("507184122", settings.getNif());
        assertEquals("214 445 900", settings.getPhone());
        assertEquals("960 097 264", settings.getMobile());
        assertEquals("A diferença da Qualidade", settings.getSlogan());
        assertEquals("Europe/Lisbon", settings.getTimezone());
        assertEquals(0, settings.getDepositThreshold().compareTo(new java.math.BigDecimal("50.00")));
        assertEquals(0, settings.getDepositPercentage().compareTo(new java.math.BigDecimal("50.00")));
        assertEquals(30, settings.getOverdueMinutes());
        assertEquals(null, settings.getAddress());
        assertEquals("Obrigado pela sua preferência!", settings.getReceiptFooter());
        assertEquals("ENC", settings.getOrderPrefix());
        assertEquals("MM80", settings.getDefaultPrintFormat());
        assertEquals(Boolean.TRUE, settings.getShowLogoOnReceipt());
        assertEquals(Boolean.TRUE, settings.getSeasonalOrdersEnabled());
        assertEquals(12, settings.getSeasonalStartMonth());
        assertEquals(2, settings.getSeasonalStartDay());
        assertEquals(12, settings.getSeasonalEndMonth());
        assertEquals(26, settings.getSeasonalEndDay());

        MockHttpSession admin = login(ADMIN_USERNAME, ADMIN_PASSWORD);
        mockMvc.perform(get("/api/products/categories").session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(7)));
        mockMvc.perform(get("/api/settings").session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.businessName").value("Pastelaria Crocante"))
                .andExpect(jsonPath("$.receiptFooter").value("Obrigado pela sua preferência!"))
                .andExpect(jsonPath("$.orderPrefix").value("ENC"))
                .andExpect(jsonPath("$.defaultPrintFormat").value("MM80"))
                .andExpect(jsonPath("$.showLogoOnReceipt").value(true))
                .andExpect(jsonPath("$.seasonalOrdersEnabled").value(true))
                .andExpect(jsonPath("$.seasonalStartMonth").value(12))
                .andExpect(jsonPath("$.seasonalStartDay").value(2))
                .andExpect(jsonPath("$.seasonalEndMonth").value(12))
                .andExpect(jsonPath("$.seasonalEndDay").value(26));
    }

    @Test
    void searchFindsOrdersByPaperNumberInNotes() throws Exception {
        MockHttpSession admin = login(ADMIN_USERNAME, ADMIN_PASSWORD);
        long sonhos = productId("Sonhos");
        String future = TimeUtils.now().plusDays(3).withNano(0).toString();
        mockMvc.perform(post("/api/orders")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"customerName":"Aurora","pickupAt":"%s","notes":"Nota papel N.º 3073.","items":[{"productId":%d,"quantity":1}]}
                                """.formatted(future, sonhos)))
                .andExpect(status().isCreated());
        mockMvc.perform(get("/api/orders").session(admin).param("q", "3073"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].customerName").value("Aurora"))
                .andExpect(jsonPath("$.content[0].notes").value("Nota papel N.º 3073."));
    }

    @Test
    void orderAndCustomerCanBeSavedWithoutPhone() throws Exception {
        MockHttpSession admin = login(ADMIN_USERNAME, ADMIN_PASSWORD);
        long sonhos = productId("Sonhos");
        String future = TimeUtils.now().plusDays(4).withNano(0).toString();

        MvcResult created = mockMvc.perform(post("/api/orders")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"customerName":"Sem Telefone","customerPhone":"","pickupAt":"%s","items":[{"productId":%d,"quantity":1}]}
                                """.formatted(future, sonhos)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.customerName").value("Sem Telefone"))
                .andExpect(jsonPath("$.customerPhone").value(nullValue()))
                .andExpect(jsonPath("$.customerId").value(nullValue()))
                .andReturn();
        long orderId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();
        int version = objectMapper.readTree(created.getResponse().getContentAsString()).get("version").asInt();

        mockMvc.perform(put("/api/orders/" + orderId)
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"customerName":"Sem Telefone","customerPhone":null,"pickupAt":"%s","version":%d,"items":[{"productId":%d,"quantity":2}]}
                                """.formatted(future, version, sonhos)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customerPhone").value(nullValue()))
                .andExpect(jsonPath("$.items[0].quantity", closeTo(2, 0.001)));

        mockMvc.perform(post("/api/customers")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Cliente Sem Telefone","phone":""}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Cliente Sem Telefone"))
                .andExpect(jsonPath("$.phone").value(nullValue()))
                .andExpect(jsonPath("$.phoneNormalized").value(nullValue()));
    }

    @Test
    void sonhosQuantityFourHasNoDepositAndQuantityFiveRequiresWeight() throws Exception {
        MockHttpSession admin = login(ADMIN_USERNAME, ADMIN_PASSWORD);
        long sonhos = productId("Sonhos");
        String future = TimeUtils.now().plusDays(2).withNano(0).toString();

        mockMvc.perform(post("/api/orders")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderJson("Ana", future, """
                                {"productId":%d,"quantity":4}
                                """.formatted(sonhos))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.orderNumber", matchesPattern("ENC-\\d{4}-\\d{6}")))
                .andExpect(jsonPath("$.total", closeTo(5.20, 0.001)))
                .andExpect(jsonPath("$.depositRequired").value(false))
                .andExpect(jsonPath("$.depositAmount", closeTo(0, 0.001)))
                .andExpect(jsonPath("$.items[0].productName").value("Sonhos"))
                .andExpect(jsonPath("$.items[0].unitPrice", closeTo(1.30, 0.001)))
                .andExpect(jsonPath("$.paymentStatus").value("UNPAID"));

        mockMvc.perform(post("/api/orders")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderJson("Ana", future, """
                                {"productId":%d,"quantity":5}
                                """.formatted(sonhos))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("peso")));

        mockMvc.perform(post("/api/orders")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderJson("Ana", future, """
                                {"productId":%d,"quantity":5,"weightKg":1}
                                """.formatted(sonhos))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.total", closeTo(20.00, 0.001)))
                .andExpect(jsonPath("$.depositRequired").value(false));
    }

    @Test
    void weightTotalsDriveDepositAndPaymentsRecordChangeAsRefund() throws Exception {
        MockHttpSession admin = login(ADMIN_USERNAME, ADMIN_PASSWORD);
        long broa = productId("Broa Castelar");
        String future = TimeUtils.now().plusDays(1).withNano(0).toString();

        assertDeposit(admin, broa, "2", 43.00, false, 0);
        assertDeposit(admin, broa, "2.5", 53.75, true, 26.88);

        MvcResult created = mockMvc.perform(post("/api/orders")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderJson("Carlos", future, """
                                {"productId":%d,"weightKg":3}
                                """.formatted(broa))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.total", closeTo(64.50, 0.001)))
                .andExpect(jsonPath("$.depositRequired").value(true))
                .andExpect(jsonPath("$.depositAmount", closeTo(32.25, 0.001)))
                .andReturn();
        long orderId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();
        int version = objectMapper.readTree(created.getResponse().getContentAsString()).get("version").asInt();

        // Deposit warning remains, but unpaid deposit must not block kitchen status changes.
        MvcResult preparing = mockMvc.perform(patch("/api/orders/" + orderId + "/status")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"IN_PREPARATION","version":%d}
                                """.formatted(version)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PREPARATION"))
                .andExpect(jsonPath("$.depositRequired").value(true))
                .andReturn();
        int preparingVersion = objectMapper.readTree(preparing.getResponse().getContentAsString()).get("version").asInt();

        MvcResult partial = mockMvc.perform(post("/api/orders/" + orderId + "/payments")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"amount":32.25,"method":"MB_WAY","version":%d}
                                """.formatted(preparingVersion)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PARTIALLY_PAID"))
                .andExpect(jsonPath("$.amountPaid", closeTo(32.25, 0.001)))
                .andExpect(jsonPath("$.balance", closeTo(32.25, 0.001)))
                .andReturn();
        int paidVersion = objectMapper.readTree(partial.getResponse().getContentAsString()).get("version").asInt();

        mockMvc.perform(post("/api/orders/" + orderId + "/payments")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"amount":50.00,"method":"CASH","version":%d}
                                """.formatted(paidVersion)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.amountPaid", closeTo(64.50, 0.001)))
                .andExpect(jsonPath("$.balance", closeTo(0, 0.001)))
                .andExpect(jsonPath("$.payments", hasSize(3)))
                .andExpect(jsonPath("$.payments[1].transactionType").value("PAYMENT"))
                .andExpect(jsonPath("$.payments[1].amount", closeTo(50.00, 0.001)))
                .andExpect(jsonPath("$.payments[2].transactionType").value("REFUND"))
                .andExpect(jsonPath("$.payments[2].amount", closeTo(17.75, 0.001)));
    }

    @Test
    void orderNumbersIncreaseAndOptimisticLockConflicts() throws Exception {
        MockHttpSession admin = login(ADMIN_USERNAME, ADMIN_PASSWORD);
        long azevias = productId("Azevias de Grão");
        String future = TimeUtils.now().plusHours(5).withNano(0).toString();

        MvcResult first = createUnitOrder(admin, azevias, 1, future);
        MvcResult second = createUnitOrder(admin, azevias, 1, future);
        String firstNumber = objectMapper.readTree(first.getResponse().getContentAsString()).get("orderNumber").asText();
        String secondNumber = objectMapper.readTree(second.getResponse().getContentAsString()).get("orderNumber").asText();
        int firstSequence = Integer.parseInt(firstNumber.substring(firstNumber.length() - 6));
        int secondSequence = Integer.parseInt(secondNumber.substring(secondNumber.length() - 6));
        assertEquals(firstSequence + 1, secondSequence);
        assertTrue(firstNumber.startsWith("ENC-" + TimeUtils.now().getYear() + "-"));

        long orderId = objectMapper.readTree(first.getResponse().getContentAsString()).get("id").asLong();
        int version = objectMapper.readTree(first.getResponse().getContentAsString()).get("version").asInt();
        String update = """
                {"customerName":"Balcão","pickupAt":"%s","notes":"Alterada","items":[{"productId":%d,"quantity":2}],"version":%d}
                """.formatted(future, azevias, version);
        mockMvc.perform(put("/api/orders/" + orderId)
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(update))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total", closeTo(3.00, 0.001)))
                .andExpect(jsonPath("$.version").value(version + 1));

        mockMvc.perform(put("/api/orders/" + orderId)
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(update))
                .andExpect(status().isConflict());
    }

    @Test
    void overdueDependsOnPickupAndStatus() throws Exception {
        MockHttpSession admin = login(ADMIN_USERNAME, ADMIN_PASSWORD);
        long azevias = productId("Azevias de Grão");
        String past = TimeUtils.now().minusHours(2).withNano(0).toString();
        String future = TimeUtils.now().plusHours(3).withNano(0).toString();

        MvcResult overdue = createUnitOrder(admin, azevias, 1, past);
        assertTrue(objectMapper.readTree(overdue.getResponse().getContentAsString()).get("overdue").asBoolean());

        MvcResult upcoming = createUnitOrder(admin, azevias, 1, future);
        assertEquals(false, objectMapper.readTree(upcoming.getResponse().getContentAsString()).get("overdue").asBoolean());

        long deliveredId = objectMapper.readTree(overdue.getResponse().getContentAsString()).get("id").asLong();
        int version = objectMapper.readTree(overdue.getResponse().getContentAsString()).get("version").asInt();
        version = advance(admin, deliveredId, version, "IN_PREPARATION");
        version = advance(admin, deliveredId, version, "READY");
        mockMvc.perform(patch("/api/orders/" + deliveredId + "/status")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"DELIVERED","version":%d}
                                """.formatted(version)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.overdue").value(false))
                .andExpect(jsonPath("$.status").value("DELIVERED"));
    }

    @Test
    void pendingPaidOrderCanBeDeliveredDirectly() throws Exception {
        MockHttpSession admin = login(ADMIN_USERNAME, ADMIN_PASSWORD);
        long azevias = productId("Azevias de Grão");
        String future = TimeUtils.now().plusDays(1).withNano(0).toString();
        MvcResult created = createUnitOrder(admin, azevias, 1, future);
        long orderId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();
        int version = objectMapper.readTree(created.getResponse().getContentAsString()).get("version").asInt();

        MvcResult paid = mockMvc.perform(post("/api/orders/" + orderId + "/payments")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"amount":1.50,"method":"CASH","version":%d}
                                """.formatted(version)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andReturn();
        int paidVersion = objectMapper.readTree(paid.getResponse().getContentAsString()).get("version").asInt();

        mockMvc.perform(patch("/api/orders/" + orderId + "/status")
                        .session(admin)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"DELIVERED","version":%d}
                                """.formatted(paidVersion)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DELIVERED"));
    }

    @Test
    void employeeCanCreateOrdersButNotFinancialReports() throws Exception {
        MockHttpSession employee = login(EMPLOYEE_USERNAME, EMPLOYEE_PASSWORD);
        long hallaca = productId("Hallaca");
        String future = TimeUtils.now().plusDays(3).withNano(0).toString();
        createUnitOrder(employee, hallaca, 1, future);

        mockMvc.perform(get("/api/reports/payments")
                        .session(employee)
                        .param("from", "2026-01-01")
                        .param("to", "2026-12-31"))
                .andExpect(status().isForbidden());

        MockHttpSession admin = login(ADMIN_USERNAME, ADMIN_PASSWORD);
        mockMvc.perform(get("/api/reports/sales")
                        .session(admin)
                        .param("from", TimeUtils.today().toString())
                        .param("to", TimeUtils.today().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.revenue").exists());
        mockMvc.perform(get("/api/dashboard").session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.financials.revenueToday").exists());
        mockMvc.perform(get("/api/production").session(employee).param("date", future.substring(0, 10)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orders").isArray());
    }

    @Test
    void orderNumbersStayUniqueUnderConcurrency() throws Exception {
        int threads = 6;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        List<Future<String>> futures = new ArrayList<>();
        for (int i = 0; i < threads; i++) {
            futures.add(pool.submit(() -> orderNumberService.nextOrderNumber(2099)));
        }
        Set<String> numbers = new HashSet<>();
        for (Future<String> future : futures) {
            numbers.add(future.get(20, TimeUnit.SECONDS));
        }
        pool.shutdown();
        assertEquals(threads, numbers.size());
        assertTrue(numbers.stream().allMatch(number -> number.startsWith("ENC-2099-")));
    }

    private void assertDeposit(MockHttpSession session, long productId, String weight, double total, boolean required, double deposit)
            throws Exception {
        String future = TimeUtils.now().plusDays(4).withNano(0).toString();
        mockMvc.perform(post("/api/orders")
                        .session(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderJson("Deposito", future, """
                                {"productId":%d,"weightKg":%s}
                                """.formatted(productId, weight))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.total", closeTo(total, 0.001)))
                .andExpect(jsonPath("$.depositRequired").value(required))
                .andExpect(jsonPath("$.depositAmount", closeTo(deposit, 0.001)));
    }

    private MvcResult createUnitOrder(MockHttpSession session, long productId, int quantity, String pickup) throws Exception {
        return mockMvc.perform(post("/api/orders")
                        .session(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderJson("Cliente", pickup, """
                                {"productId":%d,"quantity":%d}
                                """.formatted(productId, quantity))))
                .andExpect(status().isCreated())
                .andReturn();
    }

    private int advance(MockHttpSession session, long orderId, int version, String status) throws Exception {
        MvcResult result = mockMvc.perform(patch("/api/orders/" + orderId + "/status")
                        .session(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"%s","version":%d}
                                """.formatted(status, version)))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("version").asInt();
    }

    private String orderJson(String customerName, String pickupAt, String itemJson) {
        return """
                {"customerName":"%s","pickupAt":"%s","items":[%s]}
                """.formatted(customerName, pickupAt, itemJson.trim());
    }
}
