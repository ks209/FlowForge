package com.reqo.capture;

import com.reqo.common.security.SecretCipher;
import com.reqo.common.security.SecretUnreadableException;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.security.SecureRandom;
import java.time.Clock;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** Keeps one pairing, so that the code in an app stays valid until it is reset. */
@Service
class PairingService {

    // Stored keystores were made under the app's former name, so this stays.
    static final String ALIAS = "flowforge";

    private static final Logger log = LoggerFactory.getLogger(PairingService.class);

    private final CapturePairingRepository repository;
    private final SecretCipher cipher;
    private final Clock clock;

    PairingService(CapturePairingRepository repository, SecretCipher cipher, Clock clock) {
        this.repository = repository;
        this.cipher = cipher;
        this.clock = clock;
    }

    /** Gives the stored pairing, or a new one if there is none that can be read. */
    Pairing get() {
        List<CapturePairing> stored = repository.findAll();
        if (!stored.isEmpty()) {
            try {
                String token = cipher.decrypt(stored.getFirst().getToken());
                return open(token, Base64.getDecoder().decode(cipher.decrypt(stored.getFirst().getKeystore())));
            } catch (SecretUnreadableException e) {
                log.warn("The stored pairing cannot be decrypted. Making a new one.");
            }
        }
        return reset();
    }

    Pairing reset() {
        byte[] random = new byte[16];
        new SecureRandom().nextBytes(random);
        return use(HexFormat.of().formatHex(random));
    }

    /** Takes over the secret of another computer, so that this one can see the same apps. */
    Pairing use(String token) {
        byte[] keystore = createKeystore(token); // before any database work, because it takes a moment
        repository.deleteAll();
        repository.save(new CapturePairing(
                cipher.encrypt(token), cipher.encrypt(Base64.getEncoder().encodeToString(keystore)), clock.instant()));
        return open(token, keystore);
    }

    private static Pairing open(String token, byte[] bytes) {
        try {
            KeyStore keystore = KeyStore.getInstance("PKCS12");
            keystore.load(new ByteArrayInputStream(bytes), token.toCharArray());
            return new Pairing(token, keystore);
        } catch (GeneralSecurityException | IOException e) {
            throw new IllegalStateException("The certificate cannot be opened", e);
        }
    }

    /** Makes a key and a self-signed certificate with the JDK's own keytool, as Java has no public API for it. */
    private static byte[] createKeystore(String password) {
        try {
            Path directory = Files.createTempDirectory("reqo-pairing");
            Path file = directory.resolve("pairing.p12");
            try {
                // The password goes through the environment, which process listings do not show.
                ProcessBuilder builder = new ProcessBuilder(
                        Path.of(System.getProperty("java.home"), "bin", "keytool").toString(),
                        "-genkeypair", "-alias", ALIAS, "-keyalg", "EC", "-groupname", "secp256r1",
                        "-sigalg", "SHA256withECDSA", "-dname", "CN=Reqo", "-validity", "7300",
                        "-storetype", "PKCS12", "-keystore", file.toString(), "-storepass:env", "REQO_STOREPASS")
                        .redirectErrorStream(true)
                        .redirectOutput(ProcessBuilder.Redirect.DISCARD);
                builder.environment().put("REQO_STOREPASS", password);
                Process process = builder.start();
                if (!process.waitFor(30, TimeUnit.SECONDS)) {
                    process.destroyForcibly();
                    throw new IllegalStateException("keytool did not finish");
                }
                if (process.exitValue() != 0) {
                    throw new IllegalStateException("keytool failed with exit code " + process.exitValue());
                }
                return Files.readAllBytes(file);
            } finally {
                Files.deleteIfExists(file);
                Files.deleteIfExists(directory);
            }
        } catch (IOException e) {
            throw new IllegalStateException("A certificate could not be made", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while making a certificate", e);
        }
    }
}
