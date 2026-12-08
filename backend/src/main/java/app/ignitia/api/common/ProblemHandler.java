package app.ignitia.api.common;

import java.util.Map;
import org.springframework.http.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MissingRequestValueException;

@RestControllerAdvice
class ProblemHandler {
    @ExceptionHandler(ApiProblem.class)
    ProblemDetail known(ApiProblem error) {
        return problem(error.status, error.code, error.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail fields(MethodArgumentNotValidException error) {
        var result = invalid();
        result.setProperty("errors", error.getBindingResult().getFieldErrors().stream()
                .map(field -> Map.of("field", field.getField(), "message", field.getDefaultMessage())).toList());
        return result;
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MissingRequestValueException.class})
    ProblemDetail invalid() {
        return problem(400, "VALIDATION_FAILED", "Check the submitted request.");
    }

    @ExceptionHandler(NoResourceFoundException.class)
    ProblemDetail missing() {
        return problem(404, "NOT_FOUND", "This route does not exist.");
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    ProblemDetail method() {
        return problem(405, "METHOD_NOT_ALLOWED", "This method is not supported for the route.");
    }

    @ExceptionHandler(Exception.class)
    ProblemDetail unexpected() {
        return problem(500, "INTERNAL_ERROR", "The request could not be completed.");
    }

    private ProblemDetail problem(int status, String code, String detail) {
        var result = ProblemDetail.forStatusAndDetail(HttpStatusCode.valueOf(status), detail);
        result.setProperty("code", code);
        return result;
    }
}
