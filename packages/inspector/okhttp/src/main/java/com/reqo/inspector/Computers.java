package com.reqo.inspector;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * The computers that may see this app's calls, the latest one first. On a phone these are the ones it was paired with,
 * and they outlive the app.
 */
final class Computers {

    /** Where the list is kept, one pairing code a line. */
    interface Storage {
        /** Gives null while it cannot be read yet, such as before the app has started. */
        String read();

        void write(String text);
    }

    static final int MAX = 5;

    private static Computers onThisPhone;

    private final Storage storage;
    private final List<Runnable> listeners = new ArrayList<>();
    private List<PairingCode> codes; // null until read

    Computers(Storage storage) {
        this.storage = storage;
    }

    /** Only the computer of this code, which is not kept anywhere. */
    static Computers of(PairingCode code) {
        Computers computers = new Computers(null);
        computers.codes = Collections.singletonList(code);
        return computers;
    }

    /** The computers this phone was paired with, or, off Android, an empty list that is kept in memory. */
    static synchronized Computers onThisPhone() {
        if (onThisPhone == null) {
            onThisPhone = new Computers(Reqo.isAndroid() ? new PhoneStorage() : null);
        }
        return onThisPhone;
    }

    synchronized List<PairingCode> codes() {
        if (codes == null) {
            String text = storage == null ? "" : storage.read();
            if (text == null) {
                return Collections.emptyList();
            }
            codes = new ArrayList<>();
            for (String line : text.split("\n")) {
                PairingCode code = PairingCode.parse(line);
                if (code != null && codes.size() < MAX) {
                    codes.add(code);
                }
            }
        }
        return new ArrayList<>(codes);
    }

    /** Puts a computer first, in place of an earlier pairing with it, and tells the listeners. */
    void add(PairingCode code) {
        List<Runnable> told;
        synchronized (this) {
            List<PairingCode> next = new ArrayList<>();
            next.add(code);
            for (PairingCode known : codes()) {
                if (!known.id().equals(code.id()) && next.size() < MAX) {
                    next.add(known);
                }
            }
            codes = next;
            if (storage != null) {
                StringBuilder text = new StringBuilder();
                for (PairingCode known : next) {
                    text.append(known.text).append('\n');
                }
                storage.write(text.toString());
            }
            told = new ArrayList<>(listeners);
        }
        for (Runnable listener : told) {
            listener.run();
        }
    }

    synchronized void listen(Runnable listener) {
        listeners.add(listener);
    }
}
