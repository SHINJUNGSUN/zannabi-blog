---
title: '@ResponseBody를 빠뜨리면 왜 404가 날까: @ResponseBody와 @RestController'
description: '같은 객체를 반환해도 @ResponseBody가 있으면 JSON이 되고, 없으면 화면을 찾다가 404가 난다. @RestController에서 문자열을 반환할 때와 예외 처리기에서 @ResponseBody를 빠뜨렸을 때 나가는 응답도 확인했다.'
pubDate: '2022-05-24'
category: '테크'
subcategory: 'Spring'
tags: ['Spring', 'Spring MVC', 'RestController']
image: '/posts/covers/spring.webp'
alt: '연둣빛 반투명한 잎사귀 모양 판들이 겹쳐 휘어 오르는 추상 그림'
coverLabel: 'spring'
coverTitle: '@ResponseBody'
draft: false
publishAt: '2027-01-02'
---

> `@ResponseBody`는 무슨 일을 하고, `@RestController`는 `@Controller`와 무엇이 다를까?

`@ResponseBody`는 메서드가 반환한 값을 응답 본문에 쓰라는 표시다. 이 표시를 빼면 어떤 응답이 나가는지 Spring Boot 2.5.6에서 확인했다. 템플릿 엔진은 넣지 않았다.

## 같은 객체를 반환했는데 404가 났다

두 메서드는 `@ResponseBody`만 다르다.

```java
@Controller
class UserController {
    @GetMapping("/a/user")
    @ResponseBody
    User a() {
        return new User(7, "kim");
    }

    @GetMapping("/b/user")
    User b() {
        return new User(7, "kim");
    }
}
```

```text
/a/user → 200 {"id":7,"name":"kim"}
/b/user → 404 Not Found
```

`@Controller`의 메서드는 원래 화면을 고르는 역할이다. `@ResponseBody`가 없으면 스프링은 반환한 객체를 화면에 넘길 값(모델)으로 담는다. 화면 이름은 정해 주지 않았으니 요청 주소에서 만든다. `b/user`라는 화면을 찾았는데 없어서 404가 났다. 반환값을 누가 처리하는지는 [Spring MVC 실행 흐름 글](/blog/spring-mvc-flow)에서 로그로 따라갔다.

![return user 한 줄이 두 갈래로 나뉘는 흐름. @ResponseBody가 없으면 객체를 화면에 넘길 값으로 담고, 주소로 화면을 찾다가 화면이 없어 404가 난다. @ResponseBody가 있으면 JSON으로 바꿔 응답 본문에 쓰고 200을 돌려준다. 컨트롤러 메서드는 양쪽 모두 끝까지 실행된다.](/posts/responsebody-restcontroller/branch.webp)

주소가 `/user`처럼 한 단계일 때는 404 대신 500이 났다. 주소에서 만든 화면 이름이 `user`라서 자기 자신에게 다시 돌아오기 때문이다.

```text
Circular view path [user]: would
dispatch back to the current
handler URL [/user] again.
```

## 404여도 메서드는 실행됐다

404를 보면 주소를 잘못 적었다고 생각하기 쉽다. 저장하는 POST 메서드에서 `@ResponseBody`를 빼 봤다.

```text
POST /b/save → 404 Not Found
서버 로그: SAVED
```

404는 메서드가 끝난 뒤에 났다. 저장은 끝났는데 클라이언트는 실패로 안다. 다시 보내면 두 번 저장될 수 있다. 주소가 맞는데 404가 난다면 메서드 안에 로그를 찍어 실행됐는지부터 본다.

## @RestController는 두 어노테이션을 합친 것이다

`@RestController`의 선언에서 두 어노테이션만 남기면 이렇다.

```java
@Controller
@ResponseBody
public @interface RestController {
}
```

`@ResponseBody`를 클래스에 붙이면 모든 메서드에 적용된다. `@Controller`와 `@ResponseBody`를 클래스에 직접 붙여도 `@RestController`와 같은 응답이 나왔다.

JSON을 돌려주는 API라면 `@RestController`를 쓴다. 메서드마다 붙이다가 하나를 빠뜨릴 일이 없다. 화면과 JSON을 한 클래스에서 함께 돌려준다면 `@Controller`를 쓰고 필요한 메서드에만 `@ResponseBody`를 붙인다.

## 반환 타입이 어노테이션보다 앞설 때도 있다

`@Controller`에서 `@ResponseBody` 없이 `ResponseEntity<User>`를 반환하자 200과 JSON이 나왔다. `ResponseEntity`는 그 자체로 응답 전체를 뜻하는 타입이라 스프링이 화면을 찾지 않는다.

반대로 `@RestController`에서 `ModelAndView`를 반환하면 화면으로 처리한다. 그래서 `redirect:`는 반환 타입에 따라 결과가 갈렸다.

