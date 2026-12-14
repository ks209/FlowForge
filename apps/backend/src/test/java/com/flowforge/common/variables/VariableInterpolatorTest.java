package com.flowforge.common.variables;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Map;
import org.junit.jupiter.api.Test;

class VariableInterpolatorTest {

    private final VariableInterpolator interpolator = new VariableInterpolator(Map.of(
            "host", "localhost:8080",
            "baseUrl", "http://{{host}}/v1",
            "odd", "$1 \\ {}",
            "a", "{{b}}",
            "b", "{{a}}")::get);

    @Test
    void replacesNestedAndRepeatedVariables() {
        assertThat(interpolator.apply("{{baseUrl}}/x?h={{ host }}&h={{host}}"))
                .isEqualTo("http://localhost:8080/v1/x?h=localhost:8080&h=localhost:8080");
        assertThat(interpolator.missing()).isEmpty();
    }

    @Test
    void insertsValuesLiterally() {
        assertThat(interpolator.apply("[{{odd}}]")).isEqualTo("[$1 \\ {}]");
    }

    @Test
    void collectsEveryMissingNameAndLeavesOtherBracesAlone() {
        assertThat(interpolator.apply("{{token}} {{orderId}} {{token}} {{}} {\"a\":{\"b\":1}}"))
                .isEqualTo("{{token}} {{orderId}} {{token}} {{}} {\"a\":{\"b\":1}}");
        assertThat(interpolator.missing()).containsExactly("token", "orderId");
    }

    @Test
    void refusesCircularReferences() {
        assertThatThrownBy(() -> interpolator.apply("{{a}}")).isInstanceOf(CircularVariableException.class);
    }
}
