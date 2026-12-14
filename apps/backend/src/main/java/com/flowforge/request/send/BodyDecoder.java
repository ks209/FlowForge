package com.flowforge.request.send;

import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.Charset;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import org.springframework.http.MediaType;

final class BodyDecoder {

    private BodyDecoder() {}

    /** Gives the body as text, or null if it is binary. */
    static String decode(CappedBody body, String contentType) {
        // A cut-off body can end inside a character, which does not make it binary.
        CodingErrorAction onError = body.truncated() ? CodingErrorAction.REPLACE : CodingErrorAction.REPORT;
        try {
            String text = charset(contentType).newDecoder()
                    .onMalformedInput(onError).onUnmappableCharacter(onError)
                    .decode(ByteBuffer.wrap(body.bytes())).toString();
            return text.indexOf('\0') >= 0 ? null : text;
        } catch (CharacterCodingException e) {
            return null;
        }
    }

    private static Charset charset(String contentType) {
        try {
            Charset declared = contentType == null ? null : MediaType.parseMediaType(contentType).getCharset();
            return declared == null ? StandardCharsets.UTF_8 : declared;
        } catch (IllegalArgumentException e) {
            return StandardCharsets.UTF_8;
        }
    }
}
