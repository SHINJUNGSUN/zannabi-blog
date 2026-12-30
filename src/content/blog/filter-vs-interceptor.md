---
title: 'Filter와 Interceptor는 어디서 갈릴까: 요청 하나를 로그로 따라가기'
description: '서블릿 Filter는 DispatcherServlet 바깥에서, Spring Interceptor는 그 안에서 요청을 본다. 정상 응답, 처리한 예외, 처리하지 않은 예외, 없는 주소 네 가지 요청으로 둘의 실행 순서와 차이를 확인했다.'
pubDate: '2021-11-09'
category: '테크'
subcategory: 'Spring'
tags: ['Spring', 'Servlet', 'Spring MVC']
image: '/posts/covers/spring.webp'
alt: '연둣빛 반투명한 잎사귀 모양 판들이 겹쳐 휘어 오르는 추상 그림'
coverLabel: 'spring'
coverTitle: 'Filter · Interceptor'
draft: false
publishAt: '2026-12-21'
---

> Filter와 Interceptor는 무엇이 다를까?

요청이 컨트롤러에 닿기 전에 공통 처리를 끼워 넣는 방법은 두 가지다. 서블릿의 `Filter`와 Spring MVC의 `HandlerInterceptor`. 로그를 남기거나 인증을 확인하는 정도라면 둘 다 할 수 있어서 어느 쪽에 둘지 헷갈린다. 둘을 함께 걸어 두고 요청 네 개를 보내 로그로 비교했다. 환경은 Spring Boot 2.5.6, JDK 17이다.

## 실험 준비

`Filter`는 서블릿 표준 인터페이스다. `@Component`로 빈 등록만 하면 Spring Boot가 서블릿 컨테이너(여기서는 내장 톰캣)에 필터로 붙여 준다.

```java
@Component
public class LogFilter implements Filter {
    @Override
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain) throws IOException, ServletException {
        HttpServletRequest request = (HttpServletRequest) req;
        System.out.println("Filter      시작  " + request.getDispatcherType() + " " + request.getRequestURI());
        try {
            chain.doFilter(req, res);
            System.out.println("Filter      끝    " + request.getRequestURI());
        } catch (Exception e) {
            System.out.println("Filter      예외  " + e.getClass().getSimpleName() + ": " + e.getMessage());
            throw e;
        }
    }
}
```

`HandlerInterceptor`는 Spring MVC의 인터페이스다. 컨트롤러 실행 전(`preHandle`), 실행 후(`postHandle`), 응답이 끝난 뒤(`afterCompletion`) 세 지점이 있고, `WebMvcConfigurer`로 등록한다.

```java
public class LogInterceptor implements HandlerInterceptor {
    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        String target = handler instanceof HandlerMethod ? ((HandlerMethod) handler).getShortLogMessage() : handler.getClass().getSimpleName();
        System.out.println("Interceptor preHandle        " + request.getRequestURI() + " -> " + target);
        return true;
    }

    @Override
    public void postHandle(HttpServletRequest request, HttpServletResponse response, Object handler, ModelAndView mav) {
        System.out.println("Interceptor postHandle       " + request.getRequestURI());
    }

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response, Object handler, Exception ex) {
        System.out.println("Interceptor afterCompletion  " + request.getRequestURI() + " ex=" + ex + " status=" + response.getStatus());
    }
}

@Configuration
public class WebConfig implements WebMvcConfigurer {
    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new LogInterceptor());
    }
}
```

컨트롤러에는 정상 응답(`/hello`), `@ExceptionHandler`가 처리하는 예외(`/handled`), 아무도 처리하지 않는 예외(`/boom`) 세 메서드를 뒀다.

```java
@RestController
public class HelloController {
    @GetMapping("/hello")
    public String hello() {
        System.out.println("Controller  hello()");
        return "hello";
    }

    @GetMapping("/handled")
    public String handled() {
        System.out.println("Controller  handled()");
        throw new IllegalArgumentException("잘못된 요청");
    }

    @GetMapping("/boom")
    public String boom() {
        System.out.println("Controller  boom()");
        throw new IllegalStateException("처리 안 한 예외");
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public String onBadRequest(IllegalArgumentException e) {
        System.out.println("Controller  @ExceptionHandler " + e.getMessage());
        return "bad request";
    }
}
```

## 정상 요청: Filter가 Interceptor를 감싼다

`GET /hello`의 로그다.

