package kz.astanait.incubator.common;

import java.net.URI;

import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;

/** Единая сборка ProblemDetail (RFC 7807) для контроллеров и фильтров безопасности. */
public final class ProblemDetails {

    private ProblemDetails() {
    }

    public static ProblemDetail of(HttpStatusCode status, String title, String detail, String path) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(status, detail);
        pd.setTitle(title);
        if (path != null) {
            pd.setInstance(URI.create(path));
        }
        return pd;
    }
}
