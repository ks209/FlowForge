package com.flowforge.inspector;

import java.io.IOException;
import java.net.BindException;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.concurrent.TimeUnit;

/**
 * Tells the computers in the network that this app is here, and waits for one of them to ask for a connection. Nothing in
 * these messages is secret or trusted: both sides prove who they are once they are connected.
 */
final class Beacon implements Runnable {

    interface Invited {
        /** @param chosen whether a person has just asked for it, so that it goes before an existing connection */
        void by(String address, boolean chosen);
    }

    /** The ports after the one in the code, so that several apps on a phone can be reached. */
    static final int PORTS = 5;

    private static final int INTERVAL_MS = 3_000;

    private final PairingCode code;
    private final byte[] announcement;
    private final String invitation;
    private final Invited invited;

    Beacon(PairingCode code, String instance, String name, Invited invited) {
        this.code = code;
        this.announcement = ("FLOWFORGE! " + code.id() + " " + instance + " " + name).getBytes(StandardCharsets.UTF_8);
        this.invitation = "FLOWFORGE+ " + code.id() + " ";
        this.invited = invited;
    }

    @Override
    public void run() {
        while (true) {
            try (DatagramSocket socket = open()) {
                while (true) {
                    announce(socket);
                    listen(socket);
                }
            } catch (IOException | RuntimeException e) {
                // No network, or the app may not use it yet. Try again later.
            }
            try {
                Thread.sleep(INTERVAL_MS);
            } catch (InterruptedException e) {
                return;
            }
        }
    }

    private DatagramSocket open() throws IOException {
        for (int i = 1; i <= PORTS; i++) {
            try {
                DatagramSocket socket = new DatagramSocket(code.port + i);
                socket.setBroadcast(true);
                return socket;
            } catch (BindException e) {
                // Another app has this one.
            }
        }
        DatagramSocket socket = new DatagramSocket(); // can still be found, but not by its address
        socket.setBroadcast(true);
        return socket;
    }

    private void announce(DatagramSocket socket) throws IOException {
        // Every network by itself, because the general address reaches only one, which may be mobile data.
        Set<InetAddress> addresses = new LinkedHashSet<>();
        for (NetworkInterface network : Collections.list(NetworkInterface.getNetworkInterfaces())) {
            if (network.isUp() && !network.isLoopback()) {
                for (InterfaceAddress address : network.getInterfaceAddresses()) {
                    if (address.getBroadcast() != null) {
                        addresses.add(address.getBroadcast());
                    }
                }
            }
        }
        for (InetAddress address : addresses) {
            try {
                socket.send(new DatagramPacket(announcement, announcement.length, address, code.port));
            } catch (IOException e) {
                // This network does not allow it. Another one may, and typing the phone's address still works.
            }
        }
    }

    private void listen(DatagramSocket socket) throws IOException {
        long end = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(INTERVAL_MS);
        DatagramPacket packet = new DatagramPacket(new byte[256], 256);
        while (true) {
            long left = TimeUnit.NANOSECONDS.toMillis(end - System.nanoTime());
            if (left <= 0) {
                return;
            }
            socket.setSoTimeout((int) left);
            packet.setLength(256);
            try {
                socket.receive(packet);
            } catch (SocketTimeoutException e) {
                return;
            }
            String text = new String(packet.getData(), 0, packet.getLength(), StandardCharsets.UTF_8);
            if (text.startsWith(invitation)) {
                invited.by(packet.getAddress().getHostAddress(), text.endsWith(" now"));
            }
        }
    }
}
