package com.reqo.inspector;

import android.content.Context;
import android.content.SharedPreferences;

/** Keeps the paired computers in the app's own preferences. Loaded only on Android. */
final class PhoneStorage implements Computers.Storage {

    private static final String FILE = "reqo-inspector";
    private static final String KEY = "computers";

    /** Set by the pairing screen, in case the app's own context cannot be found. */
    private static volatile Context known;

    static void use(Context context) {
        known = context.getApplicationContext();
    }

    @Override
    public String read() {
        SharedPreferences preferences = preferences();
        return preferences == null ? null : preferences.getString(KEY, "");
    }

    @Override
    public void write(String text) {
        SharedPreferences preferences = preferences();
        if (preferences != null) {
            preferences.edit().putString(KEY, text).apply();
        }
    }

    private static SharedPreferences preferences() {
        Context context = known != null ? known : (Context) Reqo.currentApplication();
        return context == null ? null : context.getSharedPreferences(FILE, Context.MODE_PRIVATE);
    }
}
