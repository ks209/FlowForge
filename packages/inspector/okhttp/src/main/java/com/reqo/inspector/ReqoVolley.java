package com.reqo.inspector;

import com.android.volley.toolbox.BaseHttpStack;
import com.android.volley.toolbox.HurlStack;

/**
 * Shows the calls of apps that use Volley in Reqo, like {@link Reqo} does for OkHttp. Give the stack to the request
 * queue: {@code Volley.newRequestQueue(context, ReqoVolley.stack("My app", BuildConfig.DEBUG))}.
 *
 * <p>The calls still go through Volley's own stack, so cookies, certificates and timeouts work as before. Needs Volley 1.1
 * or newer, and OkHttp in the app, which Reqo connects with.
 */
public final class ReqoVolley {

    private ReqoVolley() {}

    /**
     * Volley's usual stack, {@code HurlStack}, with capture.
     *
     * @param appName how Reqo names this app. Apps that also use {@link Reqo} share one connection, under the name given
     *                first.
     * @param enabled whether to capture, normally {@code BuildConfig.DEBUG}. When false, it is the plain stack.
     */
    public static BaseHttpStack stack(String appName, boolean enabled) {
        return stack(appName, new HurlStack(), enabled);
    }

    /** The given stack, such as a {@code HurlStack} with the app's own settings, with capture. */
    public static BaseHttpStack stack(String appName, BaseHttpStack stack, boolean enabled) {
        return enabled ? new VolleyCapture(stack, Reqo.paired(appName)) : stack;
    }
}
