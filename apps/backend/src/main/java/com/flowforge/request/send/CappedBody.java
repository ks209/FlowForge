package com.flowforge.request.send;

import java.io.ByteArrayOutputStream;
import java.net.http.HttpResponse.BodySubscriber;
import java.nio.ByteBuffer;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.Flow;

/** A response body that stops downloading at a limit, so a huge or endless response cannot exhaust memory. */
record CappedBody(byte[] bytes, boolean truncated) {

    static BodySubscriber<CappedBody> subscriber(int limit) {
        return new Subscriber(limit);
    }

    private static final class Subscriber implements BodySubscriber<CappedBody> {

        private final int limit;
        private final ByteArrayOutputStream received = new ByteArrayOutputStream();
        private final CompletableFuture<CappedBody> result = new CompletableFuture<>();
        private Flow.Subscription subscription;

        Subscriber(int limit) {
            this.limit = limit;
        }

        @Override
        public CompletionStage<CappedBody> getBody() {
            return result;
        }

        @Override
        public void onSubscribe(Flow.Subscription subscription) {
            this.subscription = subscription;
            subscription.request(Long.MAX_VALUE);
        }

        @Override
        public void onNext(List<ByteBuffer> buffers) {
            if (result.isDone()) {
                return;
            }
            for (ByteBuffer buffer : buffers) {
                byte[] chunk = new byte[Math.min(buffer.remaining(), limit - received.size())];
                buffer.get(chunk);
                received.writeBytes(chunk);
                if (buffer.hasRemaining()) {
                    subscription.cancel();
                    result.complete(new CappedBody(received.toByteArray(), true));
                    return;
                }
            }
        }

        @Override
        public void onError(Throwable error) {
            result.completeExceptionally(error);
        }

        @Override
        public void onComplete() {
            result.complete(new CappedBody(received.toByteArray(), false));
        }
    }
}
