package com.flowforge.common.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.flowforge.common.FlowForgeProperties;
import com.flowforge.support.ApiTest;
import java.nio.file.Path;
import java.util.Base64;
import org.junit.jupiter.api.Test;

class SecretCipherTest {

    private final SecretCipher cipher = withKey(ApiTest.ENCRYPTION_KEY);

    @Test
    void roundTripsWithoutRevealingOrRepeatingItself() {
        String first = cipher.encrypt("pässword");

        assertThat(cipher.decrypt(first)).isEqualTo("pässword");
        assertThat(first).doesNotContain("pässword").isNotEqualTo(cipher.encrypt("pässword"));
        assertThat(cipher.encrypt("")).isEmpty();
    }

    @Test
    void reportsValuesItCannotRead() {
        String other = withKey(Base64.getEncoder().encodeToString(new byte[32])).encrypt("x");

        assertThatThrownBy(() -> cipher.decrypt(other)).isInstanceOf(SecretUnreadableException.class);
        assertThatThrownBy(() -> cipher.decrypt("v1:AA==")).isInstanceOf(SecretUnreadableException.class);
        assertThatThrownBy(() -> cipher.decrypt("plain")).isInstanceOf(SecretUnreadableException.class);
        assertThat(cipher.decryptOrNull(other)).isNull();
    }

    @Test
    void rejectsShortKeys() {
        assertThatThrownBy(() -> withKey("AAAA")).hasMessageContaining("32 bytes");
    }

    private static SecretCipher withKey(String key) {
        return new SecretCipher(new FlowForgeProperties(Path.of("unused"), ApiTest.TOKEN, key, false));
    }
}
