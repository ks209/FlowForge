package com.flowforge.inspector;

import okhttp3.Interceptor;

/** The version for release builds. It has the same methods, and captures nothing. */
public final class FlowForge {

    private FlowForge() {}

    public static Interceptor interceptor(String appName, String pairingCode) {
        return chain -> chain.proceed(chain.request());
    }
}
