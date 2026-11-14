package com.athensgame.platform.exceptions;

import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
class ApiExceptionHandler {

    @ExceptionHandler(PlatformException.class)
    ProblemDetail handle(PlatformException exception) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(exception.code().status(), exception.getMessage());
        problem.setProperty("code", exception.code().name());
        return problem;
    }
}
