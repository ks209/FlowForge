package com.flowforge.request.send;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.flowforge.request.KeyValue;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

class UrlBuilderTest {

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            localhost:8080/a              | http://localhost:8080/a
            https://x.test/a b/é?q=1 2#f  | https://x.test/a%20b/%C3%A9?q=1%202
            https://x.test/a%20b?c=50%    | https://x.test/a%20b?c=50%25
            https://x.test?ids[]=1        | https://x.test?ids%5B%5D=1
            http://[::1]:9000/a           | http://[::1]:9000/a
            """)
    void acceptsWhatABrowserWould(String typed, String expected) {
        assertThat(UrlBuilder.build(typed, List.of())).hasToString(expected);
    }

    @Test
    void appendsEncodedParameters() {
        List<KeyValue> params = List.of(new KeyValue("q", "a&b c+d", true), new KeyValue("é", "", true));

        assertThat(UrlBuilder.build("http://x.test/s", params)).hasToString("http://x.test/s?q=a%26b%20c%2Bd&%C3%A9=");
        assertThat(UrlBuilder.build("http://x.test/s?p=1", params).toString()).startsWith("http://x.test/s?p=1&q=");
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "   ", "ftp://x.test", "file:///etc/passwd", "http://", "http://my host/"})
    void rejectsAddressesThatCannotBeCalled(String typed) {
        assertThatThrownBy(() -> UrlBuilder.build(typed, List.of()))
                .isInstanceOfSatisfying(SendException.class, e -> assertThat(e.code()).isEqualTo("INVALID_URL"));
    }
}
