---
title: 'Spring MVC는 요청을 어떻게 처리할까: DispatcherServlet 안을 로그로 들여다보기'
description: 'DispatcherServlet은 핸들러를 찾고, 어댑터로 컨트롤러를 부르고, 반환값을 응답으로 바꾼다. JSON을 돌려주는 요청과 뷰 이름을 돌려주는 요청을 로그로 따라가며 각 단계에서 누가 일하는지 확인했다.'
pubDate: '2021-11-23'
category: '테크'
subcategory: 'Spring'
tags: ['Spring', 'Spring MVC', 'DispatcherServlet']
image: '/posts/covers/spring.webp'
alt: '연둣빛 반투명한 잎사귀 모양 판들이 겹쳐 휘어 오르는 추상 그림'
coverLabel: 'spring'
coverTitle: 'DispatcherServlet'
draft: false
publishAt: '2026-12-21'
---

> Spring MVC는 요청을 어떻게 처리할까?

[지난 글](/blog/filter-vs-interceptor)에서는 Filter와 Interceptor가 요청의 어느 지점에 끼어드는지 봤다. Interceptor는 `DispatcherServlet` 안에서 컨트롤러 앞뒤로 불렸다. 이번에는 그 안을 더 들여다본다. 컨트롤러 메서드의 `@PathVariable`은 누가 채우는지, 반환한 객체는 누가 JSON으로 바꾸는지, 뷰 이름은 누가 화면으로 바꾸는지를 로그로 확인했다. 환경은 지난 글과 같은 Spring Boot 2.5.6, JDK 17이다.

## 호출 경로: 모든 요청은 doDispatch를 지난다

컨트롤러 메서드 안에서 스택을 찍으면 요청이 어떤 길로 들어왔는지 보인다. 스프링 웹과 서블릿 프레임만 골라 바깥쪽부터 적었다.

```text
OncePerRequestFilter.doFilter
CharacterEncodingFilter.doFilterInternal
OncePerRequestFilter.doFilter
FormContentFilter.doFilterInternal
OncePerRequestFilter.doFilter
RequestContextFilter.doFilterInternal
HttpServlet.service
FrameworkServlet.service
HttpServlet.service
FrameworkServlet.doGet
FrameworkServlet.processRequest
DispatcherServlet.doService
DispatcherServlet.doDispatch
AbstractHandlerMethodAdapter.handle
RequestMappingHandlerAdapter.handleInternal
RequestMappingHandlerAdapter.invokeHandlerMethod
ServletInvocableHandlerMethod.invokeAndHandle
InvocableHandlerMethod.invokeForRequest
InvocableHandlerMethod.doInvoke
UserController.user
```

Spring Boot가 기본으로 거는 필터 세 개를 지나 `HttpServlet.service`로 들어온다. `DispatcherServlet`도 결국 서블릿이라 톰캣이 `service()`를 부르고, `doGet` → `processRequest` → `doService`를 거쳐 `doDispatch`에 닿는다. 요청 처리의 순서는 모두 `doDispatch` 한 메서드에 들어 있다.

스택에서 컨트롤러 바로 위를 보면 `DispatcherServlet` 다음에 `RequestMappingHandlerAdapter`라는 어댑터가 있다. 컨트롤러는 이 어댑터가 부르고, 그 안에서 `InvocableHandlerMethod`가 리플렉션으로 메서드를 실행한다.

![HTTP 요청이 DispatcherServlet.doDispatch 안에서 핸들러 찾기, 어댑터 고르기, Interceptor preHandle, HandlerAdapter.handle(인자 해석, Controller, 반환값 처리), postHandle, 뷰 렌더링, afterCompletion 순서로 처리된 뒤 응답으로 나가는 흐름도. @ResponseBody면 반환값 처리 단계에서 메시지 컨버터가 JSON을 바로 쓰고 뷰 렌더링은 건너뛴다.](/posts/spring-mvc-flow/flow.webp)

## 전략 목록: DispatcherServlet은 직접 일하지 않는다

`doDispatch`는 일을 나눠 맡길 객체 목록을 들고 있다. 첫 요청이 들어올 때 스프링 컨테이너에서 찾아 채운다. 리플렉션으로 그 목록을 꺼내 보면 다음과 같다.

```text
handlerMappings
  RequestMappingHandlerMapping
  BeanNameUrlHandlerMapping
  RouterFunctionMapping
  SimpleUrlHandlerMapping
  WelcomePageHandlerMapping
handlerAdapters
  RequestMappingHandlerAdapter
  HandlerFunctionAdapter
  HttpRequestHandlerAdapter
  SimpleControllerHandlerAdapter
handlerExceptionResolvers
  DefaultErrorAttributes
  HandlerExceptionResolverComposite
viewResolvers
  ContentNegotiatingViewResolver
  BeanNameViewResolver
  ViewResolverComposite
  InternalResourceViewResolver
```

