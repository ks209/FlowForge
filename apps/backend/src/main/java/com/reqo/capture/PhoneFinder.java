package com.reqo.capture;

import java.io.IOException;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.SocketException;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Hears which phones in the network run an app with the same pairing code, and asks the chosen ones to connect. Nothing
 * here is secret or trusted: both sides prove that they know the code once they are connected.
 *
 * <p>The chosen phones are asked again and again, so that they come back after an app restarts. A phone that is connected
 * already ignores that, so a tester does not take it from another one that way.
 */
class PhoneFinder implements AutoCloseable {

    private static final Logger log = LoggerFactory.getLogger(PhoneFinder.class);

    /** The phone listens on one of the ports after the one in the code. */
    private static final int PHONE_PORTS = 5;

    private static final int INTERVAL_MS = 3_000;
    private static final long FORGET_AFTER_MS = 10_000;
    private static final int MAX_PHONES = 100;
    private static final int MAX_NAME = 100;

    private record Found(String name, InetSocketAddress address, long seenAt) {}

    private final DatagramSocket socket;
    private final int port;
    private final Pattern announcement;
    private final String invitation;
    private final Set<String> chosen;
    private final Map<String, Found> found = new ConcurrentHashMap<>();

    /** @param chosen what identifies the chosen phones, which outlives this finder */
    PhoneFinder(int port, String pairingId, Set<String> chosen) throws SocketException {
        this.port = port;
        this.announcement = Pattern.compile("REQO! " + pairingId + " ([0-9a-f]{32}) (.+)");
        this.invitation = "REQO+ " + pairingId + " ";
        this.chosen = chosen;
        this.socket = new DatagramSocket(port);
        Thread.ofPlatform().daemon().name("capture-phones").start(this::run);
    }

    Collection<Phone> phones() {
        long now = System.currentTimeMillis();
        found.values().removeIf(phone -> now - phone.seenAt() > FORGET_AFTER_MS);
        return found.entrySet().stream()
                .map(entry -> new Phone(entry.getKey(), entry.getValue().name(), host(entry.getValue()), false))
                .toList();
    }

    /** Asks a phone that was found. Gives false if it is gone. */
    boolean connect(String id) {
        Found phone = found.get(id);
        if (phone == null) {
            return false;
        }
        chosen.addAll(identities(id, phone));
        log.info("Asked {} at {} to connect", phone.name(), phone.address());
        invite(phone.address(), true);
        return true;
    }

    /** Asks whatever app runs at the address, which also works where phones cannot be found. */
    void connect(InetAddress address) {
        chosen.add(address.getHostAddress());
        log.info("Asked the apps at {} to connect", address.getHostAddress());
        inviteAll(address, true);
    }

    /** Leaves a phone alone from now on. */
    void forget(String id, String address) {
        chosen.remove(address);
        chosen.remove(id);
        Found phone = found.get(id);
        if (phone != null) {
            chosen.removeAll(identities(id, phone));
            chosen.remove(host(phone)); // which differs from the connection's when the phone is in two networks
        }
    }

    /**
     * The id stays when the phone moves to another network, and the name with the address stays when the app restarts.
     */
    private static List<String> identities(String id, Found phone) {
        return List.of(id, phone.name() + "@" + host(phone));
    }

    private void run() {
        DatagramPacket packet = new DatagramPacket(new byte[512], 512);
        long nextRound = System.nanoTime();
        while (!socket.isClosed()) {
            try {
                long left = (nextRound - System.nanoTime()) / 1_000_000;
                if (left <= 0) {
                    for (String address : chosen) {
                        if (CaptureService.IP_ADDRESS.matcher(address).matches()) {
                            inviteAll(InetAddress.getByName(address), false);
                        }
                    }
                    nextRound = System.nanoTime() + INTERVAL_MS * 1_000_000L;
                    continue;
                }
                socket.setSoTimeout((int) left);
                packet.setLength(512);
                socket.receive(packet);
                heard(new String(packet.getData(), 0, packet.getLength(), StandardCharsets.UTF_8),
                        (InetSocketAddress) packet.getSocketAddress());
            } catch (SocketTimeoutException e) {
                // Time for the next round.
            } catch (IOException e) {
                // Closed, or a phone is gone, which Windows reports here.
            }
        }
    }

    private void heard(String text, InetSocketAddress from) {
        Matcher matcher = announcement.matcher(text);
        if (!matcher.matches() || (found.size() >= MAX_PHONES && !found.containsKey(matcher.group(1)))) {
            return;
        }
        String name = matcher.group(2).replaceAll("\\p{Cntrl}", "");
        Found phone = new Found(name.substring(0, Math.min(name.length(), MAX_NAME)), from, System.currentTimeMillis());
        Found known = found.get(matcher.group(1));
        // A phone in two networks is heard from both. It keeps the first address as long as that one is heard.
        if (known == null || known.address().equals(from) || phone.seenAt() - known.seenAt() > FORGET_AFTER_MS) {
            found.put(matcher.group(1), phone);
            // An app that has restarted takes the place of its earlier self.
            found.entrySet().removeIf(entry -> !entry.getKey().equals(matcher.group(1))
                    && entry.getValue().address().equals(from) && entry.getValue().name().equals(phone.name()));
        }
        if (identities(matcher.group(1), phone).stream().anyMatch(chosen::contains)) {
            invite(from, false);
        }
    }

    private void inviteAll(InetAddress address, boolean now) {
        for (int i = 1; i <= PHONE_PORTS; i++) {
            invite(new InetSocketAddress(address, port + i), now);
        }
    }

    private void invite(InetSocketAddress address, boolean now) {
        byte[] text = (invitation + (now ? "now" : "auto")).getBytes(StandardCharsets.US_ASCII);
        try {
            socket.send(new DatagramPacket(text, text.length, address));
        } catch (IOException e) {
            log.debug("A phone could not be asked to connect", e);
        }
    }

    private static String host(Found phone) {
        return phone.address().getAddress().getHostAddress();
    }

    @Override
    public void close() {
        socket.close();
    }
}