```text
Filter      시작  REQUEST /hello
Interceptor preHandle        /hello -> demo.HelloController#hello[0 args]
Controller  hello()
Interceptor postHandle       /hello
Interceptor afterCompletion  /hello ex=null status=200
Filter      끝    /hello
```

Filter가 가장 먼저 시작해서 가장 늦게 끝난다. 둘의 자리가 다르기 때문이다. 요청은 톰캣 → Filter 체인 → `DispatcherServlet` 순서로 들어오고, Interceptor는 `DispatcherServlet` 안에서 컨트롤러를 부르기 직전과 직후에 실행된다. Filter 입장에서는 `chain.doFilter()` 한 줄 안에 Spring MVC 전체가 들어 있는 셈이다.

![HTTP 요청이 서블릿 컨테이너 안의 Filter를 지나 DispatcherServlet으로 들어가고, 그 안에서 핸들러 결정, Interceptor preHandle, Controller, postHandle, afterCompletion 순으로 실행된 뒤 다시 Filter를 거쳐 응답으로 나가는 흐름도. 처리하지 않은 예외와 404는 /error 재요청으로 Filter를 건너뛰고 DispatcherServlet에 다시 들어간다.](/posts/filter-vs-interceptor/flow.webp)

`preHandle` 로그에 찍힌 `HelloController#hello`도 볼 만하다. Interceptor는 어떤 컨트롤러 메서드가 요청을 처리할지 정해진 뒤에 불리므로 그 메서드(`HandlerMethod`)를 받는다. 메서드에 붙은 어노테이션을 읽어 권한을 검사하는 일은 그래서 Interceptor에서 한다. Filter가 받는 것은 `ServletRequest`와 `ServletResponse`뿐이라 어느 메서드로 갈지 모른다.

## 처리한 예외: postHandle은 건너뛴다

`GET /handled`는 컨트롤러가 던진 예외를 `@ExceptionHandler`가 400 응답으로 바꾼다.

```text
Filter      시작  REQUEST /handled
Interceptor preHandle        /handled -> demo.HelloController#handled[0 args]
Controller  handled()
Controller  @ExceptionHandler 잘못된 요청
Interceptor afterCompletion  /handled ex=null status=400
Filter      끝    /handled
```

`postHandle`은 컨트롤러가 정상적으로 돌아왔을 때만 불린다. `afterCompletion`은 불렸지만 `ex=null`이다. 예외가 `@ExceptionHandler`에서 처리됐으니 `DispatcherServlet`은 정상 응답으로 보고 예외를 넘기지 않는다. 그래서 "afterCompletion에서 예외를 받아 로그를 남긴다"는 코드는 `@ExceptionHandler`로 처리한 예외를 놓친다. 상태 코드는 `response.getStatus()`로 400을 확인할 수 있다.

Filter도 평소처럼 끝났다. 예외는 Spring MVC 안에서 이미 응답으로 바뀌었기 때문에 Filter까지 올라오지 않는다.

## 처리하지 않은 예외: Interceptor만 두 번 불린다

`GET /boom`은 아무도 예외를 처리하지 않는다.

```text
Filter      시작  REQUEST /boom
Interceptor preHandle        /boom -> demo.HelloController#boom[0 args]
Controller  boom()
Interceptor afterCompletion  /boom ex=java.lang.IllegalStateException: 처리 안 한 예외 status=200
Filter      예외  NestedServletException: Request processing failed; nested exception is java.lang.IllegalStateException: 처리 안 한 예외
Interceptor preHandle        /error -> org.springframework.boot.autoconfigure.web.servlet.error.BasicErrorController#error[1 args]
Interceptor postHandle       /error
Interceptor afterCompletion  /error ex=null status=500
```

이번에는 `afterCompletion`이 예외를 받았다. 이 시점의 상태 코드는 아직 200이다. 500 응답은 이후에 만들어지기 때문에 여기서 상태 코드로 실패를 판단하면 틀린다.

예외는 `DispatcherServlet`을 빠져나가면서 `NestedServletException`으로 감싸져 Filter까지 올라왔다. 그다음 톰캣이 에러 페이지를 만들려고 같은 요청을 `/error`로 다시 보낸다(ERROR 디스패치). Spring Boot의 `BasicErrorController`가 이 요청을 받아 500 응답을 만든다.

