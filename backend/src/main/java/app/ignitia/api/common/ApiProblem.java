package app.ignitia.api.common;

public class ApiProblem extends RuntimeException {
    public final int status;
    public final String code;

    public ApiProblem(int status, String code, String detail) {
        super(detail);
        this.status = status;
        this.code = code;
    }
}