- `String`으로 반환: 200, 본문이 `redirect:/user`
- `ModelAndView`로 반환: 302, `/user`로 이동

`@RestController`에서 문자열로 `redirect:`를 적으면 그 글자가 그대로 본문에 나간다. 다른 주소로 보내려면 `ResponseEntity`에 302와 `Location` 헤더를 담는 방법도 있다.

## 문자열은 JSON으로 바꾸지 않는다

`@RestController`에서 여러 타입을 반환해 봤다.

| 반환값 | 본문 |
| --- | --- |
| 객체 | `{"id":7,"name":"kim"}` |
| `Map` | `{"name":"kim"}` |
| 숫자 7 | `7` |
| `null` | 비어 있음 |
| 문자열 kim | `kim` |

문자열만 다르다. JSON이라면 `"kim"`처럼 따옴표가 있어야 한다. 객체는 Jackson이 JSON으로 바꾸지만, 문자열은 `StringHttpMessageConverter`가 먼저 받아 그대로 쓴다.

클라이언트가 `Accept: application/json`을 보내면 응답은 이렇게 나간다.

```text
Content-Type: application/json

kim
```

헤더에는 JSON이라고 적혀 있는데 본문은 JSON이 아니다. 받는 쪽에서 `JSON.parse`를 하면 오류가 난다. 문자열 하나를 돌려줄 때도 객체나 `Map`에 담는다.

## getter가 없으면 406이 난다

필드만 있고 getter가 없는 객체를 반환하자 `406 Not Acceptable`이 났다. 406은 클라이언트가 원하는 형식으로 응답할 수 없다는 뜻이라 `Accept` 헤더부터 의심하게 된다. 실제로는 Jackson이 객체에서 읽을 값을 찾지 못해, 쓸 수 있는 형식이 하나도 남지 않은 것이다. 서버에는 이런 로그가 남는다.

```text
HttpMediaTypeNotAcceptableException:
Could not find acceptable
representation
```

Jackson은 기본 설정에서 `private` 필드를 읽지 않는다. getter를 추가하면 된다.

## @ControllerAdvice에서도 404가 났다

예외를 한곳에서 처리하는 `@ControllerAdvice`에도 같은 규칙이 적용된다. 409와 오류 객체를 돌려주는 메서드를 두 가지 방법으로 만들었다.

```java
@ExceptionHandler(DupException.class)
@ResponseStatus(HttpStatus.CONFLICT)
ErrorBody handle() {
    return new ErrorBody("E1");
}
```

- 클래스에 `@ControllerAdvice`: 404
- 클래스에 `@RestControllerAdvice`: 409, `{"code":"E1"}`

`@ControllerAdvice`에서는 오류 객체를 모델에 담고 화면을 찾다가 404가 났다. 409라고 적은 상태 코드까지 404로 바뀌어서, 응답만 봐서는 원래 예외를 알기 어렵다. `@RestControllerAdvice`는 `@ControllerAdvice`에 `@ResponseBody`를 합친 것이다.

## 정리

| 증상 | 먼저 볼 것 |
| --- | --- |
| 주소가 맞는데 404 | @ResponseBody |
| Circular view path | @ResponseBody |
| 406 | getter |
| JSON 파싱 오류 | 문자열 반환 |

1. `@ResponseBody`는 반환값을 화면이 아니라 응답 본문으로 보낸다. `@RestController`는 클래스 전체에 이 표시를 붙인 `@Controller`다.
2. `@ResponseBody`가 없어서 난 404는 메서드가 실행된 뒤에 난다.
3. 오류 응답도 JSON으로 보내려면 `@RestControllerAdvice`를 쓴다.

## 참고한 문서

- 클래스에 붙인 `@ResponseBody`와 `@RestController`: [Spring MVC 문서](https://docs.spring.io/spring-framework/docs/5.3.12/reference/html/web.html#mvc-ann-responsebody)
- 반환 타입마다 처리하는 방법: [Return Values](https://docs.spring.io/spring-framework/docs/5.3.12/reference/html/web.html#mvc-ann-return-types)
- 주소에서 화면 이름을 만드는 규칙: [`DefaultRequestToViewNameTranslator` 문서](https://docs.spring.io/spring-framework/docs/5.3.12/javadoc-api/org/springframework/web/servlet/view/DefaultRequestToViewNameTranslator.html)
- 문자열을 그대로 쓰는 변환기: [`StringHttpMessageConverter` 문서](https://docs.spring.io/spring-framework/docs/5.3.12/javadoc-api/org/springframework/http/converter/StringHttpMessageConverter.html)
- Jackson이 `private` 필드를 읽지 않는 기본값: [`VisibilityChecker` 소스](https://github.com/FasterXML/jackson-databind/blob/jackson-databind-2.12.5/src/main/java/com/fasterxml/jackson/databind/introspect/VisibilityChecker.java)
