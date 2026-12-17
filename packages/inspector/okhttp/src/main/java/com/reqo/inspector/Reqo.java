package com.reqo.inspector;

import java.util.HashMap;
import java.util.Map;
import okhttp3.Interceptor;

/**
 * Shows the HTTP calls of this app in the Reqo desktop app. One dependency serves every build: it captures only in
 * debug builds, and in release builds it passes calls on untouched, without opening any connection.
 */
public final class Reqo {

    private static final Map<String, Connection> CONNECTIONS = new HashMap<>();
    private static final int FLAG_DEBUGGABLE = 2; // android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE

    private Reqo() {}

    /**
     * An interceptor to add last to an {@code OkHttpClient.Builder}, with {@code addInterceptor}. It never changes a call,
     * also when Reqo cannot be reached.
     *
     * @param appName     how Reqo names this app
     * @param pairingCode the code shown in Reqo. Without a valid one, nothing is captured.
     * @param enabled     whether to capture, normally {@code BuildConfig.DEBUG}. When false, it does nothing at all.
     */
    public static Interceptor interceptor(String appName, String pairingCode, boolean enabled) {
        if (!enabled) {
            return PassThrough.INSTANCE;
        }
        PairingCode code = PairingCode.parse(pairingCode);
        if (code == null) {
            System.err.println("Reqo: the pairing code is not valid, so calls are not captured.");
            return PassThrough.INSTANCE;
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

    /**
     * Like {@link #interceptor(String, String, boolean)}, capturing only when the app is debuggable, as debug builds are.
     * Call it once the app has started, such as in {@code Application.onCreate}: if it cannot tell, it captures nothing.
     */
    public static Interceptor interceptor(String appName, String pairingCode) {
        return interceptor(appName, pairingCode, isDebuggable());
    }

    /** Whether this is a debuggable Android app, or not on Android at all, like the sample app. */
    static boolean isDebuggable() {
        try {
            Class.forName("android.os.Build");
        } catch (ClassNotFoundException notAndroid) {
            return true;
        }
        try {
            Object app = Class.forName("android.app.ActivityThread").getMethod("currentApplication").invoke(null);
            if (app == null) {
                System.err.println("Reqo: the app has not started yet, so calls are not captured. "
                        + "Pass BuildConfig.DEBUG to Reqo.interceptor instead.");
                return false;
            }
            Object info = app.getClass().getMethod("getApplicationInfo").invoke(app);
            return (info.getClass().getField("flags").getInt(info) & FLAG_DEBUGGABLE) != 0;
        } catch (ReflectiveOperationException | RuntimeException | LinkageError e) {
            System.err.println("Reqo: cannot tell whether this is a debug build, so calls are not captured. "
                    + "Pass BuildConfig.DEBUG to Reqo.interceptor instead.");
            return false;
        }
    }

    /** Passes every call on as it is. */
    private static final class PassThrough implements Interceptor {

        static final PassThrough INSTANCE = new PassThrough();

        @Override
        public okhttp3.Response intercept(Chain chain) throws java.io.IOException {
            return chain.proceed(chain.request());
        }
    }
}