`doDispatch`는 이 목록을 앞에서부터 물어본다. 요청을 처리할 핸들러를 `HandlerMapping`들에게 묻고, 그 핸들러를 실행할 줄 아는 `HandlerAdapter`를 고른다. `@RequestMapping`이 붙은 메서드는 맨 앞의 `RequestMappingHandlerMapping`이 찾고 `RequestMappingHandlerAdapter`가 실행한다. 지난 글에서 없는 주소가 `ResourceHttpRequestHandler`로 간 것은 `SimpleUrlHandlerMapping`이 `/**`를 정적 리소스로 잡고 있어서다.

어댑터를 한 겹 두는 이유도 목록에서 보인다. 핸들러의 모양이 여러 가지다. `@RequestMapping` 메서드, 함수형 라우터, `HttpRequestHandler`, 예전 방식의 `Controller` 인터페이스를 각각의 어댑터가 맡으니 `doDispatch`는 핸들러 종류를 몰라도 `adapter.handle()` 한 줄로 실행할 수 있다.

## JSON 응답: 반환값 처리기가 바로 응답을 쓴다

어댑터 안에서 무슨 일이 일어나는지 보려고, `RequestMappingHandlerAdapter`가 가진 인자 해석기(`HandlerMethodArgumentResolver`) 27개와 반환값 처리기(`HandlerMethodReturnValueHandler`) 15개를 로그를 찍는 껍데기로 감쌌다. 컨트롤러는 다음과 같다.

```java
@RestController
public class UserController {
    @GetMapping("/api/users/{id}")
    public User user(@PathVariable long id, @RequestParam(defaultValue = "false") boolean verbose) {
        return new User(id, "kim");
    }
}
```

`GET /api/users/7?verbose=true`의 로그다. `DEBUG`로 시작하는 줄은 스프링이 남긴 로그다.

```text
DEBUG RequestMappingHandlerMapping : Mapped to demo.UserController#user(long, boolean)
Interceptor preHandle
Argument    PathVariableMethodArgumentResolver -> long id = 7
Argument    RequestParamMethodArgumentResolver -> boolean verbose = true
Controller  user(id=7, verbose=true)
ReturnValue RequestResponseBodyMethodProcessor <- User[id=7, name=kim]
DEBUG RequestResponseBodyMethodProcessor : Using 'application/json', given [*/*] and supported [application/json, application/*+json, application/json, application/*+json]
DEBUG RequestResponseBodyMethodProcessor : Writing [User[id=7, name=kim]]
Interceptor postHandle  mav=null committed=true
Interceptor afterCompletion  committed=true
```

인자마다 맡는 해석기가 다르다. `@PathVariable`은 `PathVariableMethodArgumentResolver`가 URL에서 `7`을 꺼내 `long`으로 바꾸고, `@RequestParam`은 `RequestParamMethodArgumentResolver`가 쿼리 문자열의 `"true"`를 `boolean`으로 바꾼다. 컨트롤러는 이미 변환된 값을 받는다.

반환값은 `RequestResponseBodyMethodProcessor`가 받았다. `@RestController`에 들어 있는 `@ResponseBody` 때문이다. 이 처리기는 요청의 `Accept`(`*/*`)와 쓸 수 있는 형식을 맞춰 `application/json`을 고르고, Jackson 메시지 컨버터로 `User`를 JSON으로 바꿔 응답 본문에 쓴다.

`postHandle` 로그는 `mav=null`, `committed=true`다. 응답은 반환값 처리 단계에서 이미 클라이언트로 나갔다. 그래서 `postHandle`에서 응답 헤더를 추가해도 `@ResponseBody` 응답에는 반영되지 않는다. 헤더를 바꿔야 한다면 `preHandle`이나 `ResponseBodyAdvice`에서 해야 한다.

## 뷰 이름: postHandle 다음에 화면을 그린다

이번에는 문자열을 뷰 이름으로 돌려주는 컨트롤러다. 템플릿 엔진 없이 `hello`라는 이름의 `View` 빈을 직접 만들었다.

```java
@Controller
public class PageController {
    @GetMapping("/page")
    public String page(Model model) {
        model.addAttribute("name", "kim");
        return "hello";
    }
}

@Component("hello")
public class HelloView implements View {
    @Override
    public String getContentType() {
        return "text/html;charset=UTF-8";
    }

    @Override
    public void render(Map<String, ?> model, HttpServletRequest request, HttpServletResponse response) throws Exception {
        response.setContentType("text/html;charset=UTF-8");
        response.getWriter().write("<h1>hello " + model.get("name") + "</h1>");
    }
}
```

`GET /page`의 로그다.

```text
DEBUG RequestMappingHandlerMapping : Mapped to demo.PageController#page(Model)
Interceptor preHandle
Argument    ModelMethodProcessor -> Model model = {}
Controller  page()
ReturnValue ViewNameMethodReturnValueHandler <- hello
Interceptor postHandle  mav=hello committed=false
View        render model=[name]
Interceptor afterCompletion  committed=false
```

