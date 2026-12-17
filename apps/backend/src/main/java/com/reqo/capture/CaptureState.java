package com.reqo.capture;

import java.util.List;

/**
 * @param wifi        whether phones in the network can connect, and not only over USB
 * @param pairingCode null while capture is off. For the sample app, and for other computers to take over.
 * @param pairingLink what the QR code holds, for phones to pair with. Null while capture is off.
 * @param phones      the connected apps, and with Wi-Fi also those that were found in the network
 */
record CaptureState(boolean running, boolean wifi, int port, String pairingCode, String pairingLink, List<Phone> phones,
        long first, long latest, List<CapturedCall.Summary> calls) {}