`/error` 요청에서 Interceptor는 다시 불렸지만 Filter는 불리지 않았다. Spring Boot가 빈으로 등록한 Filter는 기본으로 첫 요청(REQUEST 디스패치)에만 걸린다. 반면 Interceptor는 ERROR 디스패치로 다시 들어온 요청도 `DispatcherServlet`을 지나므로 다시 실행된다.

## 없는 주소: 정적 리소스 핸들러로 간다

`GET /nothing`은 매핑된 컨트롤러가 없다.

```text
Filter      시작  REQUEST /nothing
Interceptor preHandle        /nothing -> ResourceHttpRequestHandler
Interceptor postHandle       /nothing
Interceptor afterCompletion  /nothing ex=null status=404
Filter      끝    /nothing
Interceptor preHandle        /error -> org.springframework.boot.autoconfigure.web.servlet.error.BasicErrorController#error[1 args]
Interceptor postHandle       /error
Interceptor afterCompletion  /error ex=null status=404
```

컨트롤러가 없는데도 Interceptor가 불렸다. 처리기가 `ResourceHttpRequestHandler`, 곧 정적 파일을 내주는 핸들러다. Spring Boot는 매핑되지 않은 주소를 정적 리소스 요청으로 보고 이 핸들러에 맡긴다. 파일이 없으니 404가 되고, 다시 `/error`로 디스패치되어 Interceptor가 한 번 더 돈다.

그래서 모든 요청에 걸리는 인증 Interceptor를 만들면, 실패한 요청의 `/error`에도 인증 검사를 해서 원래 에러 대신 401이 나갈 수 있다. 정적 리소스 요청에서 `handler`를 `HandlerMethod`로 캐스팅하면 `ClassCastException`이 난다. Interceptor를 등록할 때 `addPathPatterns`와 `excludePathPatterns("/error")`로 범위를 정하고, `handler`의 타입부터 확인하는 이유다.

## 정리

| | Filter | Interceptor |
| --- | --- | --- |
| 소속 | 서블릿 표준, 서블릿 컨테이너가 실행 | Spring MVC, `DispatcherServlet`이 실행 |
| 위치 | `DispatcherServlet` 바깥, 모든 요청 | `DispatcherServlet` 안, 핸들러가 정해진 뒤 |
| 받는 것 | `ServletRequest`, `ServletResponse` | 요청·응답과 처리할 핸들러(`HandlerMethod` 등) |
| 처리한 예외 | 모름 (정상 응답으로 보임) | `postHandle` 생략, `afterCompletion`의 `ex`는 `null` |
| 처리하지 않은 예외 | `NestedServletException`을 받음 | `afterCompletion`에서 받음 |
| `/error` 디스패치 | 기본 설정이면 다시 불리지 않음 | 다시 불림 |

1. Filter는 Spring MVC 전체를 바깥에서 감싼다. 요청·응답 객체를 감싸서 바꾸거나 인코딩, CORS, 보안 처리처럼 어느 컨트롤러로 가든 똑같이 적용할 일에 맞다.
2. Interceptor는 어떤 핸들러로 갈지 정해진 뒤에 실행된다. 메서드의 어노테이션을 보고 판단하는 인증·권한 검사나, 컨트롤러 단위 로깅에 맞다.
3. Interceptor는 `/error`와 정적 리소스 요청에도 불린다. 경로 범위와 `handler` 타입을 확인하지 않으면 엉뚱한 응답이 나간다.

## 참고한 문서

- Interceptor의 세 지점과 `@ResponseBody`에서의 제약: [Spring MVC 문서](https://docs.spring.io/spring-framework/docs/5.3.12/reference/html/web.html#mvc-handlermapping-interceptor)
- 처리한 예외가 `afterCompletion`에 오지 않는 이유: [`HandlerInterceptor` 문서](https://docs.spring.io/spring-framework/docs/5.3.12/javadoc-api/org/springframework/web/servlet/HandlerInterceptor.html)
- `/error`로 오류를 처리하는 방식: [Spring Boot 문서](https://docs.spring.io/spring-boot/docs/2.5.6/reference/htmlsingle/#features.developing-web-applications.spring-mvc.error-handling)
- Filter가 기본으로 첫 요청에만 걸리는 코드: [`AbstractFilterRegistrationBean`](https://github.com/spring-projects/spring-boot/blob/v2.5.6/spring-boot-project/spring-boot/src/main/java/org/springframework/boot/web/servlet/AbstractFilterRegistrationBean.java)
