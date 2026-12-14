package com.flowforge.inspector;

import java.util.HashMap;
import java.util.Map;
import okhttp3.Interceptor;

/**
 * Shows the HTTP calls of this app in the FlowForge desktop app. For debug builds only: use the artifact
 * {@code inspector-okhttp-noop} in release builds.
 */
public final class FlowForge {

    private static final Map<String, Connection> CONNECTIONS = new HashMap<>();

    private FlowForge() {}

    /**
     * An interceptor to add last to an {@code OkHttpClient.Builder}, with {@code addInterceptor}. It never changes a call,
     * also when FlowForge cannot be reached.
     *
     * @param appName     how FlowForge names this app
     * @param pairingCode the code shown in FlowForge. Without a valid one, nothing is captured.
     */
    public static Interceptor interceptor(String appName, String pairingCode) {
        PairingCode code = PairingCode.parse(pairingCode);
        if (code == null) {
            System.err.println("FlowForge: the pairing code is not valid, so calls are not captured.");
            return chain -> chain.proceed(chain.request());
        }
        synchronized (CONNECTIONS) {
            Connection connection = CONNECTIONS.get(pairingCode);
            if (connection == null) {
                connection = new Connection(appName, code);
                CONNECTIONS.put(pairingCode, connection);
                connection.open();
            }
            return new CaptureInterceptor(connection);
        }
    }
}
