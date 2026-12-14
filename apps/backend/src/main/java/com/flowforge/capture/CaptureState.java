package com.flowforge.capture;

import java.util.List;

/**
 * @param wifi        whether phones in the network can connect, and not only over USB
 * @param pairingCode null while capture is off
 * @param phones      the connected apps, and with Wi-Fi also those that were found in the network
 */
record CaptureState(boolean running, boolean wifi, int port, String pairingCode, List<Phone> phones,
        long first, long latest, List<CapturedCall.Summary> calls) {}
