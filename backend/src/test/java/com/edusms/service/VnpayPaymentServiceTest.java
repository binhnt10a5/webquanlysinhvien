package com.edusms.service;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.*;

class VnpayPaymentServiceTest {
    @Test
    void verifiesVnpaySignatureAndRejectsTamperedAmount() throws Exception {
        VnpayPaymentService service = configuredService();
        Map<String, String> params = new TreeMap<>(Map.of(
                "vnp_TmnCode", "test-merchant",
                "vnp_TxnRef", "EDU-order",
                "vnp_Amount", "150000",
                "vnp_ResponseCode", "00",
                "vnp_TransactionStatus", "00",
                "vnp_OrderInfo", "Hoc phi HK 1",
                "vnp_SecureHashType", "HmacSHA512"));
        params.put("vnp_SecureHash", signature("test-secret", signingData(params)));

        assertTrue(service.verifySignature(params));
        params.put("vnp_Amount", "150100");
        assertFalse(service.verifySignature(params));
    }

    @Test
    void createsSandboxPaymentUrlWithMinorUnitAmountAndSignedParams() {
        VnpayPaymentService service = configuredService();

        String url = service.createPayment("EDU-order", 1500, "Hoc phi HK 1", "127.0.0.1");

        assertTrue(url.startsWith("https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html?"));
        Map<String, String> params = parseQuery(url.substring(url.indexOf('?') + 1));
        assertEquals("150000", params.get("vnp_Amount"));
        assertEquals("EDU-order", params.get("vnp_TxnRef"));
        assertEquals("test-merchant", params.get("vnp_TmnCode"));
        assertTrue(service.verifySignature(params));
    }

    private VnpayPaymentService configuredService() {
        VnpayPaymentService service = new VnpayPaymentService();
        ReflectionTestUtils.setField(service, "paymentUrl", "https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html");
        ReflectionTestUtils.setField(service, "tmnCode", "test-merchant");
        ReflectionTestUtils.setField(service, "hashSecret", "test-secret");
        ReflectionTestUtils.setField(service, "returnUrl", "http://localhost:8080/api/tuition/vnpay/return");
        ReflectionTestUtils.setField(service, "frontendReturnUrl", "http://localhost:5173/");
        return service;
    }

    private Map<String, String> parseQuery(String query) {
        return java.util.Arrays.stream(query.split("&"))
                .map(part -> part.split("=", 2))
                .collect(Collectors.toMap(
                        pair -> URLDecoder.decode(pair[0], StandardCharsets.UTF_8),
                        pair -> URLDecoder.decode(pair[1], StandardCharsets.UTF_8),
                        (first, second) -> second,
                        TreeMap::new));
    }

    private String signingData(Map<String, String> params) {
        return params.entrySet().stream()
                .filter(entry -> !"vnp_SecureHash".equals(entry.getKey())
                        && !"vnp_SecureHashType".equals(entry.getKey()))
                .map(entry -> URLEncoder.encode(entry.getKey(), StandardCharsets.UTF_8) + "="
                        + URLEncoder.encode(entry.getValue(), StandardCharsets.UTF_8))
                .collect(Collectors.joining("&"));
    }

    private String signature(String secret, String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA512");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA512"));
        byte[] bytes = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        StringBuilder result = new StringBuilder(bytes.length * 2);
        for (byte value : bytes) result.append(String.format("%02x", value));
        return result.toString();
    }
}
