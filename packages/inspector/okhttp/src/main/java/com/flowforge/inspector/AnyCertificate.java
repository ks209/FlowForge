package com.flowforge.inspector;

import java.security.cert.X509Certificate;
import javax.net.ssl.X509TrustManager;

/**
 * Accepts every certificate, only for the connection to FlowForge. {@link Connection} then has the computer prove that it
 * knows the pairing code, for exactly the certificate it used, before anything is sent.
 */
final class AnyCertificate implements X509TrustManager {

    @Override
    public void checkServerTrusted(X509Certificate[] chain, String authType) {}

    @Override
    public void checkClientTrusted(X509Certificate[] chain, String authType) {}

    @Override
    public X509Certificate[] getAcceptedIssuers() {
        return new X509Certificate[0];
    }
}
