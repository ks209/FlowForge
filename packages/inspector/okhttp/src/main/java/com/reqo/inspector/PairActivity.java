package com.reqo.inspector;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.pm.ApplicationInfo;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Toast;

/**
 * Opens for the link in the QR code that Reqo shows, {@code reqo://pair?c=<pairing code>&n=<computer>}, and asks
 * before this app sends its calls to that computer. Any web page can open such a link, hence the question. Release
 * builds close it at once.
 */
public final class PairActivity extends Activity {

    private static final int MAX_NAME = 60;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) == 0) {
            finish();
            return;
        }
        Uri link = getIntent().getData();
        final PairingCode code = link == null ? null : PairingCode.parse(link.getQueryParameter("c"));
        if (code == null) {
            Toast.makeText(this, "This is not a Reqo pairing link.", Toast.LENGTH_LONG).show();
            finish();
            return;
        }
        final String computer = name(link.getQueryParameter("n"));
        CharSequence app = getApplicationInfo().loadLabel(getPackageManager());
        AlertDialog dialog = new AlertDialog.Builder(this, AlertDialog.THEME_DEVICE_DEFAULT_LIGHT)
                .setTitle("Pair with Reqo?")
                .setMessage(app + " will send its network calls, with their headers and bodies, to " + computer
                        + " whenever Reqo there captures them. Pair only with a computer you trust.")
                .setPositiveButton("Pair", (shown, which) -> {
                    PhoneStorage.use(this);
                    Computers.onThisPhone().add(code);
                    Toast.makeText(this, "Paired with " + computer + ".", Toast.LENGTH_LONG).show();
                })
                .setNegativeButton("Cancel", null)
                .create();
        dialog.setOnDismissListener(shown -> finish());
        dialog.show();
    }

    private static String name(String given) {
        String name = given == null ? "" : given.replaceAll("\\p{Cntrl}", "").trim();
        if (name.isEmpty()) {
            return "a computer";
        }
        return name.length() > MAX_NAME ? name.substring(0, MAX_NAME) : name;
    }
}
