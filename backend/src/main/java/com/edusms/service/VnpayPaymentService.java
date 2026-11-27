package com.edusms.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

@Service
public class VnpayPaymentService {
    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter VNPAY_DATE_FORMAT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    @Value("${app.payment.vnpay.payment-url}")
    private String paymentUrl;
    @Value("${app.payment.vnpay.tmn-code:}")
    private String tmnCode;
    @Value("${app.payment.vnpay.hash-secret:}")
    private String hashSecret;
    @Value("${app.payment.vnpay.return-url}")
    private String returnUrl;
    @Value("${app.payment.vnpay.frontend-return-url}")
    private String frontendReturnUrl;

    public String createPayment(String orderId, long amount, String orderInfo, String clientIp) {
        requireConfiguration();
        LocalDateTime now = LocalDateTime.now(VIETNAM_ZONE);
        Map<String, String> params = new TreeMap<>();
        params.put("vnp_Version", "2.1.0");
        params.put("vnp_Command", "pay");
        params.put("vnp_TmnCode", tmnCode);
        params.put("vnp_Amount", Math.multiplyExact(amount, 100L) + "");
        params.put("vnp_CurrCode", "VND");
        params.put("vnp_TxnRef", orderId);
        params.put("vnp_OrderInfo", sanitizeOrderInfo(orderInfo));
        params.put("vnp_OrderType", "other");
        params.put("vnp_Locale", "vn");
        params.put("vnp_ReturnUrl", returnUrl);
        params.put("vnp_IpAddr", normalizeClientIp(clientIp));
        params.put("vnp_CreateDate", now.format(VNPAY_DATE_FORMAT));
        params.put("vnp_ExpireDate", now.plus(Duration.ofMinutes(15)).format(VNPAY_DATE_FORMAT));

        String query = encodeParams(params);
        String signature = sign(query);
        return paymentUrl + (paymentUrl.contains("?") ? "&" : "?")
                + query + "&vnp_SecureHash=" + signature;
    }

    public boolean verifySignature(Map<String, String> params) {
        String received = params.get("vnp_SecureHash");
        if (!hasValue(hashSecret) || !hasValue(received) || !tmnCode.equals(params.get("vnp_TmnCode"))) return false;
        Map<String, String> signedParams = new TreeMap<>();
        params.forEach((key, value) -> {
            if (key.startsWith("vnp_") && !"vnp_SecureHash".equals(key)
                    && !"vnp_SecureHashType".equals(key) && value != null && !value.isBlank()) {
                signedParams.put(key, value);
            }
        });
        byte[] expected = sign(encodeParams(signedParams)).getBytes(StandardCharsets.US_ASCII);
        byte[] actual = received.toLowerCase(java.util.Locale.ROOT).getBytes(StandardCharsets.US_ASCII);
        return MessageDigest.isEqual(expected, actual);
    }

    public String frontendReturnUrl(String orderId, String error) {
        String separator = frontendReturnUrl.contains("?") ? "&" : "?";
        if (hasValue(orderId)) return frontendReturnUrl + separator + "vnpayOrderId=" + encode(orderId);
        return frontendReturnUrl + separator + "vnpayError=" + encode(error);
    }

    public boolean isConfigured() {
        return hasValue(tmnCode) && hasValue(hashSecret) && hasValue(paymentUrl)
                && hasValue(returnUrl) && hasValue(frontendReturnUrl) && isValidHttpsOrLocalhost(returnUrl);
    }

    private void requireConfiguration() {
        if (!isConfigured()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "VNPay chưa được cấu hình");
        }
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA512");
            mac.init(new SecretKeySpec(hashSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA512"));
            byte[] bytes = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder result = new StringBuilder(bytes.length * 2);
            for (byte value : bytes) result.append(String.format("%02x", value));
            return result.toString();
        } catch (Exception e) {
            throw new IllegalStateException("Không thể ký yêu cầu VNPay", e);
        }
    }

    private String encodeParams(Map<String, String> params) {
        return params.entrySet().stream()
                .map(entry -> encode(entry.getKey()) + "=" + encode(entry.getValue()))
                .collect(Collectors.joining("&"));
    }

    private String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private String normalizeClientIp(String clientIp) {
        if (clientIp == null || clientIp.isBlank() || "0:0:0:0:0:0:0:1".equals(clientIp)) return "127.0.0.1";
        return clientIp.length() > 45 ? clientIp.substring(0, 45) : clientIp;
    }

    private String sanitizeOrderInfo(String orderInfo) {
        String normalized = orderInfo.replaceAll("[^A-Za-z0-9 ]", " ").replaceAll("\\s+", " ").trim();
        return normalized.length() > 255 ? normalized.substring(0, 255) : normalized;
    }

    private boolean hasValue(String value) {
        return value != null && !value.isBlank();
    }

    private boolean isValidHttpsOrLocalhost(String url) {
        try {
            URI uri = URI.create(url);
            String host = uri.getHost();
            return host != null && (("https".equalsIgnoreCase(uri.getScheme()))
                    || ("http".equalsIgnoreCase(uri.getScheme())
                    && ("localhost".equalsIgnoreCase(host) || "127.0.0.1".equals(host))));
        } catch (IllegalArgumentException e) {
            return false;
        }
    }
}