반환값 처리기가 `ViewNameMethodReturnValueHandler`로 바뀌었다. 이 처리기는 응답을 쓰지 않고 뷰 이름만 `ModelAndView`에 담는다. 그래서 `postHandle`에서 `mav=hello`가 보이고 응답도 아직 나가지 않았다. 화면은 `postHandle` 다음에 그린다. `ViewResolver`가 이름 `hello`로 `View`를 찾고, `render()`가 모델을 받아 HTML을 쓴다. 뷰를 쓰는 요청이라면 `postHandle`에서 모델에 값을 더해도 화면에 반영된다.

## 처음엔 404가 났다: 뷰는 Content-Type으로도 고른다

위 `HelloView`에서 `getContentType()`은 처음엔 없었다. 그때 `GET /page`는 404를 돌려줬다.

```text
ReturnValue ViewNameMethodReturnValueHandler <- hello
Interceptor postHandle  mav=hello committed=false
Interceptor preHandle
Interceptor postHandle  mav=null committed=true
Interceptor afterCompletion  committed=true
Interceptor afterCompletion  committed=true
DEBUG RequestMappingHandlerMapping : Mapped to org.springframework.boot.autoconfigure.web.servlet.error.BasicErrorController#error(HttpServletRequest)
```

`View render`가 없고, `postHandle` 다음에 Interceptor가 한 번 더 돈다. 내 `HelloView`가 아니라 `InternalResourceViewResolver`가 만든 `InternalResourceView`가 골라져서 `hello`라는 주소로 forward했고, 그런 주소는 없으니 404가 된 것이다.

원인은 뷰 리졸버 목록의 맨 앞에 있는 `ContentNegotiatingViewResolver`다. 이 리졸버는 뒤에 있는 리졸버들에게 이름 `hello`로 후보 뷰를 모두 받아 온 다음, 요청이 원하는 형식과 각 뷰의 `getContentType()`을 비교해 하나를 고른다. `BeanNameViewResolver`가 `HelloView`를 찾아 줬지만 Content-Type이 비어 있어 비교 대상에서 빠졌고, `text/html`을 가진 `InternalResourceView`가 뽑혔다. `getContentType()`을 채우자 `HelloView`가 골라졌다. 같은 이름의 뷰가 여러 리졸버에서 나올 수 있다면 어느 뷰가 골라질지 Content-Type까지 봐야 한다.

## 정리

| 단계 | 맡는 객체 | 확인한 것 |
| --- | --- | --- |
| 핸들러 찾기 | `HandlerMapping` | `@RequestMapping` 메서드는 `RequestMappingHandlerMapping`이 찾는다 |
| 핸들러 실행 | `HandlerAdapter` | 핸들러 모양이 달라도 `doDispatch`는 `adapter.handle()`만 부른다 |
| 인자 준비 | `HandlerMethodArgumentResolver` | 어노테이션마다 다른 해석기가 값을 꺼내 타입을 바꾼다 |
| 반환값 처리 | `HandlerMethodReturnValueHandler` | `@ResponseBody`면 여기서 응답을 쓰고, 뷰 이름이면 `ModelAndView`만 만든다 |
| 화면 그리기 | `ViewResolver`, `View` | `postHandle` 다음에 실행되고, 후보 뷰는 Content-Type으로도 고른다 |

1. `DispatcherServlet`은 순서만 정하고 실제 일은 목록에 든 전략 객체들이 한다. `doDispatch` 한 메서드를 따라가면 전체 흐름이 보인다.
2. `@ResponseBody` 응답은 반환값 처리 단계에서 이미 나간다. `postHandle`에서 응답을 바꾸려는 코드는 JSON API에서는 효과가 없다.
3. 뷰 이름을 돌려주면 `postHandle` 다음에 화면을 그린다. 원하는 뷰가 안 골라지면 리졸버 순서와 뷰의 Content-Type을 확인한다.

## 참고한 문서

- 요청 처리 순서: [Spring MVC 문서](https://docs.spring.io/spring-framework/docs/5.3.12/reference/html/web.html#mvc-servlet-sequence), [`DispatcherServlet` 소스](https://github.com/spring-projects/spring-framework/blob/v5.3.12/spring-webmvc/src/main/java/org/springframework/web/servlet/DispatcherServlet.java)
- `HandlerMapping`, `HandlerAdapter`의 역할: [Special Bean Types](https://docs.spring.io/spring-framework/docs/5.3.12/reference/html/web.html#mvc-servlet-special-bean-types)
- 컨트롤러가 받을 수 있는 인자와 반환값: [Method Arguments](https://docs.spring.io/spring-framework/docs/5.3.12/reference/html/web.html#mvc-ann-arguments), [Return Values](https://docs.spring.io/spring-framework/docs/5.3.12/reference/html/web.html#mvc-ann-return-types)
- Content-Type으로 뷰를 고르는 방식: [`ContentNegotiatingViewResolver` 문서](https://docs.spring.io/spring-framework/docs/5.3.12/javadoc-api/org/springframework/web/servlet/view/ContentNegotiatingViewResolver.html)
